// Minimal Chrome DevTools Protocol driver: starts the system Chrome headless
// and talks to it over the WebSocket that Node 22+ has built in.
// No npm packages needed.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CANDIDATES = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/snap/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

export function findChrome() {
  const found = CANDIDATES.find((p) => p && existsSync(p));
  if (!found) throw new Error("Chrome not found. Install Google Chrome or Chromium, or set CHROME_PATH.");
  return found;
}

/** Starts Chrome and returns a browser handle. */
export async function launch({ executablePath = findChrome(), timeout = 20000 } = {}) {
  if (typeof WebSocket === "undefined") throw new Error("Node 22 or newer is needed (built-in WebSocket).");
  const profile = await mkdtemp(join(tmpdir(), "iso-verify-"));
  const proc = spawn(executablePath, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--hide-scrollbars",
    "--disable-extensions", "--disable-background-networking", "--mute-audio",
    "--font-render-hinting=none", "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });

  const wsUrl = await new Promise((ok, fail) => {
    let buf = "";
    const timer = setTimeout(() => fail(new Error("Chrome did not start in time")), timeout);
    proc.stderr.on("data", (d) => {
      buf += d;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(timer); ok(m[1]); }
    });
    proc.on("exit", (code) => { clearTimeout(timer); fail(new Error(`Chrome exited (${code}): ${buf.slice(-400)}`)); });
  });

  const ws = new WebSocket(wsUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = () => fail(new Error("cannot connect to Chrome")); });
  let seq = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id != null && pending.has(msg.id)) {
      const { ok, fail } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? fail(new Error(`${msg.error.message} ${msg.error.data ?? ""}`)) : ok(msg.result);
    } else if (msg.method) {
      for (const l of listeners) l(msg);
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, fail) => {
    const id = ++seq;
    pending.set(id, { ok, fail });
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });

  return {
    async newPage({ width = 1280, height = 900, scale = 2 } = {}) {
      const { targetId } = await send("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
      return makePage({ send: (m, p) => send(m, p, sessionId), sessionId, listeners, width, height, scale });
    },
    async close() {
      try { await send("Browser.close"); } catch { /* already gone */ }
      ws.close();
      await new Promise((ok) => (proc.exitCode != null ? ok() : proc.once("exit", ok)));
      await rm(profile, { recursive: true, force: true }).catch(() => {});
    },
  };
}

async function makePage({ send, sessionId, listeners, width, height, scale }) {
  const problems = [];
  const waiters = [];
  listeners.add((msg) => {
    if (msg.sessionId !== sessionId) return;
    const p = msg.params;
    switch (msg.method) {
      case "Runtime.exceptionThrown":
        problems.push(`page error: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`);
        break;
      case "Runtime.consoleAPICalled":
        if (p.type === "error" || p.type === "warning" || p.type === "assert") {
          problems.push(`console ${p.type}: ${p.args.map((a) => a.value ?? a.description ?? "").join(" ")}`);
        }
        break;
      case "Log.entryAdded":
        if (p.entry.level === "error") problems.push(`log error: ${p.entry.text}${p.entry.url ? ` (${p.entry.url})` : ""}`);
        break;
      case "Network.loadingFailed":
        if (!p.canceled) problems.push(`request failed: ${p.errorText}`);
        break;
      case "Network.responseReceived":
        if (p.response.status >= 400) problems.push(`HTTP ${p.response.status}: ${p.response.url}`);
        break;
    }
    for (const w of [...waiters]) if (w.method === msg.method) { waiters.splice(waiters.indexOf(w), 1); w.ok(p); }
  });
  const waitFor = (method, timeout = 15000) => new Promise((ok, fail) => {
    const w = { method, ok };
    waiters.push(w);
    setTimeout(() => { const i = waiters.indexOf(w); if (i >= 0) { waiters.splice(i, 1); fail(new Error(`timeout waiting for ${method}`)); } }, timeout);
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Log.enable");
  await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });

  const page = {
    problems,
    async goto(url) {
      const loaded = waitFor("Page.loadEventFired");
      const r = await send("Page.navigate", { url });
      if (r.errorText) throw new Error(`cannot open ${url}: ${r.errorText}`);
      await loaded;
      await page.evaluate("document.fonts ? document.fonts.ready.then(() => true) : true");
    },
    /** Runs an expression (or a function and its arguments) in the page; returns its value. */
    async evaluate(fn, ...args) {
      const expression = typeof fn === "function" ? `(${fn.toString()})(...${JSON.stringify(args)})` : fn;
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async media({ scheme, reducedMotion } = {}) {
      const features = [];
      if (scheme) features.push({ name: "prefers-color-scheme", value: scheme });
      features.push({ name: "prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference" });
      await send("Emulation.setEmulatedMedia", { features });
    },
    async key(key) {
      const codes = { ArrowLeft: 37, ArrowRight: 39, Enter: 13 };
      for (const type of ["keyDown", "keyUp"]) {
        await send("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: codes[key] ?? 0 });
      }
    },
    /** PNG of the page, or of a rectangle {x, y, width, height} in CSS px. */
    async screenshot(path, clip) {
      const { writeFile } = await import("node:fs/promises");
      if (!clip) {
        const m = await send("Page.getLayoutMetrics");
        const s = m.cssContentSize ?? m.contentSize;
        clip = { x: 0, y: 0, width: Math.ceil(s.width), height: Math.ceil(s.height) };
      }
      const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { ...clip, scale: 1 } });
      await writeFile(path, Buffer.from(r.data, "base64"));
    },
    wait: (ms) => new Promise((ok) => setTimeout(ok, ms)),
  };
  return page;
}
