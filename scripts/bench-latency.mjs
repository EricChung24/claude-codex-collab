#!/usr/bin/env node
// 量 SoCollab 自己加上去的延遲（不是 AI 的思考時間）
//   node scripts/bench-latency.mjs            （預設跑 10 秒）
//   node scripts/bench-latency.mjs --secs 20 --rate 80
// 做法：用一個假的 AI，每秒吐出很多行「BENCH 編號 時間」，同時像儀表板一樣去拿畫面資料，
// 量「AI 吐出一行」到「儀表板拿到這一行」中間隔了多久；另外量主程式有沒有卡住（event loop 延遲）、
// 每次給畫面的資料有多大、產生要多久，以及主程式用了多少 CPU。
// 不會連網路，也不會叫真的 AI。

import { spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const SECS = arg("--secs", 10);
const RATE = arg("--rate", 60); // 每秒幾行
const isWin = process.platform === "win32";
const dir = mkdtempSync(path.join(os.tmpdir(), "collab-bench-"));
const ws = path.join(dir, "ws");
mkdirSync(ws, { recursive: true });

// 假的 AI：照 Claude 的 stream-json 格式吐字；每一行都帶著吐出的時間
const FAKE = `#!/usr/bin/env node
process.stdin.resume();
process.stdin.on("data", () => {});
const out = (o) => process.stdout.write(JSON.stringify(o) + "\\n");
out({ type: "system", subtype: "init" });
const pad = " lorem ipsum dolor sit amet".repeat(5);
let i = 0;
const end = Date.now() + ${SECS * 1000};
const t = setInterval(() => {
  if (Date.now() > end) {
    clearInterval(t);
    out({ type: "result", subtype: "success", result: "RULES-ACK APPROVED" });
    setTimeout(() => process.exit(0), 50);
    return;
  }
  out({ type: "assistant", message: { content: [{ type: "text", text: "BENCH " + (i++) + " " + Date.now() + pad }] } });
}, ${Math.max(1, Math.round(1000 / RATE))});
`;
writeFileSync(path.join(dir, "fake-ai.mjs"), FAKE, "utf8");
let bin;
if (isWin) {
  bin = path.join(dir, "fake-ai.cmd");
  writeFileSync(bin, '@ECHO off\r\nnode "%~dp0\\fake-ai.mjs" %*\r\n', "utf8");
} else {
  bin = path.join(dir, "fake-ai.mjs");
  chmodSync(bin, 0o755);
}

// 偷偷量主程式：event loop 延遲和 CPU，結束時寫到檔案
const probeOut = path.join(dir, "probe.json");
const PROBE = `import { monitorEventLoopDelay } from "node:perf_hooks";
import { writeFileSync } from "node:fs";
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
// 開頭 3 秒是程式啟動（載入、開儀表板），另外量；之後才算「工作中」的卡頓
setTimeout(() => h.reset(), 3000).unref();
if (process.env.BENCH_TRACE) { let last = performance.now(); setInterval(() => { const n = performance.now(); if (n - last > 40) process.stderr.write("LAG " + Math.round(n - last) + "ms at +" + Math.round(n) + "\\n"); last = n; }, 10).unref(); }
const c0 = process.cpuUsage(), t0 = Date.now();
process.on("exit", () => {
  h.disable();
  const c = process.cpuUsage(c0), wall = Date.now() - t0;
  try { writeFileSync(${JSON.stringify(probeOut)}, JSON.stringify({ p50: h.percentile(50) / 1e6, p99: h.percentile(99) / 1e6, max: h.max / 1e6, cpuMs: (c.user + c.system) / 1000, wallMs: wall })); } catch {}
});
`;
const probeFile = path.join(dir, "probe.mjs");
writeFileSync(probeFile, PROBE, "utf8");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 18000 + Math.floor(Math.random() * 2000);
const env = { ...process.env, COLLAB_CLAUDE_BIN: bin, COLLAB_CODEX_BIN: bin, COLLAB_DASH_LINGER_MS: "200", NODE_OPTIONS: `--import ${pathToFileURL(probeFile).href}` };
const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "-w", ws, "--no-open", "--port", String(port), "--claude-sub-model", "x", "--codex-sub-model", "x", "bench"], { env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
let out = "";
child.stdout.on("data", (d) => (out += d));
child.stderr.on("data", (d) => (out += d));
const exited = new Promise((r) => child.on("close", r));

const tStart = Date.now();
let url = null;
for (let i = 0; i < 150 && !url; i++) { url = /http:\/\/127\.0\.0\.1:\d+\/\?t=[0-9a-f]+/.exec(out)?.[0]; if (!url) await sleep(100); }
if (!url) { console.log("儀表板沒有開起來\n" + out); child.kill(); process.exit(1); }
const startupMs = Date.now() - tStart;
const base = url.split("/?")[0], token = url.split("t=")[1];

// 從畫面資料裡找到 BENCH 行，記下「拿到的時間 − 吐出的時間」
const seen = new Set(), lat = [];
function take(s, now) {
  for (const t of s.turns || []) for (const l of t.lines || []) {
    const m = /^BENCH (\d+) (\d+)/.exec(l.text || "");
    if (!m || seen.has(m[1])) continue;
    seen.add(m[1]);
    lat.push(now - Number(m[2]));
  }
}
const sizes = [], gen = [];
let mode = "poll";
const deadline = Date.now() + (SECS + 15) * 1000;
const done = () => /approved|closed|stopped|failed|done/i.test(lastStatus) || Date.now() > deadline;
let lastStatus = "";

// 有即時推送（/api/events）就用推送，沒有就像舊版一樣每秒拿一次
const ev = await fetch(`${base}/api/events?t=${token}`).catch(() => null);
if (ev && ev.ok && /event-stream/.test(ev.headers.get("content-type") || "")) {
  mode = "push";
  const rd = ev.body.getReader(), dec = new TextDecoder();
  let buf = "";
  while (!done()) {
    const { value, done: end } = await Promise.race([rd.read(), sleep(1000).then(() => ({ value: null }))]);
    if (end) break;
    if (!value) continue;
    buf += dec.decode(value, { stream: true });
    let k;
    while ((k = buf.indexOf("\n\n")) >= 0) {
      const block = buf.slice(0, k); buf = buf.slice(k + 2);
      const data = block.split("\n").filter((x) => x.startsWith("data:")).map((x) => x.slice(5).trimStart()).join("\n");
      if (!data) continue;
      const now = Date.now();
      sizes.push(data.length);
      const s = JSON.parse(data);
      lastStatus = s.status || lastStatus;
      take(s, now);
    }
  }
  rd.cancel().catch(() => {});
} else {
  while (!done()) {
    const t0 = performance.now();
    const r = await fetch(`${base}/api/state?t=${token}`, { cache: "no-store" });
    const raw = await r.text();
    const now = Date.now();
    gen.push(performance.now() - t0);
    sizes.push(raw.length);
    const s = JSON.parse(raw);
    lastStatus = s.status || lastStatus;
    take(s, now);
    await sleep(1000);
  }
}
await fetch(`${base}/api/stop?t=${token}`, { method: "POST" }).catch(() => {});
await Promise.race([exited, sleep(15000)]);
try { child.kill(); } catch {}

const probe = existsSync(probeOut) ? JSON.parse(readFileSync(probeOut, "utf8")) : null;
const q = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor((s.length - 1) * p))]; };
const f = (n) => (Number.isFinite(n) ? Math.round(n) : "-");
const result = {
  mode,
  lines: seen.size,
  latencyAvgMs: f(lat.reduce((a, b) => a + b, 0) / (lat.length || 1)),
  latencyP95Ms: f(q(lat, 0.95)),
  latencyMaxMs: f(Math.max(...lat)),
  stateKB: f(Math.max(...sizes, 0) / 1024),
  startupMs,
  loopLagP99Ms: probe ? Number(probe.p99.toFixed(1)) : "-",
  loopLagMaxMs: probe ? Number(probe.max.toFixed(1)) : "-",
  cpuPct: probe ? Number(((probe.cpuMs / probe.wallMs) * 100).toFixed(1)) : "-",
};
console.log(JSON.stringify(result));
if (process.env.BENCH_TRACE) console.log(out.split("\n").filter((l) => /LAG|棒|turn|結果|Result|報告|report/i.test(l)).join("\n"));
try { rmSync(dir, { recursive: true, force: true }); } catch {}
