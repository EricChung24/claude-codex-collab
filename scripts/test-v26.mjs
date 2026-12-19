#!/usr/bin/env node
// v0.26：子代理流水線（不要互相等）
//   node scripts/test-v26.mjs
// 不連網路、不叫真的 AI（用 --mock）。

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tmp = mkdtempSync(path.join(os.tmpdir(), "collab-v26-"));
let bad = 0;
const ok = (c, msg) => { console.log((c ? "✔ " : "✖ ") + msg); if (!c) bad++; };
const CLEAN = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/KEY|TOKEN|SECRET|PASSWORD/i.test(k)));

function run(flags, env = {}) {
  return new Promise((resolve) => {
    const ws = path.join(tmp, "w" + Math.random().toString(36).slice(2));
    let out = "";
    const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "--mock", "--no-dashboard", "--auto-close", "-r", "1", "--lang", "zh", ...flags, "-w", ws, "hello page"], {
      env: { ...CLEAN, COLLAB_MOCK_DELAY: "120", NO_COLOR: "1", COLLAB_ACCOUNTS_DIR: path.join(tmp, "home", "accounts"), ...env }, stdio: ["ignore", "pipe", "pipe"],
    });
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    const timer = setTimeout(() => child.kill(), 240000);
    child.on("close", (code) => {
      clearTimeout(timer);
      const f = path.join(ws, ".collab", "journal.jsonl");
      const ev = existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
      resolve({ code, out, ws, stats: ev.find((e) => e.type === "workers_end")?.stats, ev });
    });
  });
}

try {
  // ── 1. 規劃說明 ──
  const w = await import("../lib/workers.mjs");
  const off = w.SUBTASK_ASK(3);
  const on = w.SUBTASK_ASK(3, "", { pipeline: true });
  ok(off === w.SUBTASK_ASK(3, "", {}) && /deps 寫做功能的那一份/.test(off), "沒開流水線：規劃說明和以前一樣");
  ok(/完全沒辦法開始/.test(on) && /同時寫測試/.test(on) && !/deps 寫做功能的那一份/.test(on), "流水線：只有真的需要別份的檔案才標依賴，要的只是介面就寫進 detail、同時做");

  // ── 2. 非同步複製：一樣只帶附件，不帶其他 .collab 檔案 ──
  const src = path.join(tmp, "src");
  mkdirSync(path.join(src, ".collab", "attachments"), { recursive: true });
  mkdirSync(path.join(src, "a", "b"), { recursive: true });
  writeFileSync(path.join(src, ".collab", "LOG.md"), "log");
  writeFileSync(path.join(src, ".collab", "attachments", "x.png"), "img");
  writeFileSync(path.join(src, "a", "b", "c.txt"), "c");
  mkdirSync(path.join(src, ".git"), { recursive: true });
  writeFileSync(path.join(src, ".git", "HEAD"), "x");
  await w.copyWorkspaceAsync(src, path.join(tmp, "dst"));
  const d = (...p) => existsSync(path.join(tmp, "dst", ...p));
  ok(d("a", "b", "c.txt") && d(".collab", "attachments", "x.png") && !d(".collab", "LOG.md") && !d(".git", "HEAD"), "非同步複製：一般檔案和附件有，交接簿和 .git 沒有");

  // ── 3. 一批一批 vs 流水線（2 號特別慢，3 號等 1 號） ──
  const slow = { COLLAB_MOCK_WORKER_DELAY: "2:900", COLLAB_MOCK_KEEP_DEPS: "1" };
  const pool = ["--claude-workers", "1", "--codex-workers", "2"];
  const waves = await run(pool, slow);
  const pipe = await run([...pool, "--pipeline"], slow);
  const finished = (r) => r.ev.some((e) => e.type === "run_end");
  ok(finished(waves) && finished(pipe), `兩種都跑完（結束碼 ${waves.code}、${pipe.code}）`);
  ok(/第 2 批開始/.test(waves.out) && !/馬上開工/.test(waves.out), "沒開流水線：照原本一批一批");
  ok(/#3 等的 #1 做完了，馬上開工/.test(pipe.out), "流水線：#3 等的 #1 一做完就開工");
  const i3 = pipe.out.indexOf("#3 等的 #1"), d2 = pipe.out.search(/［子2］（示範）2 號完成/);
  ok(i3 > 0 && d2 > 0 && i3 < d2, "流水線：#3 不用等慢的 #2 做完");
  ok(pipe.stats?.mode === "pipeline" && waves.stats?.mode === "waves", "收據簿記著這一棒用哪種排程");
  ok(pipe.stats && waves.stats && pipe.stats.waitPct < waves.stats.waitPct && pipe.stats.wall < waves.stats.wall, `等待變少、整棒變快（一批一批 ${waves.stats?.wall} 秒、等 ${waves.stats?.waitPct}%；流水線 ${pipe.stats?.wall} 秒、等 ${pipe.stats?.waitPct}%）`);
  ok(/子代理：這一棒實際花 [\d.]+ 秒，3 份加起來做了 [\d.]+ 秒（同時做 [\d.]+ 倍），等待佔 \d+%（流水線）/.test(pipe.out), "終端機印出這一棒子代理划不划算");
  ok(existsSync(path.join(pipe.ws, "part-2.md")) && existsSync(path.join(pipe.ws, "part-3.md")) && existsSync(path.join(pipe.ws, "index.html")), "流水線：每份做完都合併回正本");

  // ── 4. 規劃少標依賴（假規劃者照新的說明做） ──
  const fewer = await run([...pool, "--pipeline"], { COLLAB_MOCK_WORKER_DELAY: "2:900" });
  ok(finished(fewer) && fewer.stats && fewer.stats.waitPct <= pipe.stats.waitPct && !/等 #1/.test(fewer.out.split("\n").find((l) => /分成 3 份/.test(l)) || ""), `規劃照說明不標依賴：大家同時做（等 ${fewer.stats?.waitPct}%）`);

  // ── 5. 同一個 AI 同時最多幾份 ──
  const cap = await run(["--codex-workers", "3", "--pipeline", "--max-per-ai", "1"], { COLLAB_MOCK_KEEP_DEPS: "1" });
  ok(finished(cap) && cap.stats && cap.stats.parallel <= 1.2, `同一個 AI 最多 1 份：其他的排隊，一次一份（同時 ${cap.stats?.parallel} 倍）`);

  // ── 6. 啟動頁 ──
  const L = readFileSync(path.join(ROOT, "lib", "launcher.mjs"), "utf8");
  ok(/id="pipemode"/.test(L) && /<option value="off">一批一批（預設）<\/option>/.test(L) && /body\.pipeline === true\) args\.push\("--pipeline"\)/.test(L), "啟動頁有「子代理排程」，預設一批一批，選流水線才加 --pipeline");
  const home = await import("../lib/home.mjs");
  ok(home.FORM_KEYS?.pipeline?.test?.("true") ?? /pipeline: \/\^\(true\|false\)\$\//.test(readFileSync(path.join(ROOT, "lib", "home.mjs"), "utf8")), "這個選擇會記住");
  const D = readFileSync(path.join(ROOT, "lib", "dashboard.mjs"), "utf8");
  ok(/function waitNote/.test(D) && /排隊：同一個 AI 同時最多/.test(D) && /等第 " \+ \(why\.wave - 1\) \+ " 批全部做完/.test(D), "儀表板每份寫出等了多久、為什麼等");
} catch (e) {
  ok(false, "測試出錯：" + (e?.stack ?? e));
} finally {
  try { rmSync(tmp, { recursive: true, force: true }); } catch {}
}
console.log(bad ? `\n✖ ${bad} 項沒過` : "\n✔ 全部通過");
process.exit(bad ? 1 : 0);
