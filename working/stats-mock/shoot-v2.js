// Headless screenshots of stats-mock-v2.html at a 390 x 844 phone viewport (2x pixels). Never opens a visible window.
// A copy of shoot.js with the v2 page, output folder and shot list; its Chrome profile is named .headless-* so
// view-mock-astra/build-10/run-capped.ps1 (the CPU cap every headless run goes through) finds its processes, and the
// profile is deleted once Chrome has exited.
// Usage (capped): run-capped.ps1 ... -NodeArgs "<abs path>/shoot-v2.js" -> writes shots-v2/*.png and prints each
// page's measured layout width
// Chrome's --window-size alone laid the page out wider than 390 px (the right side came out clipped), so this drives
// headless Chrome over the DevTools protocol and sets the viewport with Emulation.setDeviceMetricsOverride.
// Each shot is one URL; the page reads ?open, ?type, ?metric, ?scroll and ?reset (see the page's header comment).
"use strict";
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const VIEWPORT = { width: 390, height: 844, deviceScaleFactor: 2, mobile: true };
const SETTLE_MS = 600;
const PAGE = pathToFileURL(path.join(__dirname, "stats-mock-v2.html")).href;
const OUT = path.join(__dirname, "shots-v2");

const SHOTS = [
  ["1-top", ""],
  ["2-zones-swing-rate", "?metric=swingRate&scroll=zones"],
  ["3-reset-confirm", "?confirm=1&scroll=reset"],
  ["4-all-levels-all-time", "?level=all&when=all"],
  ["5-timing-habit", "?scroll=timing"],
];

const delay = ms => new Promise(r => setTimeout(r, ms));

async function waitForPort(profile) {
  const file = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100; i++) {
    if (fs.existsSync(file)) {
      const port = fs.readFileSync(file, "utf8").split("\n")[0].trim();
      if (port) return port;
    }
    await delay(100);
  }
  throw new Error("Chrome never wrote DevToolsActivePort");
}

// A minimal DevTools client: send(method, params) resolves with the result; events go to onEvent.
function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const waiters = [];
  ws.onmessage = e => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (msg.method) {
      for (const w of waiters.splice(0)) w.method === msg.method ? w.resolve(msg.params) : waiters.push(w);
    }
  };
  const ready = new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  return {
    ready,
    send: (method, params = {}) => new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    }),
    once: method => new Promise(resolve => waiters.push({ method, resolve })),
    close: () => ws.close(),
  };
}

async function shoot(cdp, name, query) {
  const loaded = cdp.once("Page.loadEventFired");
  await cdp.send("Page.navigate", { url: PAGE + query });
  await loaded;
  await delay(SETTLE_MS);
  const probe = await cdp.send("Runtime.evaluate", {
    expression: "JSON.stringify({w: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth,"
      + " panel: document.getElementById('stats-panel').scrollWidth, body: document.getElementById('stats-body').scrollWidth,"
      + " bodyW: document.getElementById('stats-body').clientWidth})",
    returnByValue: true,
  });
  const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
  const file = path.join(OUT, `${name}.png`);
  fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
  return { file, size: fs.statSync(file).size, layout: probe.result.value };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), ".headless-"));
  const chrome = spawn(CHROME, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--no-default-browser-check",
    `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
  ], { stdio: "ignore" });
  let written = 0;
  try {
    const port = await waitForPort(profile);
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = targets.find(t => t.type === "page");
    const cdp = connect(page.webSocketDebuggerUrl);
    await cdp.ready;
    await cdp.send("Page.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", VIEWPORT);
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    for (const [name, query] of SHOTS) {
      const r = await shoot(cdp, name, query);
      console.log(`${name}: ${r.size} bytes, layout ${r.layout}`);
      if (r.size > 0) written++;
    }
    cdp.close();
  } finally {
    const exited = new Promise(r => (chrome.exitCode === null ? chrome.once("exit", r) : r()));
    chrome.kill();
    await exited;
    // Chrome's helper processes can hold the profile a moment after the browser exits: retry the delete.
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
    console.log(`profile ${profile} ${fs.existsSync(profile) ? "STILL PRESENT" : "deleted"}`);
  }
  console.log(`shots written ${written} of ${SHOTS.length}`);
  if (written !== SHOTS.length) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
