import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
    ping: () => ipcRenderer.invoke("ping"),
    getSettings: () => ipcRenderer.invoke("get-settings"),
    saveSettings: (settings: AppSettings) =>
        ipcRenderer.invoke("save-settings", settings)
})
