#!/usr/bin/env node
// 量子代理「互相等」：用假 AI 跑同一個任務，比較一批一批和流水線。
//   node scripts/bench-workers.mjs
// 設定：2 號分身特別慢（像真的有一份比較大），3 號原本要等 1 號。量第一棒實作：
//   實際花的時間（牆上時鐘）、每份加起來做了多久、等待佔多少。
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tmp = mkdtempSync(path.join(os.tmpdir(), "bench-workers-"));
const runs = Number(process.argv[2]) || 3;
const CASES = [
  ["一批一批（原本）", [], {}],
  ["流水線，依賴一樣", ["--pipeline"], { COLLAB_MOCK_KEEP_DEPS: "1" }],
  ["流水線 + 規劃少標依賴", ["--pipeline"], {}],
];
function once(flags, env) {
  return new Promise((resolve) => {
    const ws = path.join(tmp, "w" + Math.random().toString(36).slice(2));
    const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "--mock", "--no-dashboard", "--auto-close", "-r", "1", "--lang", "zh", "--claude-workers", "1", "--codex-workers", "2", ...flags, "-w", ws, "hello page"], {
      env: { ...process.env, COLLAB_MOCK_DELAY: "250", COLLAB_MOCK_WORKER_DELAY: "2:1200", NO_COLOR: "1", ...env }, stdio: "ignore",
    });
    const timer = setTimeout(() => child.kill(), 300000);
    child.on("close", () => {
      clearTimeout(timer);
      const ev = readFileSync(path.join(ws, ".collab", "journal.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
      resolve(ev.find((e) => e.type === "workers_end")?.stats);
    });
  });
}
console.log(`每種跑 ${runs} 次，取平均（假 AI：每行 0.25 秒，2 號分身每行 1.2 秒）\n`);
const rows = [];
for (const [name, flags, env] of CASES) {
  const got = [];
  for (let i = 0; i < runs; i++) got.push(await once(flags, env));
  const avg = (k) => Math.round((got.reduce((a, g) => a + (g?.[k] ?? 0), 0) / got.length) * 10) / 10;
  rows.push({ name, wall: avg("wall"), work: avg("work"), waitPct: avg("waitPct"), parallel: avg("parallel") });
  console.log(`${name}：實際 ${avg("wall")} 秒，加起來做了 ${avg("work")} 秒，同時 ${avg("parallel")} 倍，等待佔 ${avg("waitPct")}%`);
}
const base = rows[0].wall;
console.log("\n" + rows.slice(1).map((r) => `${r.name}：比原本快 ${Math.round((1 - r.wall / base) * 100)}%`).join("\n"));
rmSync(tmp, { recursive: true, force: true });
