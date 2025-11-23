#!/bin/bash

# Script to switch from Google Gemini cloud to local Ollama
# This fixes the quota/cloud API issue when running locally

echo "🔧 Switching to LOCAL Ollama (no cloud API calls)..."
echo ""

# Kill any running app instances
pkill -f electron 2>/dev/null || true

# Clear the learning data directory and localStorage to reset config
APPDATA_DIR="$HOME/Library/Application Support/art_update-0.1_of-ai-music-studio"
LOCALSTORAGE_DIR="$APPDATA_DIR/Local Storage/leveldb"

# Backup current localStorage
if [ -d "$LOCALSTORAGE_DIR" ]; then
  echo "📦 Backing up current localStorage..."
  BACKUP_DIR="$APPDATA_DIR/localStorage-backup-$(date +%Y%m%d-%H%M%S)"
  mkdir -p "$BACKUP_DIR"
  cp -r "$LOCALSTORAGE_DIR"/* "$BACKUP_DIR/" 2>/dev/null || true
  echo "   ✅ Backup saved to: $BACKUP_DIR"
fi

# Clear localStorage to remove Google API key and force reconfiguration
echo ""
echo "🗑️  Clearing localStorage (will remove Google API key)..."
rm -rf "$LOCALSTORAGE_DIR"/* 2>/dev/null || true
echo "   ✅ localStorage cleared"

echo ""
echo "🎯 Next steps:"
echo ""
echo "1. Run: npm run electron"
echo ""
echo "2. In the app, go to 'Model Selection' card"
echo ""
echo "3. Select one of these LOCAL providers:"
echo "   • LOCAL OLLAMA"
echo "   • LOCAL GEMMA"  
echo "   • LOCAL LLAMA"
echo ""
echo "4. Set endpoint: http://localhost:11434"
echo ""
echo "5. Choose a model:"
echo "   • llama3.1:8b-instruct-q4_0 (recommended)"
echo "   • gemma3n:e4b"
echo "   • llama3:latest"
echo "   • gemma:2b"
echo ""
echo "6. Save and generate music!"
echo ""
echo "✨ No more cloud API calls or quota limits!"
echo ""
