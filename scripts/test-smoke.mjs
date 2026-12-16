#!/usr/bin/env node
// 冒煙測試：不用登入、不花額度（用內建的假 AI），確認主要流程都還會動
//   node scripts/test-smoke.mjs
// 檢查：需求案號不會重排、Claude 和 Codex 各自分出子代理、驗收通過、PDF 結案報告產生得出來
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mergeTasks, parseTasks } from "../lib/pm.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failed = 0;
const ok = (cond, name) => {
  console.log(`${cond ? "✔" : "✖"} ${name}`);
  if (!cond) failed++;
};

// 1. 需求案號：已經有的號碼不改，新的接在後面
const first = parseTasks("- [ ] A01 登入\n- [ ] A02 首頁\n- [ ] B01 文件");
const merged = mergeTasks(first, parseTasks("- [x] A01 登入\n- [ ] A02 首頁（改成藍色）\n- [ ] 新增匯出"));
ok(merged.map((t) => t.id).join(",") === "A01,A02,B01,A03", `案號不重排、新需求接 A03（${merged.map((t) => t.id).join(",")}）`);
ok(merged[0].done === true, "打勾有記住");

// 2. 整個流程（假 AI）：一次 Claude 分 2 個、Codex 分 1 個子代理；一次 Gemini 當規劃、也分子代理
async function fullRun(label, extra, wantAgents) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "socollab-smoke-"));
  const ws = path.join(tmp, "ws");
  const code = await new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "--mock", "--no-dashboard", "--auto-close", ...extra, "-w", ws, "做一個顯示今天日期的 hello 網頁"], {
      cwd: tmp,
      env: { ...process.env, COLLAB_MOCK_DELAY: "30", COLLAB_WORKER_DIR: path.join(tmp, "workers"), NO_COLOR: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    child.stdout.on("data", (b) => (out += b));
    child.stderr.on("data", (b) => (out += b));
    const timer = setTimeout(() => child.kill(), 120000);
    child.on("exit", (c) => {
      clearTimeout(timer);
      if (c !== 0) console.log(out.slice(-3000));
      resolve(c);
    });
  });
  ok(code === 0, `${label}：跑完而且驗收通過（結束碼 ${code}）`);
  const journal = existsSync(path.join(ws, ".collab", "journal.jsonl")) ? readFileSync(path.join(ws, ".collab", "journal.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  const ws0 = journal.find((e) => e.type === "workers_start");
  ok(ws0 && wantAgents.every((a) => ws0.agents?.includes(a)), `${label}：子代理有 ${wantAgents.join("、")}（${ws0?.agents?.join("、") ?? "沒有"}）`);
  const reports = existsSync(path.join(ws, ".collab", "reports")) ? readdirSync(path.join(ws, ".collab", "reports")) : [];
  const pdf = reports.find((f) => f.endsWith(".pdf"));
  ok(!!pdf && readFileSync(path.join(ws, ".collab", "reports", pdf)).subarray(0, 5).toString() === "%PDF-", `${label}：PDF 結案報告產生了`);
  ok(reports.some((f) => f.endsWith(".html")), `${label}：HTML 重播版報告產生了`);
  rmSync(tmp, { recursive: true, force: true });
  return journal;
}
await fullRun("Claude＋Codex", ["--claude-workers", "2", "--codex-workers", "1"], ["Claude", "Codex"]);
const gj = await fullRun("Gemini 規劃＋Codex 實作", ["--lead", "gemini", "--coder", "codex", "--gemini-workers", "2", "--codex-workers", "1"], ["Gemini", "Codex"]);
ok(gj.some((e) => e.type === "turn_start" && e.agent === "Gemini" && e.role === "plan") || gj.some((e) => e.agent === "Gemini" && e.role === "plan"), "Gemini 有接規劃那一棒");

// 英文：對照表翻得出常見句子，英文模式也能跑完並產生 PDF
const { makeTr } = await import("../lib/i18n.mjs");
const tr = makeTr("en");
ok(tr("緊急停止") === "Emergency stop", `英文：「緊急停止」→ ${tr("緊急停止")}`);
ok(tr("第 3 頁／共 9 頁") === "Page 3 of 9", `英文：頁碼 → ${tr("第 3 頁／共 9 頁")}`);
ok(tr("- [ ] A01 建立頁面") .startsWith("- [ ] A01"), "英文：任務清單的 - [ ] 和案號保持原樣");
ok(makeTr("zh")("緊急停止") === "緊急停止", "中文模式不翻");
await fullRun("英文介面", ["--lang", "en", "--codex-workers", "2"], ["Codex"]);

console.log(failed ? `\n${failed} 項沒過` : "\n全部通過");
process.exit(failed ? 1 : 0);
