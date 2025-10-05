const { contextBridge, ipcRenderer } = require("electron");

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld("pkapi", {
  get: (key) => ipcRenderer.invoke("db-get", key),
  set: (key, value) => ipcRenderer.invoke("db-set", key, value),
  getAll: () => ipcRenderer.invoke("db-get-all"),
  clear: () => ipcRenderer.invoke("db-clear")
});





