#!/usr/bin/env node
// 測試「緊急停止」和「冷卻」真的會把 AI 全部關掉（Windows、Mac、Linux 都可以跑）
//   node scripts/test-stop.mjs
// 用一個假的 AI：它自己不動，還叫出一個「換了程序組、不理會關閉訊號、抓著輸出不放」的孫程序，
// 這正是之前按停止沒用的情況：只關得掉 AI 本人，它叫出來的程式還在跑，任務也一直顯示「進行中」。

import { spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const isWin = process.platform === "win32";
const dir = mkdtempSync(path.join(os.tmpdir(), "collab-stop-"));
const pidFile = path.join(dir, "pids.txt");

const FAKE = `#!/usr/bin/env node
import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";
const pidFile = process.env.FAKE_PIDS;
appendFileSync(pidFile, process.pid + "\\n");
process.stdin.resume();
process.stdin.on("data", () => {});
console.log(JSON.stringify({ type: "system", subtype: "init" }));
const code = [
  "const { spawn } = require('child_process');",
  "const { appendFileSync } = require('fs');",
  "process.on('SIGTERM', () => {});",
  "const f = process.argv[1];",
  "const g = spawn(process.execPath, ['-e', \\"process.on('SIGTERM',()=>{});require('fs').appendFileSync(process.argv[1], process.pid+'\\\\\\\\n');setInterval(()=>{},1000)\\", f], { detached: true, stdio: ['ignore', 'inherit', 'inherit'] });",
  "appendFileSync(f, process.pid + '\\\\n');",
  "setInterval(() => {}, 1000);",
].join("\\n");
spawn(process.execPath, ["-e", code, pidFile], { stdio: ["ignore", "inherit", "inherit"], detached: true });
setInterval(() => {}, 1000);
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

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === "EPERM";
  }
};
const everyPid = new Set(); // 測試結束時全部清掉，不留垃圾
const pids = () => {
  const list = existsSync(pidFile) ? readFileSync(pidFile, "utf8").split(/\s+/).filter(Boolean).map(Number) : [];
  for (const p of list) everyPid.add(p);
  return list;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (fn, ms, step = 250) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(step);
  }
  return null;
};

let failed = 0;
const check = (ok, msg) => {
  console.log(`${ok ? "✔" : "✖"} ${msg}`);
  if (!ok) failed++;
};

async function scenario(name, fn) {
  console.log(`\n── ${name} ──`);
  const ws = path.join(dir, name);
  mkdirSync(ws, { recursive: true });
  writeFileSync(pidFile, "", "utf8");
  const port = 17000 + Math.floor(Math.random() * 2000);
  const env = { ...process.env, FAKE_PIDS: pidFile, COLLAB_CLAUDE_BIN: bin, COLLAB_CODEX_BIN: bin, COLLAB_DASH_LINGER_MS: "200", COLLAB_PROC_SCAN_MS: "1000" };
  const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "-w", ws, "--no-open", "--port", String(port), "--codex-sub-model", "x", "--claude-sub-model", "x", "測試停止"], { env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
  let exitCode;
  const exited = new Promise((r) => child.on("close", (c) => r((exitCode = c))));
  const url = await waitFor(() => /http:\/\/127\.0\.0\.1:\d+\/\?t=[0-9a-f]+/.exec(out)?.[0], 15000);
  if (!url) {
    check(false, "儀表板沒有開起來");
    console.log(out);
    child.kill();
    return;
  }
  const base = url.split("/?")[0];
  const token = url.split("t=")[1];
  const api = (p, body) => fetch(`${base}${p}?t=${token}`, body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
  const ready = await waitFor(() => pids().length >= 3, 15000);
  check(Boolean(ready), `假的 AI 和它叫出來的程序都開始跑了（${pids().length} 個）`);
  await fn({ api, exited, getExit: () => exitCode });
  if (exitCode === undefined) {
    child.kill();
    await exited;
  }
}

await scenario("stop", async ({ api, exited, getExit }) => {
  const t0 = Date.now();
  await api("/api/stop", {});
  await Promise.race([exited, sleep(30000)]);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  check(getExit() === 130, `按了緊急停止，程式結束了（結束碼 ${getExit()}，花 ${secs} 秒）`);
  const left = await waitFor(() => (pids().every((p) => !alive(p)) ? "ok" : null), 5000);
  check(Boolean(left), `AI 叫出來的程序全部關掉了${left ? "" : `（還活著：${pids().filter(alive).join(", ")}）`}`);
});

await scenario("pause", async ({ api }) => {
  await api("/api/pause", { paused: true });
  const st = await waitFor(async () => {
    const s = await api("/api/state");
    return s.status === "paused" ? s : null;
  }, 20000);
  check(Boolean(st), "按了冷卻，狀態變成「冷卻中」");
  const left = await waitFor(() => (pids().every((p) => !alive(p)) ? "ok" : null), 8000);
  check(Boolean(left), `冷卻時 AI 全部放下手邊的工作（程序都關掉了）${left ? "" : `（還活著：${pids().filter(alive).join(", ")}）`}`);
  writeFileSync(pidFile, "", "utf8");
  await api("/api/pause", { paused: false });
  const again = await waitFor(() => pids().length >= 1, 15000);
  check(Boolean(again), "按繼續之後，同一棒重新開始");
  await api("/api/stop", {});
});

// 清掉暫存
pids();
for (const p of everyPid) {
  if (!alive(p)) continue;
  try {
    if (isWin) spawn("taskkill", ["/pid", String(p), "/T", "/F"], { windowsHide: true, stdio: "ignore" }).on("error", () => {});
    else process.kill(p, "SIGKILL");
  } catch {}
}
try {
  rmSync(dir, { recursive: true, force: true });
} catch {}
console.log(failed ? `\n✖ ${failed} 項沒通過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
