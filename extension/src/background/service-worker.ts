const SERVER_URL = "http://127.0.0.1:3220";

let isConnected = false;
let lastError = "";

async function checkConnection(): Promise<boolean> {
  try {
    const res = await fetch(`${SERVER_URL}/health`);
    const ok = res.ok;
    if (ok !== isConnected) {
      isConnected = ok;
      lastError = ok ? "" : "Server not responding";
      broadcastStatus(ok);
    }
    return ok;
  } catch {
    if (isConnected) {
      isConnected = false;
      lastError = "Server not running. Start it with: node native-host/host.js";
      broadcastStatus(false);
    }
    return false;
  }
}

function broadcastStatus(connected: boolean) {
  chrome.runtime
    .sendMessage({ type: "connection_status", connected, error: connected ? "" : lastError })
    .catch(() => {});
}

// Handle messages from side panel
chrome.runtime.onMessage.addListener(
  (msg: { type: string; message?: string }, _sender, sendResponse) => {
    if (msg.type === "send_chat") {
      handleChatMessage(msg.message || "");
      sendResponse({ ok: true });
    } else if (msg.type === "new_session") {
      fetch(`${SERVER_URL}/new-session`, { method: "POST" }).catch(() => {});
      sendResponse({ ok: true });
    } else if (msg.type === "get_status") {
      checkConnection().then((connected) => {
        sendResponse({ connected, error: lastError });
      });
      return true; // async response
    }
    return true;
  }
);

async function handleChatMessage(message: string) {
  const connected = await checkConnection();
  if (!connected) {
    chrome.runtime
      .sendMessage({
        type: "error",
        message: lastError || "Server not running",
      })
      .catch(() => {});
    return;
  }

  try {
    const screenshot = await captureScreenshot();

    // Get current tab info
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = tab?.url || "";
    const title = tab?.title || "";

    const res = await fetch(`${SERVER_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, screenshot, url, title }),
    });

    if (!res.ok || !res.body) {
      throw new Error(`Server error: ${res.status}`);
    }

    // Read SSE stream
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const data = line.slice(6);
        if (data === "[DONE]") continue;

        try {
          const parsed = JSON.parse(data);
          chrome.runtime.sendMessage(parsed).catch(() => {});

          // Store sessionId
          if (parsed.type === "done" && parsed.sessionId) {
            chrome.storage.session.set({ sessionId: parsed.sessionId });
          }
        } catch {}
      }
    }
  } catch (err) {
    chrome.runtime
      .sendMessage({
        type: "error",
        message: `Error: ${err instanceof Error ? err.message : String(err)}`,
      })
      .catch(() => {});
  }
}

async function captureScreenshot(): Promise<string> {
  const dataUrl = await chrome.tabs.captureVisibleTab({ format: "png" });

  // Resize to fit within 1920px - large enough to read text
  const MAX_DIM = 1920;
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);

  let { width, height } = bitmap;
  if (width > MAX_DIM || height > MAX_DIM) {
    const scale = Math.min(MAX_DIM / width, MAX_DIM / height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const resizedBlob = await canvas.convertToBlob({ type: "image/png" });
  const buf = await resizedBlob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Open side panel on extension icon click
chrome.action.onClicked.addListener((tab) => {
  if (tab.id) {
    chrome.sidePanel.open({ tabId: tab.id });
  }
});

// Poll connection status every 10s
chrome.alarms.create("checkConnection", { periodInMinutes: 0.17 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "checkConnection") {
    checkConnection();
  }
});

// Check on startup
checkConnection();
