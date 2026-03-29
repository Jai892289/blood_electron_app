const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  loginUser: (data) => ipcRenderer.invoke("loginUser", data),
  registerUser: (data) => ipcRenderer.invoke("registerUser", data),
  saveBill: (data) => ipcRenderer.invoke("saveBill", data),
  getBills: () => ipcRenderer.invoke("getBills"),
  printReceipt: (html) => ipcRenderer.invoke("print-receipt", html),
  getNextSerial: () => ipcRenderer.invoke("getNextSerial"),

});
