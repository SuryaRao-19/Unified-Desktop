const { contextBridge, ipcRenderer } = require("electron");
ipcRenderer.on("lock", () => window.dispatchEvent(new Event("blur")));
ipcRenderer.on("capture-command", () =>
  window.dispatchEvent(new Event("capture-command")),
);
contextBridge.exposeInMainWorld("unified", {
  consent:
    process.platform === "win32"
      ? () => ipcRenderer.invoke("journal-consent")
      : null,
  shortcut: (value) => ipcRenderer.sendSync("capture-shortcut", value),
  read: () => ipcRenderer.sendSync("read-state"),
  write: (json) => ipcRenderer.sendSync("save-state", json),
  widget: () => ipcRenderer.send("widget"),
  fullscreen: (on) => ipcRenderer.send("fullscreen", Boolean(on)),
  show: () => ipcRenderer.send("show"),
  notify: (msg) => ipcRenderer.send("notify", msg),
  listen: (callback) => ipcRenderer.on("refresh", () => callback()),
});
