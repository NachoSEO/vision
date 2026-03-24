#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
HOST_PATH="$SCRIPT_DIR/native-host/host.js"
PLIST_NAME="com.vision.server"
PLIST_PATH="$HOME/Library/LaunchAgents/$PLIST_NAME.plist"
NODE_PATH="$(which node)"

echo ""
echo "  Vision Installer"
echo "  ================"
echo ""

if [ -z "$NODE_PATH" ]; then
  echo "Error: node not found. Install Node.js first."
  exit 1
fi

echo "  Node: $NODE_PATH"
echo "  Server: $HOST_PATH"
echo ""

# Build extension if not built
if [ ! -d "$SCRIPT_DIR/extension/dist" ]; then
  echo "  Building extension..."
  cd "$SCRIPT_DIR/extension" && npm install && npx vite build
  echo ""
fi

# Create LaunchAgent to auto-start the server on login
mkdir -p "$HOME/Library/LaunchAgents"
cat > "$PLIST_PATH" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>$PLIST_NAME</string>
    <key>ProgramArguments</key>
    <array>
        <string>$NODE_PATH</string>
        <string>$HOST_PATH</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/tmp/vision-server.log</string>
    <key>StandardErrorPath</key>
    <string>/tmp/vision-server.log</string>
</dict>
</plist>
EOF

# Load the LaunchAgent
launchctl unload "$PLIST_PATH" 2>/dev/null || true
launchctl load "$PLIST_PATH"

echo "  Server installed and running! (auto-starts on login)"
echo ""
echo "  Next steps:"
echo "    1. Open chrome://extensions in Chrome"
echo "    2. Enable Developer Mode (top right toggle)"
echo "    3. Click 'Load unpacked' → select: $SCRIPT_DIR/extension/dist"
echo "    4. Click the Vision icon in Chrome toolbar"
echo ""
echo "  To uninstall: bash $SCRIPT_DIR/uninstall.sh"
echo ""
