'use strict'
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  openScreen: (route) => ipcRenderer.send('open-screen', route),
  endSession: () => ipcRenderer.send('end-session'),
  getNetworkInfo: () => ipcRenderer.invoke('network-info'),
})
