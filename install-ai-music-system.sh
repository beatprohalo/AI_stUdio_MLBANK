#!/bin/bash

# AI Music Discovery & Generation System - Installation Script
# This script installs dependencies and verifies the setup

echo "🎵 AI Music Discovery & Generation System"
echo "=========================================="
echo ""

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ Error: npm is not installed"
    echo "Please install Node.js and npm first: https://nodejs.org/"
    exit 1
fi

echo "✅ npm found"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
echo ""

npm install

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Dependencies installed successfully!"
    echo ""
else
    echo ""
    echo "❌ Error: Failed to install dependencies"
    echo "Please check the error messages above"
    exit 1
fi

# Check if required packages are installed
echo "🔍 Verifying installation..."
echo ""

# Check for @tonejs/midi
if npm list @tonejs/midi &> /dev/null; then
    echo "✅ @tonejs/midi installed"
else
    echo "⚠️  Warning: @tonejs/midi not found"
fi

# Check for lucide-react
if npm list lucide-react &> /dev/null; then
    echo "✅ lucide-react installed"
else
    echo "⚠️  Warning: lucide-react not found"
fi

echo ""
echo "🎉 Installation Complete!"
echo ""
echo "📚 Next Steps:"
echo "=============="
echo ""
echo "1. Set up LLM server (choose one):"
echo "   • LM Studio: https://lmstudio.ai/"
echo "   • Ollama: https://ollama.ai/"
echo ""
echo "2. Start the dev server:"
echo "   npm run dev"
echo ""
echo "3. Open your browser and navigate to the AI Music Discovery card"
echo ""
echo "4. Upload a MIDI file and start generating!"
echo ""
echo "📖 Documentation:"
echo "================="
echo "• Quick Start: AI_MUSIC_QUICK_START.md"
echo "• Full Docs: AI_MUSIC_DISCOVERY_SYSTEM.md"
echo "• Integration: INTEGRATION_EXAMPLES.tsx"
echo ""
echo "💡 Pro Tip: Start with LM Studio and the ChatMusician model"
echo "           for best music generation results!"
echo ""
echo "Happy music making! 🎵✨"
