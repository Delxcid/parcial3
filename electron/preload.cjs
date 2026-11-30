const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('sketchlogDesktop', {
  platform: process.platform,
});
