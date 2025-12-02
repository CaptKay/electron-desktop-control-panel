import { app, BrowserWindow, ipcMain, Menu } from "electron";
import path from "node:path";
import { promises as fs } from "node:fs";



function getSettingsPath() {
    return path.join(app.getPath("userData"), "settings.json");
}

async function readSettings(): Promise<AppSettings | null> {
    try {
        const filePath = getSettingsPath();
        const data = await fs.readFile(filePath, "utf-8");
        return JSON.parse(data) as AppSettings;
    } catch (error: any) {
        if (error && error.code === "ENOENT") {
            // File doesn't exist yet: no settings
            return null;
        }
        console.error("Failed to read settings:", error);
        return null;
    }
}

async function writeSettings(settings: AppSettings): Promise<void> {
    try {
        const filePath = getSettingsPath();
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, JSON.stringify(settings, null, 2), "utf-8");
    } catch (error) {
        console.error("Failed to write settings:", error);
    }
}

function createWindow() {
    const win = new BrowserWindow({
        width: 900,
        height: 600,
        title: "Electron Training - Day 4",
        backgroundColor: "#020617", // ✅ matches body / app background
        autoHideMenuBar: true,
        icon: path.join(__dirname, "..", "assets", "app-icon.png"), // ✅ app icon
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    win.loadFile("index.html");
    win.maximize();
}

// Existing ping handler
ipcMain.handle("ping", () => {
    console.log("Received ping from renderer");
    return "pong from main process";
});

// New settings handlers
ipcMain.handle("get-settings", async () => {
    return readSettings();
});

ipcMain.handle("save-settings", async (_event, settings: AppSettings) => {
    await writeSettings(settings);
    return;
});

app.whenReady().then(() => {
    createWindow();
    Menu.setApplicationMenu(null);

    app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
    }
});
