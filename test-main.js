const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  console.log("🟢 Test window opening");
  const win = new BrowserWindow({
    width: 800,
    height: 600,
  });

  win.loadFile(path.join(__dirname, 'pages', 'index.html'))
    .then(() => console.log("✅ Loaded index.html"))
    .catch(err => console.error("❌ Failed to load file:", err));

  win.webContents.openDevTools();
}

app.whenReady().then(() => {
  console.log("🟢 App ready");
  createWindow();
});
