const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs").promises;

// Datenbank-Pfad
const DB_PATH = path.join(app.getPath("userData"), "pk-db.json");

// Lade Datenbank
async function loadDatabase() {
  try {
    const data = await fs.readFile(DB_PATH, "utf8");
    return JSON.parse(data);
  } catch (error) {
    // Erstelle neue Datenbank wenn nicht vorhanden
    return {
      nurses: [],
      demand: {},
      config: {
        timezone: "Europe/Berlin",
        minRestHours: 12,
        maxConsecutiveDays: 7
      },
      lastRota: {},
      lastReport: {},
      metadata: {
        version: "1.0.0",
        lastModified: new Date().toISOString(),
        created: new Date().toISOString()
      }
    };
  }
}

// Speichere Datenbank
async function saveDatabase(data) {
  try {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error("Fehler beim Speichern der Datenbank:", error);
    return false;
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400, 
    height: 900,
    webPreferences: { 
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) win.loadURL(devUrl);
  else win.loadFile(path.join(__dirname, "../dist-renderer/index.html"));
}

// IPC Handler für Datenbank-Operationen
ipcMain.handle("db-get", async (event, key) => {
  const db = await loadDatabase();
  return db[key];
});

ipcMain.handle("db-set", async (event, key, value) => {
  const db = await loadDatabase();
  db[key] = value;
  const success = await saveDatabase(db);
  return success;
});

ipcMain.handle("db-get-all", async () => {
  return await loadDatabase();
});

ipcMain.handle("db-clear", async () => {
  const emptyDb = {
    nurses: [],
    demand: {},
    config: {
      timezone: "Europe/Berlin",
      minRestHours: 12,
      maxConsecutiveDays: 7
    },
    lastRota: {},
    lastReport: {},
    metadata: {
      version: "1.0.0",
      lastModified: new Date().toISOString(),
      created: new Date().toISOString()
    }
  };
  return await saveDatabase(emptyDb);
});

app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });





