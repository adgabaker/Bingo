// Network sync between the laptop app's windows and a tablet (v1.7.0).
// See electron/server.cjs for the server side and the ordering model.
//
// Three modes:
//   'host'   – a window of the laptop app (has window.electronAPI). Its saved
//              state is the master copy; it announces it when it connects.
//   'remote' – the tablet: the app opened in a browser from the laptop over the
//              network with ?key=<code>. It never pushes its own (possibly stale)
//              saved state; it waits for the laptop's state before it allows any
//              change, and blocks the screen while the connection is down.
//   'none'   – anything else (e.g. the dev server): no network sync at all.

import { create } from 'zustand'

export type NetMode = 'host' | 'remote' | 'none'
export type NetStatus = 'off' | 'connecting' | 'connected' | 'waiting-for-laptop' | 'bad-code'

interface NetState {
  mode: NetMode
  status: NetStatus
  /** remote only: true once the laptop's state has been received on this connection */
  ready: boolean
  /** number of tablets currently connected (as reported by the server) */
  remotes: number
}

function detectMode(): NetMode {
  if (typeof window === 'undefined') return 'none'
  if (window.electronAPI) return 'host'
  if (location.protocol.startsWith('http') && remoteKey()) return 'remote'
  return 'none'
}

function remoteKey(): string | null {
  const fromUrl = new URLSearchParams(location.search).get('key')
  if (fromUrl) {
    try { sessionStorage.setItem('bingo-tablet-key', fromUrl) } catch { /* ignore */ }
    return fromUrl
  }
  try { return sessionStorage.getItem('bingo-tablet-key') } catch { return null }
}

export const useNetStatus = create<NetState>(() => ({
  mode: detectMode(),
  status: 'off',
  ready: false,
  remotes: 0,
}))

interface SyncHooks<T> {
  getData: () => T
  applyRemote: (data: T) => void
}

interface StateMsg<T> { type: 'state'; seq: number; origin: string; localSeq: number; data: T }

const origin = Math.random().toString(36).slice(2) + Date.now().toString(36)
let localSeq = 0
let lastAppliedSeq = 0
let socket: WebSocket | null = null
let hooks: SyncHooks<unknown> | null = null
let retryDelay = 1000

/** True when the network connection is the live sync path (BroadcastChannel should stand down). */
export function netSyncActive(): boolean {
  const s = useNetStatus.getState()
  return s.mode !== 'none' && s.status === 'connected' && socket?.readyState === WebSocket.OPEN
}

/** Remote screens must not change the game until they have the laptop's state. */
export function remoteBlocked(): boolean {
  const s = useNetStatus.getState()
  return s.mode === 'remote' && !(s.status === 'connected' && s.ready)
}

/** Send a local change. Returns true if it went over the network. */
export function publishState(data: unknown): boolean {
  const s = useNetStatus.getState()
  if (s.mode === 'none' || !socket || socket.readyState !== WebSocket.OPEN) return false
  if (s.mode === 'remote' && !s.ready) return false // never push stale tablet state
  localSeq += 1
  socket.send(JSON.stringify({ type: 'state', origin, localSeq, data }))
  return true
}

async function socketUrl(): Promise<string | null> {
  const mode = useNetStatus.getState().mode
  if (mode === 'remote') {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${proto}//${location.host}/sync?role=remote&key=${encodeURIComponent(remoteKey() ?? '')}`
  }
  if (mode === 'host') {
    const info = await window.electronAPI?.getNetworkInfo?.()
    if (!info?.ok || !info.port) return null
    return `ws://127.0.0.1:${info.port}/sync?role=host&key=${encodeURIComponent(info.accessCode ?? '')}`
  }
  return null
}

function scheduleReconnect() {
  const delay = retryDelay
  retryDelay = Math.min(retryDelay * 2, 8000)
  setTimeout(connect, delay)
}

async function connect() {
  if (socket && socket.readyState <= WebSocket.OPEN) return // already connecting/connected
  const url = await socketUrl()
  if (socket && socket.readyState <= WebSocket.OPEN) return
  if (!url) {
    // Host: server not up yet (or failed) — keep trying quietly; BroadcastChannel still syncs the laptop windows.
    useNetStatus.setState({ status: 'connecting', ready: false })
    scheduleReconnect()
    return
  }
  useNetStatus.setState({ status: 'connecting', ready: false })
  let opened = false
  let ws: WebSocket
  try {
    ws = new WebSocket(url)
  } catch {
    scheduleReconnect()
    return
  }
  socket = ws

  ws.onopen = () => {
    opened = true
    retryDelay = 1000
    lastAppliedSeq = 0
    useNetStatus.setState({ status: 'connected', ready: false })
    const mode = useNetStatus.getState().mode
    // Hosts offer their saved state (used only if the server has none yet);
    // remotes just ask for the current state.
    ws.send(JSON.stringify({
      type: 'hello',
      origin,
      localSeq,
      data: mode === 'host' ? hooks?.getData() : undefined,
    }))
  }

  ws.onmessage = (ev) => {
    let msg: Partial<Omit<StateMsg<unknown>, 'type'>> & { type?: string; remotes?: number }
    try { msg = JSON.parse(String(ev.data)) } catch { return }
    if (msg.type === 'state' && msg.data !== undefined && typeof msg.seq === 'number') {
      if (msg.seq <= lastAppliedSeq) return
      lastAppliedSeq = msg.seq
      // Our own change coming back: we already have it (and maybe newer ones).
      const isOwnEcho = msg.origin === origin && (msg.localSeq ?? 0) <= localSeq
      if (!isOwnEcho) hooks?.applyRemote(msg.data)
      const st = useNetStatus.getState()
      if (!st.ready || st.status !== 'connected') useNetStatus.setState({ ready: true, status: 'connected' })
    } else if (msg.type === 'request-state') {
      if (useNetStatus.getState().mode === 'host' && hooks) publishState(hooks.getData())
    } else if (msg.type === 'waiting') {
      useNetStatus.setState({ status: 'waiting-for-laptop' })
      // The laptop window will answer request-state; status flips back when state arrives.
    } else if (msg.type === 'clients' && typeof msg.remotes === 'number') {
      useNetStatus.setState({ remotes: msg.remotes })
    }
  }

  ws.onclose = (ev) => {
    if (socket === ws) socket = null
    if (!opened && useNetStatus.getState().mode === 'remote' && ev.code === 1006 && wrongCodeSuspected) {
      useNetStatus.setState({ status: 'bad-code', ready: false })
    } else {
      useNetStatus.setState({ status: 'connecting', ready: false })
    }
    scheduleReconnect()
  }
  ws.onerror = () => { /* onclose follows */ }
}

// A rejected upgrade (wrong access code) looks like any other failed connection
// to the browser, so remotes check the code once over plain HTTP up front.
let wrongCodeSuspected = false
async function checkRemoteCode() {
  try {
    const res = await fetch(`/check-code?key=${encodeURIComponent(remoteKey() ?? '')}`, { cache: 'no-store' })
    wrongCodeSuspected = res.status === 401
  } catch { wrongCodeSuspected = false }
}

export function startNetSync<T>(h: SyncHooks<T>) {
  const mode = useNetStatus.getState().mode
  if (mode === 'none') return
  hooks = h as SyncHooks<unknown>
  if (mode === 'remote') {
    void checkRemoteCode().then(() => {
      if (wrongCodeSuspected) useNetStatus.setState({ status: 'bad-code' })
      void connect()
    })
  } else {
    void connect()
  }
  // Tablet waking from sleep: reconnect straight away rather than waiting out the backoff.
  if (mode === 'remote') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && (!socket || socket.readyState > WebSocket.OPEN)) {
        retryDelay = 1000
        void connect()
      }
    })
  }
}
