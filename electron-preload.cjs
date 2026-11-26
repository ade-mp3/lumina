const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('artpulseApp', {
  isDesktop: true,
  getState: () => ipcRenderer.invoke('win:getState'),
  minimize: () => ipcRenderer.send('win:minimize'),
  toggleMaximize: () => ipcRenderer.send('win:toggleMaximize'),
  toggleFullscreen: () => ipcRenderer.send('win:toggleFullscreen'),
  close: () => ipcRenderer.send('win:close'),
  togglePin: () => ipcRenderer.invoke('win:togglePin'),
  setCloseWithSpotify: (enabled) => ipcRenderer.invoke('win:setCloseWithSpotify', enabled),
  setPreset: (preset) => ipcRenderer.send('win:setPreset', preset),
  snapCorner: (corner) => ipcRenderer.send('win:snapCorner', corner),
  checkUpdate: () => ipcRenderer.invoke('app:checkUpdate'),
  installUpdate: () => ipcRenderer.invoke('app:installUpdate'),
  onUpdateProgress: (cb) => ipcRenderer.on('app:updateProgress', (_ev, pct) => cb(pct)),
});
