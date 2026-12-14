'use strict'
// Tablet control server (v1.7.0).
//
// Runs inside the laptop app's main process and does two jobs on the local network:
//   1. Serves the built app (dist/) over HTTP, so a tablet can open the Caller
//      screen in Chrome at http://<laptop-ip>:<port>/?key=<code>#/caller
//   2. Relays game state between every open screen over a WebSocket (/sync).
//
// Sync model: every client sends its whole game state when it changes. The server
// stamps each message with a global sequence number and sends it to ALL clients
// (including the sender), so every screen applies changes in the same order and
// they always converge. The server keeps the latest state so a tablet that
// connects (or reconnects after Wi-Fi drops) is brought up to date immediately.
//
// The laptop's own windows connect as role=host from 127.0.0.1. Anything else is
// a remote (tablet) and must present the 4-digit access code, which is saved in
// the app's data folder so the tablet's bookmark/QR code keeps working.

const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const crypto = require('node:crypto')
const { WebSocketServer } = require('ws')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
}

function loadOrCreateAccessCode(dataDir) {
  const file = path.join(dataDir, 'tablet-access-code.txt')
  try {
    const existing = fs.readFileSync(file, 'utf8').trim()
    if (/^\d{4}$/.test(existing)) return existing
  } catch { /* first run */ }
  const code = String(crypto.randomInt(1000, 10000))
  try {
    fs.mkdirSync(dataDir, { recursive: true })
    fs.writeFileSync(file, code)
  } catch { /* still usable for this run */ }
  return code
}

// LAN IPv4 addresses, private ranges first (those are what a tablet can reach).
function lanAddresses() {
  const out = []
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' || a.internal) continue
      if (a.address.startsWith('169.254.')) continue // no-DHCP self-assigned, unreachable
      out.push(a.address)
    }
  }
  const isPrivate = (ip) =>
    ip.startsWith('192.168.') || ip.startsWith('10.') || /^172\.(1[6-9]|2\d|3[01])\./.test(ip)
  return out.sort((a, b) => Number(isPrivate(b)) - Number(isPrivate(a)))
}

function isLoopback(addr) {
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1'
}

function startServer({ distDir, dataDir, preferredPort = 8770, log = () => {} }) {
  const accessCode = loadOrCreateAccessCode(dataDir)
  const distRoot = path.resolve(distDir)

  const server = http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405).end()
      return
    }
    let urlPath
    try {
      urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    } catch {
      res.writeHead(400).end()
      return
    }
    if (urlPath === '/check-code') {
      // Lets the tablet tell "wrong access code" apart from "laptop unreachable".
      const ok = new URL(req.url, 'http://x').searchParams.get('key') === accessCode
      res.writeHead(ok ? 204 : 401, { 'Cache-Control': 'no-store' }).end()
      return
    }
    if (urlPath === '/' || urlPath === '') urlPath = '/index.html'
    const filePath = path.resolve(distRoot, '.' + urlPath)
    if (filePath !== distRoot && !filePath.startsWith(distRoot + path.sep)) {
      res.writeHead(403).end()
      return
    }
    fs.readFile(filePath, (err, buf) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found')
        return
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': urlPath === '/index.html' ? 'no-cache' : 'public, max-age=3600',
      })
      res.end(req.method === 'HEAD' ? undefined : buf)
    })
  })

  const wss = new WebSocketServer({ noServer: true, maxPayload: 5 * 1024 * 1024 })
  let lastState = null // latest full game state
  let seq = 0

  const remoteCount = () => [...wss.clients].filter((c) => c.role === 'remote' && c.readyState === 1).length
  const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)) }
  const broadcast = (msg) => { const s = JSON.stringify(msg); for (const c of wss.clients) if (c.readyState === 1) c.send(s) }
  const announceClients = () => broadcast({ type: 'clients', remotes: remoteCount() })

  server.on('upgrade', (req, socket, head) => {
    let url
    try { url = new URL(req.url, 'http://x') } catch { socket.destroy(); return }
    const fromLaptop = isLoopback(req.socket.remoteAddress)
    const role = url.searchParams.get('role') === 'host' && fromLaptop ? 'host' : 'remote'
    const keyOk = url.searchParams.get('key') === accessCode
    if (url.pathname !== '/sync' || (!keyOk && !(role === 'host'))) {
      socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n')
      socket.destroy()
      return
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      ws.role = role
      ws.isAlive = true
      wss.emit('connection', ws, req)
    })
  })

  wss.on('connection', (ws, req) => {
    log(`sync: ${ws.role} connected from ${req.socket.remoteAddress}`)
    ws.on('pong', () => { ws.isAlive = true })
    ws.on('message', (raw) => {
      let msg
      try { msg = JSON.parse(raw.toString()) } catch { return }
      if (!msg || typeof msg !== 'object') return

      if (msg.type === 'hello') {
        // A laptop window announcing its state on connect. Only adopt it if the
        // server has nothing yet (e.g. app just started) — otherwise the server's
        // copy is newer and the window is brought up to date instead.
        if (ws.role === 'host' && lastState === null && msg.data) {
          lastState = msg.data
          seq += 1
          broadcast({ type: 'state', seq, origin: msg.origin, localSeq: msg.localSeq ?? 0, data: lastState })
        } else if (lastState !== null) {
          send(ws, { type: 'state', seq, origin: 'server', localSeq: 0, data: lastState })
        } else {
          send(ws, { type: 'waiting' })
          for (const c of wss.clients) if (c.role === 'host') send(c, { type: 'request-state' })
        }
        announceClients()
        return
      }

      if (msg.type === 'state' && msg.data) {
        lastState = msg.data
        seq += 1
        broadcast({ type: 'state', seq, origin: msg.origin, localSeq: msg.localSeq ?? 0, data: lastState })
      }
    })
    ws.on('close', () => {
      log(`sync: ${ws.role} disconnected`)
      announceClients()
    })
    ws.on('error', () => {})
  })

  // Drop connections that have silently died (tablet asleep, Wi-Fi lost).
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue }
      ws.isAlive = false
      try { ws.ping() } catch { /* ignore */ }
    }
  }, 10000)

  return new Promise((resolve, reject) => {
    let port = preferredPort
    const tryListen = () => {
      server.once('error', (err) => {
        if (err.code === 'EADDRINUSE' && port < preferredPort + 9) {
          port += 1
          tryListen()
        } else {
          clearInterval(heartbeat)
          reject(err)
        }
      })
      server.listen(port, '0.0.0.0', () => {
        log(`tablet server listening on port ${port}`)
        resolve({
          port,
          accessCode,
          addresses: lanAddresses,
          remoteCount,
          close: () => { clearInterval(heartbeat); wss.close(); server.close() },
        })
      })
    }
    tryListen()
  })
}

module.exports = { startServer, lanAddresses }
