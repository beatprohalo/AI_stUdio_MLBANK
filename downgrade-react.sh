#!/bin/bash

# Script to downgrade to React 18 if React 19 issues persist

echo "🔧 Downgrading to React 18 for better stability..."

# Remove node_modules and lock file
rm -rf node_modules package-lock.json

# Update package.json to use React 18
npm install react@^18.2.0 react-dom@^18.2.0 --save

# Clear caches
rm -rf node_modules/.vite dist

echo "✅ Downgraded to React 18"
echo "📦 Run 'npm run dev' to start the app"
