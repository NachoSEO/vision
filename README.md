# Vision

Chrome extension that gives Claude "eyes" — capture your browser screen and chat about what you see, powered by Claude Code.

## How it works

1. Open the Vision sidebar in Chrome
2. Ask a question about what you see on screen
3. A screenshot is automatically captured and sent to Claude
4. Claude reads the screenshot and responds with accurate UI guidance

No API key needed — uses your existing Claude Code subscription.

## Architecture

```
Chrome Extension (sidebar + screenshot capture)
        ↓ fetch to localhost:3220
Local Server (saves screenshot, runs claude -p)
        ↓ spawns
Claude Code CLI (reads screenshot, responds)
```

## Setup

### Quick install (auto-starts server on login)

```bash
bash install.sh
```

Then load the extension in Chrome:
1. Open `chrome://extensions`
2. Enable **Developer Mode** (top right)
3. Click **Load unpacked** → select the `extension/dist` folder
4. Click the Vision icon in the toolbar

### Manual setup

**1. Install extension dependencies and build:**

```bash
cd extension
npm install
npx vite build
```

**2. Start the server:**

```bash
node native-host/host.js
```

**3. Load the extension in Chrome** (same steps as above)

## Usage

- Click the **Vision icon** in Chrome toolbar to open the sidebar
- Type a question and press **Enter** (or click Send)
- A screenshot of your current tab is captured automatically with each message
- Click **New Chat** to start a fresh conversation
- The server must be running for the extension to work (green dot = connected)

## Project structure

```
vision/
├── extension/           # Chrome extension (Manifest V3 + React)
│   ├── src/
│   │   ├── background/  # Service worker (screenshot + server communication)
│   │   ├── sidepanel/   # React chat UI
│   │   └── manifest.json
│   └── dist/            # Built extension (load this in Chrome)
├── native-host/
│   └── host.js          # Local HTTP server → claude -p bridge
├── install.sh           # One-click installer (LaunchAgent + extension build)
└── uninstall.sh         # Remove LaunchAgent
```

## Requirements

- **Node.js** 18+
- **Claude Code** CLI installed and authenticated
- **Chrome** 116+
