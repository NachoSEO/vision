#!/bin/bash
PLIST_PATH="$HOME/Library/LaunchAgents/com.vision.server.plist"

launchctl unload "$PLIST_PATH" 2>/dev/null
rm -f "$PLIST_PATH"
echo "Vision server stopped and uninstalled."
