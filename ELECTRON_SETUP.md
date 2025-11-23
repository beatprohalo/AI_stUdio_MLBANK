# Electron Desktop App with File System Persistence

## 🎉 What's New

Your AI Music Studio now has **automatic file system persistence**! When running as an Electron desktop app, your learning data is automatically saved to your computer's file system every 30 seconds.

## 📁 Data Storage Location

Your data is stored in a dedicated directory:
- **macOS**: `~/Library/Application Support/art_update-0.1_of-ai-music-studio/.ai-music-studio-data/`
- **Windows**: `%APPDATA%/art_update-0.1_of-ai-music-studio/.ai-music-studio-data/`
- **Linux**: `~/.config/art_update-0.1_of-ai-music-studio/.ai-music-studio-data/`

## 🚀 Running the App

### Option 1: Development Mode (Recommended)
Run both the Vite dev server and Electron:
```bash
npm run electron-dev
```

### Option 2: Production Build
Build and run the production version:
```bash
npm run electron-build
```

### Option 3: Browser Mode (Fallback)
If you prefer to use the browser (uses localStorage instead):
```bash
npm run dev
```

## ✨ Features

### Automatic Data Persistence
- **Auto-save every 30 seconds** - Your learning data is continuously saved
- **Load on startup** - Data is automatically loaded when you open the app
- **Backup system** - Previous versions are kept (last 10 backups)
- **No data loss** - Persists between sessions, restarts, and updates

### File System Integration
- **Export with dialog** - Use native OS file picker to export backups
- **Import with dialog** - Native file picker for importing data
- **Open data folder** - Click "📂 Open Folder" to view your data in Finder/Explorer
- **View file stats** - See exact file location, size, and last save time

### Cross-Tab Synchronization
- **Browser tabs sync** - Changes in one tab appear in all tabs (browser mode)
- **Single source of truth** - No conflicting states between components

## 📊 Data Management

The Data Management card shows:
- **Training Samples**: Number of feedback samples collected
- **Session Items**: Number of saved generations/analyses
- **Last Backup**: When you last exported data
- **Data Size**: Total size of your learning data
- **File Location**: Full path to your data file (Electron only)
- **Last Auto-Save**: Timestamp of most recent automatic save (Electron only)

## 🔧 Troubleshooting

### Data not saving?
1. Check the Data Management card - it should show "File System Storage Active" (green)
2. Click "📂 Open Folder" to verify the data file exists
3. Look for console messages: `💾 Auto-saved to file system`

### Running in browser instead of Electron?
The app will detect if it's running in Electron automatically. If you see "Browser Storage Mode" (yellow warning), you're in browser mode. To use Electron:
```bash
npm run electron-dev
```

### Want to migrate browser data to file system?
1. In browser mode, click "Export Data"
2. Close browser, start Electron app
3. Click "Import from Backup" and select your exported file
4. Data will now auto-save to file system

## 🎯 Best Practices

1. **Use Electron for production** - Better persistence and native features
2. **Regular exports** - Still create manual backups occasionally
3. **Check auto-save logs** - Console shows save confirmations
4. **Keep backups** - The app keeps last 10 auto-save backups

## 🔒 Security

- **Context isolation enabled** - Renderer process can't access Node.js directly
- **Preload script** - Safely exposes only necessary file operations
- **No remote module** - Enhanced security
- **CSP headers** - Content Security Policy enforced

## 📦 Building for Distribution

To package the app for distribution:
```bash
npm run electron-build
```

This will create installers in the `dist` folder for your platform.

---

**Note**: The Electron app provides the best experience with automatic file persistence, but the browser version still works with localStorage as a fallback.
