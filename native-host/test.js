#!/usr/bin/env node

const { spawn } = require("child_process");
const path = require("path");
const assert = require("assert");

const HOST_PATH = path.join(__dirname, "host.js");

function encodeMessage(msg) {
  const json = JSON.stringify(msg);
  const buf = Buffer.from(json, "utf8");
  const header = Buffer.alloc(4);
  header.writeUInt32LE(buf.length, 0);
  return Buffer.concat([header, buf]);
}

function decodeMessages(data) {
  const messages = [];
  let offset = 0;
  while (offset + 4 <= data.length) {
    const len = data.readUInt32LE(offset);
    offset += 4;
    if (offset + len > data.length) break;
    const json = data.slice(offset, offset + len).toString("utf8");
    messages.push(JSON.parse(json));
    offset += len;
  }
  return messages;
}

async function test(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
  } catch (err) {
    console.error(`✗ ${name}`);
    console.error(`  ${err.message}`);
    process.exitCode = 1;
  }
}

async function testPing() {
  return new Promise((resolve, reject) => {
    const host = spawn("node", [HOST_PATH], { stdio: ["pipe", "pipe", "pipe"] });
    const chunks = [];

    host.stdout.on("data", (d) => chunks.push(d));

    host.stdin.write(encodeMessage({ type: "ping" }));

    setTimeout(() => {
      host.kill();
      const data = Buffer.concat(chunks);
      const msgs = decodeMessages(data);
      assert.strictEqual(msgs.length, 1);
      assert.strictEqual(msgs[0].type, "pong");
      resolve();
    }, 500);
  });
}

async function testNewSession() {
  return new Promise((resolve, reject) => {
    const host = spawn("node", [HOST_PATH], { stdio: ["pipe", "pipe", "pipe"] });
    const chunks = [];

    host.stdout.on("data", (d) => chunks.push(d));

    host.stdin.write(encodeMessage({ type: "new_session" }));

    setTimeout(() => {
      host.kill();
      const data = Buffer.concat(chunks);
      const msgs = decodeMessages(data);
      assert.strictEqual(msgs.length, 1);
      assert.strictEqual(msgs[0].type, "session_cleared");
      resolve();
    }, 500);
  });
}

async function testMessageEncoding() {
  // Test that encode/decode round-trips
  const original = { type: "chat", message: "hello", screenshot: "abc123" };
  const encoded = encodeMessage(original);
  const decoded = decodeMessages(encoded);
  assert.deepStrictEqual(decoded, [original]);
}

(async () => {
  console.log("Running native host tests...\n");
  await test("message encoding round-trip", testMessageEncoding);
  await test("ping/pong", testPing);
  await test("new_session", testNewSession);
  console.log("\nDone!");
})();
