#!/bin/bash
# FinTracker - One-click Mac/Linux setup
# Run: bash setup.sh

echo ""
echo "=== FinTracker Setup ==="

# Check for Node.js
if ! command -v node &>/dev/null; then
  echo ""
  echo "[1/3] Node.js not found. Installing..."
  if command -v brew &>/dev/null; then
    brew install node
  elif command -v apt-get &>/dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
    sudo apt-get install -y nodejs
  else
    echo "Please install Node.js from https://nodejs.org then re-run this script."
    exit 1
  fi
else
  echo ""
  echo "[1/3] Node.js $(node --version) found."
fi

# Install dependencies
echo ""
echo "[2/3] Installing dependencies..."
npm install --legacy-peer-deps || { echo "npm install failed."; exit 1; }
echo "Dependencies installed."

echo ""
echo "[3/3] Setup complete!"
echo ""
echo "=== Next Steps ==="
echo "1. Install 'Expo Go' from the App Store on your iPhone"
echo "2. Run:  npx expo start"
echo "3. Scan the QR code with your iPhone camera"
echo "   (Make sure your phone and Mac are on the same Wi-Fi)"
echo ""
