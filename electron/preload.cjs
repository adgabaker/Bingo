'use strict'
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  openScreen: (route) => ipcRenderer.send('open-screen', route),
  endSession: () => ipcRenderer.send('end-session'),
})
