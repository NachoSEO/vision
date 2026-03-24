#!/usr/bin/env node

const http = require("http");
const { spawn } = require("child_process");
const fs = require("fs");
const crypto = require("crypto");

const PORT = 3220;
let currentProcess = null;
let sessionId = null;

function saveScreenshot(base64Data) {
  const id = crypto.randomUUID();
  const filePath = `/tmp/vision-${id}.png`;
  fs.writeFileSync(filePath, Buffer.from(base64Data, "base64"));
  return filePath;
}

function sendError(res, status, message) {
  if (res.headersSent) return;
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: message }));
}

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (req.method === "POST" && req.url === "/new-session") {
    if (currentProcess) {
      currentProcess.kill();
      currentProcess = null;
    }
    sessionId = null;
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (req.method === "POST" && req.url === "/chat") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      let data;
      try {
        data = JSON.parse(body);
      } catch (err) {
        sendError(res, 400, "Invalid JSON: " + err.message);
        return;
      }
      handleChat(data, res, req);
    });
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

function handleChat(data, res, req) {
  const { message, screenshot, url, title } = data;

  let screenshotPath = null;
  if (screenshot) {
    screenshotPath = saveScreenshot(screenshot);
  }

  let prompt;
  if (screenshotPath) {
    const context = url ? `\nThe user is viewing: ${title || "a page"} (${url})` : "";
    prompt = `Read the image file at ${screenshotPath} using the Read tool. This is a screenshot of the user's browser.${context}\n\nAnswer the user's question about what they see on screen.\n\nUser's question: ${message}`;
  } else {
    prompt = message;
  }

  const args = [
    "-p", prompt,
    "--output-format", "stream-json",
    "--verbose",
    "--model", "opus",
    "--allowedTools", "Read",
  ];

  if (sessionId) {
    args.push("--resume", sessionId);
  }

  if (currentProcess) {
    currentProcess.kill();
    currentProcess = null;
  }

  // Start SSE stream
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
  });

  console.log("[vision] Spawning claude with args:", args.slice(0, 4).join(" "), "...");
  const claude = spawn("claude", args, {
    stdio: ["pipe", "pipe", "pipe"],
  });

  currentProcess = claude;
  let buffer = "";
  let finished = false;
  let gotOutput = false;

  function finish() {
    if (finished) return;
    finished = true;
    currentProcess = null;
    if (screenshotPath) {
      try { fs.unlinkSync(screenshotPath); } catch (_) {}
    }
    try {
      res.write("data: [DONE]\n\n");
      res.end();
    } catch (_) {}
  }

  claude.stdout.on("data", (chunk) => {
    if (!gotOutput) { gotOutput = true; console.log("[vision] Got first stdout chunk"); }
    buffer += chunk.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop();

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const parsed = JSON.parse(line);

        if (parsed.type === "assistant" && parsed.message?.content) {
          for (const block of parsed.message.content) {
            if (block.type === "text" && block.text) {
              res.write(`data: ${JSON.stringify({ type: "delta", text: block.text })}\n\n`);
            }
          }
        }

        if (parsed.type === "result") {
          sessionId = parsed.session_id;
          res.write(`data: ${JSON.stringify({ type: "done", sessionId: parsed.session_id, text: parsed.result || "" })}\n\n`);
        }
      } catch (_) {}
    }
  });

  claude.stderr.on("data", (chunk) => {
    process.stderr.write(chunk);
  });

  claude.on("close", (code) => {
    console.log(`[vision] Claude exited with code ${code}, gotOutput=${gotOutput}`);
    if (code !== 0 && code !== null && !finished) {
      try {
        res.write(`data: ${JSON.stringify({ type: "error", message: `Claude exited with code ${code}` })}\n\n`);
      } catch (_) {}
    }
    finish();
  });

  claude.on("error", (err) => {
    if (!finished) {
      try {
        res.write(`data: ${JSON.stringify({ type: "error", message: err.message })}\n\n`);
      } catch (_) {}
    }
    finish();
  });

  claude.stdin.end();

  // Clean up if client disconnects mid-stream
  res.on("close", () => {
    if (!finished && currentProcess === claude) {
      console.log("[vision] Client disconnected, killing claude");
      claude.kill();
      finished = true;
      currentProcess = null;
    }
  });
}

server.listen(PORT, "127.0.0.1", () => {
  console.log(`\n  Vision server running at http://127.0.0.1:${PORT}\n`);
  console.log("  Open the Vision extension sidebar in Chrome to start chatting.\n");
});
