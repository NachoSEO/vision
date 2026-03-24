# Vision - Chrome Extension

Chrome extension that gives Claude "eyes" by capturing browser screenshots.

## Architecture
- `extension/` - Chrome Manifest V3 extension with React side panel
- `native-host/` - Node.js native messaging host that bridges to `claude -p`

## Development
- `npm run dev` - Start extension dev server (Vite + CRXJS)
- `npm run build` - Build extension for production
- `npm run install:host` - Register native messaging host
- `npm test` - Run native host tests

## How it works
1. Extension captures tab screenshots via `chrome.tabs.captureVisibleTab()`
2. Sends screenshot + message to native host via Chrome Native Messaging
3. Native host saves screenshot to `/tmp/`, runs `claude -p` with the image path
4. Claude reads the screenshot, responds with UI guidance
5. Response streams back to the extension's side panel
