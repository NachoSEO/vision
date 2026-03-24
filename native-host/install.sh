#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
HOST_PATH="$SCRIPT_DIR/host.js"
MANIFEST_NAME="com.anthropic.vision"

# Patch shebang with absolute node path
NODE_PATH="$(which node)"
if [ -z "$NODE_PATH" ]; then
  echo "Error: node not found in PATH"
  exit 1
fi
sed -i '' "1s|^#!.*|#!${NODE_PATH}|" "$HOST_PATH"
echo "Using node: $NODE_PATH"

# Make host executable
chmod +x "$HOST_PATH"

# Detect Chrome native messaging hosts directory
if [[ "$OSTYPE" == "darwin"* ]]; then
  TARGET_DIR="$HOME/Library/Application Support/Google/Chrome/NativeMessagingHosts"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
  TARGET_DIR="$HOME/.config/google-chrome/NativeMessagingHosts"
else
  echo "Unsupported OS: $OSTYPE"
  exit 1
fi

mkdir -p "$TARGET_DIR"

# Read extension ID from argument or prompt
EXT_ID="${1:-}"
if [ -z "$EXT_ID" ]; then
  echo ""
  echo "To find your extension ID:"
  echo "  1. Open chrome://extensions"
  echo "  2. Enable Developer Mode"
  echo "  3. Load the extension (Load unpacked → extension/dist)"
  echo "  4. Copy the extension ID shown below the extension name"
  echo ""
  read -p "Enter your Chrome extension ID: " EXT_ID
fi

if [ -z "$EXT_ID" ]; then
  echo "Error: Extension ID is required"
  exit 1
fi

# Write manifest
cat > "$TARGET_DIR/$MANIFEST_NAME.json" << EOF
{
  "name": "$MANIFEST_NAME",
  "description": "Vision - Screenshot bridge for Claude Code",
  "path": "$HOST_PATH",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://$EXT_ID/"]
}
EOF

echo "Native messaging host installed successfully!"
echo "  Manifest: $TARGET_DIR/$MANIFEST_NAME.json"
echo "  Host: $HOST_PATH"
echo "  Extension ID: $EXT_ID"
