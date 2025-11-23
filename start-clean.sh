#!/bin/bash

# Kill any existing Electron processes
echo "🧹 Cleaning up old Electron processes..."
pkill -9 Electron 2>/dev/null || true
pkill -9 electron 2>/dev/null || true

# Wait a moment
sleep 1

# Start the app
echo "🚀 Starting AI Music Studio..."
npm run electron-dev
