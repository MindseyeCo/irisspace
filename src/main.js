const { app, BrowserWindow, ipcMain, session } = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow;
let settingsPath;

const browserSettings = {
  fpsStabilityMode: true,
  ghostBootMode: false,
  strictMode: true,
  homeUrl: 'https://duckduckgo.com',
  theme: 'obsidian'
};

function loadPersistedSettings() {
  try {
    const raw = fs.readFileSync(settingsPath, 'utf8');
    const parsed = JSON.parse(raw);
    Object.assign(browserSettings, parsed);
  } catch {
    // Keep defaults when settings file does not exist or is invalid.
  }
}

function persistSettings() {
  fs.writeFileSync(settingsPath, JSON.stringify(browserSettings, null, 2));
}

function applyPrivacyDefaults(partitionName) {
  const ses = session.fromPartition(partitionName);
  ses.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));

  ses.webRequest.onBeforeSendHeaders((details, callback) => {
    const headers = details.requestHeaders;
    delete headers['X-Client-Data'];
    delete headers['x-client-data'];
    callback({ requestHeaders: headers });
  });

  ses.setUserAgent(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Iris/0.2.0 Chrome/126.0.0.0 Safari/537.36'
  );
}

function attachFpsBehavior() {
  mainWindow.removeAllListeners('blur');
  mainWindow.removeAllListeners('focus');

  if (!browserSettings.fpsStabilityMode) {
    mainWindow.webContents.setBackgroundThrottling(false);
    return;
  }

  mainWindow.on('blur', () => mainWindow.webContents.setBackgroundThrottling(true));
  mainWindow.on('focus', () => mainWindow.webContents.setBackgroundThrottling(false));
}

function createMainWindow() {
  const partition = browserSettings.ghostBootMode ? 'temp:iris-ghost' : 'persist:iris-default';
  applyPrivacyDefaults(partition);

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'Iris',
    backgroundColor: '#090b10',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      partition,
      webviewTag: true,
      spellcheck: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer.html'));
  attachFpsBehavior();
}

ipcMain.handle('iris:get-settings', () => browserSettings);

ipcMain.handle('iris:update-settings', (_event, partial) => {
  const previousGhostBootMode = browserSettings.ghostBootMode;
  Object.assign(browserSettings, partial);
  persistSettings();

  if (typeof partial.fpsStabilityMode === 'boolean' && mainWindow) {
    attachFpsBehavior();
  }

  if (typeof partial.ghostBootMode === 'boolean' && previousGhostBootMode !== partial.ghostBootMode && mainWindow) {
    mainWindow.reload();
  }

  return browserSettings;
});

ipcMain.handle('iris:clear-session-data', async () => {
  const partition = browserSettings.ghostBootMode ? 'temp:iris-ghost' : 'persist:iris-default';
  const ses = session.fromPartition(partition);
  await ses.clearStorageData();
  await ses.clearCache();
  return true;
});

app.whenReady().then(() => {
  app.setName('Iris');
  settingsPath = path.join(app.getPath('userData'), 'iris-settings.json');
  loadPersistedSettings();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', async () => {
  if (browserSettings.ghostBootMode) {
    const ses = session.fromPartition('temp:iris-ghost');
    await ses.clearStorageData();
    await ses.clearCache();
  }

  if (process.platform !== 'darwin') app.quit();
});
