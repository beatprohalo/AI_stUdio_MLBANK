#!/bin/bash

# Test script to verify Electron file persistence setup

echo "🧪 Testing AI Music Studio File Persistence Setup"
echo "=================================================="
echo ""

# Check if required dependencies are installed
echo "📦 Checking dependencies..."
if ! command -v npm &> /dev/null; then
    echo "❌ npm not found. Please install Node.js"
    exit 1
fi
echo "✅ npm found"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "⚠️  node_modules not found. Installing dependencies..."
    npm install
fi
echo "✅ Dependencies installed"

# Check Electron files
echo ""
echo "📁 Checking Electron files..."
if [ -f "electron/main.js" ]; then
    echo "✅ electron/main.js exists"
else
    echo "❌ electron/main.js missing"
    exit 1
fi

if [ -f "electron/preload.js" ]; then
    echo "✅ electron/preload.js exists"
else
    echo "❌ electron/preload.js missing"
    exit 1
fi

# Check context file
if [ -f "contexts/LearningSystemContext.tsx" ]; then
    echo "✅ contexts/LearningSystemContext.tsx exists"
else
    echo "❌ contexts/LearningSystemContext.tsx missing"
    exit 1
fi

# Get data directory path
if [[ "$OSTYPE" == "darwin"* ]]; then
    DATA_DIR="$HOME/Library/Application Support/art_update-0.1_of-ai-music-studio/.ai-music-studio-data"
    echo ""
    echo "📂 Expected data directory (macOS):"
    echo "   $DATA_DIR"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    DATA_DIR="$HOME/.config/art_update-0.1_of-ai-music-studio/.ai-music-studio-data"
    echo ""
    echo "📂 Expected data directory (Linux):"
    echo "   $DATA_DIR"
elif [[ "$OSTYPE" == "msys" || "$OSTYPE" == "win32" ]]; then
    DATA_DIR="$APPDATA/art_update-0.1_of-ai-music-studio/.ai-music-studio-data"
    echo ""
    echo "📂 Expected data directory (Windows):"
    echo "   $DATA_DIR"
fi

# Check if data directory exists
if [ -d "$DATA_DIR" ]; then
    echo "✅ Data directory already exists"
    
    # Check for data file
    if [ -f "$DATA_DIR/learning-data.json" ]; then
        echo "✅ Learning data file found"
        FILE_SIZE=$(du -h "$DATA_DIR/learning-data.json" | cut -f1)
        echo "   Size: $FILE_SIZE"
    else
        echo "ℹ️  No learning data file yet (will be created on first save)"
    fi
    
    # Check for backups
    if [ -d "$DATA_DIR/backups" ]; then
        BACKUP_COUNT=$(ls -1 "$DATA_DIR/backups" 2>/dev/null | wc -l)
        echo "✅ Backup directory exists ($BACKUP_COUNT backups)"
    fi
else
    echo "ℹ️  Data directory will be created on first run"
fi

echo ""
echo "🎯 Setup Check Complete!"
echo ""
echo "To start the app:"
echo "  npm run electron-dev    # Development mode with hot reload"
echo "  npm run electron-build  # Build production version"
echo ""
echo "Features:"
echo "  ✨ Auto-save every 30 seconds"
echo "  ✨ Automatic backup of previous versions"
echo "  ✨ Data persists between sessions"
echo "  ✨ Native file dialogs for export/import"
echo ""
