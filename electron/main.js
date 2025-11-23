import { app, BrowserWindow, Menu, ipcMain } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';

// Increase memory limit for main process
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=8192');

// CRITICAL: Set up global error handlers FIRST to catch EPIPE errors
process.on('uncaughtException', (error) => {
  if (error.code === 'EPIPE' || error.errno === 'EPIPE' || error.errno === -32) {
    // Silently ignore EPIPE errors (broken pipe when stdout closes)
    return;
  }
  // Only log critical errors that aren't EPIPE
  try {
    console.error('Uncaught Exception:', error);
  } catch (e) {
    // Even error logging failed, write to stderr
    process.stderr.write(`Critical error: ${error.message}\n`);
  }
});

process.on('unhandledRejection', (reason, promise) => {
  try {
    console.error('Unhandled Rejection:', reason);
  } catch (e) {
    // Ignore if logging fails
  }
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

// Safe logging utility to prevent EPIPE errors
const safeLog = (...args) => {
  try {
    console.log(...args);
  } catch (err) {
    // Silently ignore EPIPE errors when stdout is closed
    if (err.code !== 'EPIPE') {
      // If it's not EPIPE, we still want to know about it
      process.stderr.write(`Logging error: ${err.message}\n`);
    }
  }
};

const safeError = (...args) => {
  try {
    console.error(...args);
  } catch (err) {
    // Silently ignore EPIPE errors
    if (err.code !== 'EPIPE') {
      process.stderr.write(`Error logging error: ${err.message}\n`);
    }
  }
};

// Data storage configuration
const DATA_DIR_NAME = '.ai-music-studio-data';
const DATA_FILE_NAME = 'learning-data.json';
const BACKUP_DIR_NAME = 'backups';

let mainWindow;

function createWindow() {
  // Create the browser window with increased memory
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js'),
      v8CacheOptions: 'code',
      // Increase memory limits for renderer process
      additionalArguments: ['--js-flags=--max-old-space-size=8192']
    },
    icon: path.join(__dirname, '../assets/icon.png'), // Optional: add an icon
    titleBarStyle: 'default',
    show: false // Don't show until ready
  });

  // Set Content Security Policy for security
  if (!isDev) {
    mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
      const csp = "default-src 'self'; " +
        "script-src 'self'; " +
        "style-src 'self' 'unsafe-inline'; " +
        "img-src 'self' data: blob:; " +
        "connect-src 'self' https:; " +
        "font-src 'self' data:; " +
        "object-src 'none'; " +
        "base-uri 'self'; " +
        "frame-ancestors 'none';";
      
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [csp]
        }
      });
    });
  }

  // Load the app
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    // Open DevTools in development to see any errors
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Show window when ready to prevent visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    import('electron').then(({ shell }) => shell.openExternal(url));
    return { action: 'deny' };
  });

  // Additional security measures
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    try {
      const parsedUrl = new URL(navigationUrl);
      
      if (isDev && parsedUrl.origin !== 'http://localhost:3000') {
        event.preventDefault();
      } else if (!isDev && parsedUrl.protocol !== 'file:') {
        event.preventDefault();
      }
    } catch (err) {
      safeError('Navigation error:', err);
      event.preventDefault();
    }
  });
}

// Helper functions for data persistence
function getDataDirectory() {
  // Use app.getPath('userData') which gives us:
  // - macOS: ~/Library/Application Support/art_update-0.1_of-ai-music-studio
  // - Windows: %APPDATA%/art_update-0.1_of-ai-music-studio
  // - Linux: ~/.config/art_update-0.1_of-ai-music-studio
  return path.join(app.getPath('userData'), DATA_DIR_NAME);
}

function getDataFilePath() {
  return path.join(getDataDirectory(), DATA_FILE_NAME);
}

function getBackupDirectory() {
  return path.join(getDataDirectory(), BACKUP_DIR_NAME);
}

async function ensureDataDirectory() {
  try {
    const dataDir = getDataDirectory();
    await fs.mkdir(dataDir, { recursive: true });
    
    const backupDir = getBackupDirectory();
    await fs.mkdir(backupDir, { recursive: true });
    
    safeLog('Data directory initialized:', dataDir);
    return dataDir;
  } catch (error) {
    safeError('Failed to create data directory:', error);
    throw error;
  }
}

async function saveDataToFile(data) {
  try {
    await ensureDataDirectory();
    const filePath = getDataFilePath();
    
    // Create backup of existing file before overwriting
    try {
      const existingData = await fs.readFile(filePath, 'utf-8');
      const backupFileName = `learning-data-${new Date().toISOString().replace(/:/g, '-')}.json`;
      const backupPath = path.join(getBackupDirectory(), backupFileName);
      await fs.writeFile(backupPath, existingData, 'utf-8');
      
      // Keep only last 10 backups
      const backups = await fs.readdir(getBackupDirectory());
      if (backups.length > 10) {
        const sortedBackups = backups.sort();
        for (let i = 0; i < backups.length - 10; i++) {
          await fs.unlink(path.join(getBackupDirectory(), sortedBackups[i]));
        }
      }
    } catch (error) {
      // No existing file to backup, that's okay
    }
    
    // Write new data
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
    safeLog('Data saved successfully to:', filePath);
    return { success: true, path: filePath };
  } catch (error) {
    safeError('Failed to save data to file:', error);
    throw error;
  }
}

async function loadDataFromFile() {
  try {
    const filePath = getDataFilePath();
    const data = await fs.readFile(filePath, 'utf-8');
    safeLog('Data loaded successfully from:', filePath);
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      safeLog('No existing data file found, starting fresh');
      return null;
    }
    safeError('Failed to load data from file:', error);
    throw error;
  }
}

async function getDataStats() {
  try {
    const filePath = getDataFilePath();
    const stats = await fs.stat(filePath);
    return {
      exists: true,
      size: stats.size,
      modified: stats.mtime,
      path: filePath
    };
  } catch (error) {
    return {
      exists: false,
      size: 0,
      modified: null,
      path: getDataFilePath()
    };
  }
}

// IPC Handler for proxying LLM requests (bypasses CORS)
ipcMain.handle('fetch-proxy', async (event, url, options) => {
  try {
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(url, options);
    const data = await response.json();
    return {
      ok: response.ok,
      status: response.status,
      data: data
    };
  } catch (error) {
    safeError('Fetch proxy error:', error);
    return {
      ok: false,
      error: error.message
    };
  }
});

// IPC Handlers for file operations
ipcMain.handle('save-learning-data', async (event, data) => {
  try {
    return await saveDataToFile(data);
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('load-learning-data', async () => {
  try {
    return await loadDataFromFile();
  } catch (error) {
    return null;
  }
});

ipcMain.handle('get-data-stats', async () => {
  try {
    return await getDataStats();
  } catch (error) {
    return { exists: false, error: error.message };
  }
});

ipcMain.handle('get-data-directory', async () => {
  return getDataDirectory();
});

ipcMain.handle('open-data-directory', async () => {
  try {
    const dataDir = await ensureDataDirectory();
    const { shell } = await import('electron');
    await shell.openPath(dataDir);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('export-learning-data', async (event, data) => {
  try {
    const { dialog } = await import('electron');
    const { filePath } = await dialog.showSaveDialog({
      title: 'Export Learning Data',
      defaultPath: `ai-music-studio-backup-${new Date().toISOString().split('T')[0]}.json`,
      filters: [
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    
    if (filePath) {
      await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
      return { success: true, path: filePath };
    }
    
    return { success: false, cancelled: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('import-learning-data', async () => {
  try {
    const { dialog } = await import('electron');
    const { filePaths } = await dialog.showOpenDialog({
      title: 'Import Learning Data',
      filters: [
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      properties: ['openFile']
    });
    
    if (filePaths && filePaths.length > 0) {
      const data = await fs.readFile(filePaths[0], 'utf-8');
      return { success: true, data: JSON.parse(data) };
    }
    
    return { success: false, cancelled: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// This method will be called when Electron has finished initialization
app.whenReady().then(async () => {
  // Ensure data directory exists on startup
  await ensureDataDirectory();
  
  createWindow();

  // On macOS, re-create window when dock icon is clicked
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });

  // Set up application menu
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Session',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            mainWindow.webContents.send('new-session');
          }
        },
        {
          label: 'Open File',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            mainWindow.webContents.send('open-file');
          }
        },
        { type: 'separator' },
        {
          label: 'Quit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'close' }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
});

// Quit when all windows are closed
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
    import('electron').then(({ shell }) => shell.openExternal(navigationUrl));
  });
});

// Handle app protocol for security
app.setAsDefaultProtocolClient('ai-music-studio');
