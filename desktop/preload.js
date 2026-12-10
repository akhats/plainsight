const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('plainsight', {
  open: () => ipcRenderer.invoke('open'),
  save: o => ipcRenderer.invoke('save', o),
  exportHtml: o => ipcRenderer.invoke('exportHtml', o),
  pathFor: f => { try { return webUtils.getPathForFile(f) || null; } catch (e) { return null; } },
  onMenu: cb => ipcRenderer.on('menu', (e, c) => cb(c)),
  onOpenFile: cb => ipcRenderer.on('open-file', (e, f) => cb(f))
});
