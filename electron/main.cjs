'use strict'
const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron')
const path = require('node:path')

// Portable build: PORTABLE_EXECUTABLE_DIR is set by electron-builder to the
// real folder containing the exe, so data lives next to the exe and travels with it.
// Dev / installed build: fall back to AppData.
if (app.isPackaged) {
  const portableDir = process.env.PORTABLE_EXECUTABLE_DIR
  app.setPath(
    'userData',
    portableDir
      ? path.join(portableDir, 'Bingo Caller Data')
      : path.join(app.getPath('appData'), 'Bingo Caller')
  )
} else {
  app.setPath('userData', path.join(app.getPath('appData'), 'Bingo Caller'))
}

const indexHtml = path.join(__dirname, '..', 'dist', 'index.html')

// Track open windows by route key, e.g. '/jackpots', '/caller'
const openWindows = new Map()
let isExiting = false

function makeWindowOptions() {
  return {
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#1a5c2a',
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  }
}

function normaliseRoute(route) {
  if (!route) return '/jackpots'
  return route.startsWith('/') ? route : '/' + route
}

function createOrFocusWindow(route) {
  const key = normaliseRoute(route)

  // 1. Check the tracking map
  const tracked = openWindows.get(key)
  if (tracked && !tracked.isDestroyed()) {
    if (tracked.isMinimized()) tracked.restore()
    tracked.focus()
    return tracked
  }

  // 2. Fallback: scan all open windows by URL hash (handles stale map entries)
  const routeFragment = key.replace(/^\//, '')
  for (const win of BrowserWindow.getAllWindows()) {
    if (win.isDestroyed()) continue
    try {
      const u = new URL(win.webContents.getURL())
      const h = u.hash.replace(/^#/, '').replace(/^\//, '')
      if (h === routeFragment) {
        openWindows.set(key, win) // re-register so the map stays fresh
        if (win.isMinimized()) win.restore()
        win.focus()
        return win
      }
    } catch { /* URL not yet set — window still loading, fall through to create */ }
  }

  // 3. No existing window found — create one
  const win = new BrowserWindow(makeWindowOptions())
  win.loadFile(indexHtml, { hash: key })
  win.once('ready-to-show', () => win.show())

  // Prevent accidental close — only End Session may close windows
  win.on('close', (e) => {
    if (!isExiting) e.preventDefault()
  })

  win.on('closed', () => {
    openWindows.delete(key)
  })

  // Fallback handler for any residual target="_blank" links
  win.webContents.setWindowOpenHandler(({ url }) => {
    let nextRoute = '/jackpots'
    try {
      const u = new URL(url)
      const h = u.hash.replace(/^#/, '')
      if (h) nextRoute = h
    } catch {}
    setImmediate(() => createOrFocusWindow(nextRoute))
    return { action: 'deny' }
  })

  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      event.preventDefault()
      shell.openExternal(url)
    }
  })

  openWindows.set(key, win)
  return win
}

ipcMain.on('open-screen', (_event, route) => {
  createOrFocusWindow(route)
})

ipcMain.on('end-session', () => {
  isExiting = true
  app.quit()
})

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  createOrFocusWindow('/jackpots')

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createOrFocusWindow('/jackpots')
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
