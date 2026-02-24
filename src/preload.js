const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('irisApi', {
  getSettings: () => ipcRenderer.invoke('iris:get-settings'),
  updateSettings: (partial) => ipcRenderer.invoke('iris:update-settings', partial),
  clearSessionData: () => ipcRenderer.invoke('iris:clear-session-data')
});
