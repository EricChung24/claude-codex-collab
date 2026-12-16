#!/usr/bin/env node
// ── Claude × Codex 協作 ─────────────────────────────────────
// 比喻：兩位同事共用一張辦公桌（工作資料夾）和一本交接簿（.collab/LOG.md）。
//   一位當「主管」：先寫計畫，之後負責驗收（預設 Claude）
//   一位當「工程師」：照計畫動手做，被退件就修（預設 Codex）
// 上工前兩人都要先讀公司規定（.collab/RULES.md）並簽名確認。
// 每一棒開工、收工都蓋章留收據（.collab/journal.jsonl），中斷了可以 --resume 接著做。
// 旁邊有一塊看板（本機儀表板），即時顯示誰在做什麼，還有一顆緊急停止鈕。
// 看板上也能「插話」（給下一棒補充指示）和「暫停」（這棒做完先停一下）。

import { createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { ROLE_LABEL, runClaude, runCodex, runMock } from "./lib/agents.mjs";
import { binFor } from "./lib/launch.mjs";
import { buildSnapshot, startDashboard, staticSnapshotHtml } from "./lib/dashboard.mjs";
import { fileDiff } from "./lib/diff.mjs";
import { Journal, describeChanges, diffSnapshots, snapshot } from "./lib/journal.mjs";
import { DEFAULT_PROTECT, findProtected, parseProtect } from "./lib/protect.mjs";

const HELP = `
用法：
  node collab.mjs ui                          最簡單：打開啟動頁，在瀏覽器裡選範本、填目標、按開始
  node collab.mjs "你的目標" [選項]
  node collab.mjs --resume -w <資料夾>        中斷後接著做
  node collab.mjs doctor                      健檢：檢查 Node、兩個 CLI、登入狀態、連接埠
  node collab.mjs account                     看有哪些帳號、各自登入了誰（換帳號請看下面）

選項：
  --workspace, -w <資料夾>   兩位 AI 一起工作的資料夾（預設 .\\workspace，不存在會自動建立）
  --rounds, -r <數字>        最多「實作→審查」幾輪（預設 3）
  --swap                     角色互換：Codex 規劃/審查，Claude 實作
  --allow-shell              允許 Claude 實作時執行指令（預設不允許，只能改檔案）
  --claude-model <名稱>      指定 Claude 模型（例如 opus、sonnet）
  --codex-model <名稱>       指定 Codex 模型
  --timeout <分鐘>           每一棒最多等幾分鐘（預設 20）
  --claude-account <名字>    這次用哪個 Claude 帳號（預設：account use 選的那個）
  --codex-account <名字>     這次用哪個 Codex 帳號
  --resume                   讀收據，看上次停在哪，從最後完成的那一棒之後接著做
  --port <數字>              儀表板的連接埠（預設 7788）
  --no-dashboard             不開儀表板
  --no-open                  不自動打開瀏覽器
  --lan                      讓同一個 Wi-Fi 的手機也能看儀表板（有風險，請看 README）
  --mock                     模擬模式：不呼叫真的 AI，免安裝免登入，看流程用
  --help, -h                 顯示說明

緊急停止：儀表板上的紅色按鈕、在終端機按 Ctrl+C，
         或在工作資料夾的 .collab 裡建立一個叫 STOP 的檔案。
插話：    在儀表板寫給下一棒，或把文字存成 .collab\NOTE.txt。
暫停：    儀表板的暫停鈕，或在 .collab 裡建立 PAUSE 檔（刪掉就繼續）。

受保護的檔案：AI 動到 .env、金鑰、secrets/ 等（清單在 .collab\PROTECT.txt），
         或一次刪超過 5 個檔案，會先停下來等你決定繼續、還原或停止。

換帳號（每個帳號是一個獨立的登入，登入交給 claude / codex 自己，這個程式不碰密碼）：
  node collab.mjs account add claude 工作       新增一個叫「工作」的 Claude 帳號
  node collab.mjs account login claude 工作     登入它（會開瀏覽器）
  node collab.mjs account use claude 工作       之後都用它（改回平常的登入：use claude default）
  node collab.mjs account logout codex 個人     登出
  node collab.mjs account remove codex 個人     刪掉這個帳號和它的登入
  帳號種類寫 claude 或 codex；default 代表你平常直接打 claude / codex 時的那個登入。

範例：
  node collab.mjs ui
  node collab.mjs doctor
  node collab.mjs --mock "做一個顯示今天日期的 hello 網頁"
  node collab.mjs -w .\\my-todo "用 HTML+JS 做一個待辦清單，資料存在 localStorage"
  node collab.mjs --resume -w .\\my-todo
`;

// ─────────────────────────────────────────────────────────
// 讀參數
// ─────────────────────────────────────────────────────────
let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      workspace: { type: "string", short: "w", default: "workspace" },
      rounds: { type: "string", short: "r" },
      swap: { type: "boolean", default: false },
      "allow-shell": { type: "boolean", default: false },
      "claude-model": { type: "string" },
      "codex-model": { type: "string" },
      "claude-account": { type: "string" },
      "codex-account": { type: "string" },
      timeout: { type: "string", default: "20" },
      resume: { type: "boolean", default: false },
      port: { type: "string", default: "7788" },
      "no-dashboard": { type: "boolean", default: false },
      "no-open": { type: "boolean", default: false },
      lan: { type: "boolean", default: false },
      mock: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
} catch (err) {
  console.error(`參數有誤：${err.message}\n${HELP}`);
  process.exit(2);
}
const { values: v, positionals } = parsed;

// 換帳號：決定這次用哪個帳號（--claude-account / --codex-account 優先，否則用 account use 選的）
const { Accounts, DEFAULT: DEFAULT_ACCOUNT, checkName } = await import("./lib/accounts.mjs");
const accounts = new Accounts();
function pickAccounts() {
  const active = accounts.active();
  const out = {};
  for (const a of ["claude", "codex"]) {
    const raw = v[`${a}-account`];
    let name = active[a];
    if (raw !== undefined) {
      const chk = checkName(raw);
      if (!chk.ok) {
        console.error(`--${a}-account：${chk.error}`);
        process.exit(2);
      }
      if (!accounts.exists(a, chk.name)) {
        console.error(`沒有叫「${chk.name}」的 ${a} 帳號。先執行 node collab.mjs account add ${a} ${chk.name}，再 account login ${a} ${chk.name}`);
        process.exit(2);
      }
      name = chk.name;
    }
    out[a] = { name, env: accounts.envPatch(a, name) };
  }
  return out;
}

// 帳號管理：node collab.mjs account ...
if (positionals[0] === "account") {
  const { runAccountCli } = await import("./lib/account-cli.mjs");
  const colorOn = process.stdout.isTTY && !process.env.NO_COLOR;
  process.exit(await runAccountCli(positionals.slice(1), {
    accounts,
    bins: { claude: binFor("claude"), codex: binFor("codex") },
    color: (code, text) => (colorOn ? `${code}${text}\x1b[0m` : text),
  }));
}

// 健檢：node collab.mjs doctor
if (positionals[0] === "doctor" && positionals.length === 1) {
  const { runDoctor } = await import("./lib/doctor.mjs");
  const colorOn = process.stdout.isTTY && !process.env.NO_COLOR;
  process.exit(await runDoctor({
    claudeBin: binFor("claude"),
    codexBin: binFor("codex"),
    port: Number.parseInt(v.port, 10) || 7788,
    workspace: v.workspace,
    accounts: pickAccounts(),
    color: (code, text) => (colorOn ? `${code}${text}\x1b[0m` : text),
  }));
}

// 啟動頁：node collab.mjs ui
if (positionals[0] === "ui" && positionals.length === 1) {
  const { runLauncher } = await import("./lib/launcher.mjs");
  const { fileURLToPath } = await import("node:url");
  const colorOn = process.stdout.isTTY && !process.env.NO_COLOR;
  process.exit(await runLauncher({
    collabPath: fileURLToPath(import.meta.url),
    port: Number.parseInt(process.env.COLLAB_UI_PORT ?? "7787", 10) || 7787,
    noOpen: v["no-open"],
    color: (code, text) => (colorOn ? `${code}${text}\x1b[0m` : text),
  }));
}

let goal = positionals.join(" ").trim();
if (v.help || (!goal && !v.resume)) {
  console.log(HELP);
  if (!v.help) console.log("（不想記指令？輸入 node collab.mjs ui 會打開啟動頁）");
  process.exit(v.help ? 0 : 2);
}

const timeoutMin = Math.max(1, Number(v.timeout) || 20);
const workspace = path.resolve(v.workspace);

// 安全檢查：不要讓兩位 AI 在你的整個家目錄或磁碟根目錄裡工作
if (workspace === path.resolve(os.homedir()) || workspace === path.parse(workspace).root) {
  console.error(`為了安全，不能把 ${workspace} 當工作資料夾。請用一個專用的子資料夾，例如 -w .\\workspace`);
  process.exit(2);
}

const runAccounts = pickAccounts();
const opts = {
  claudeBin: binFor("claude"),
  codexBin: binFor("codex"),
  claudeEnv: runAccounts.claude.env,
  codexEnv: runAccounts.codex.env,
  claudeModel: v["claude-model"],
  codexModel: v["codex-model"],
  allowShell: v["allow-shell"],
  timeoutMs: timeoutMin * 60_000,
};

// ─────────────────────────────────────────────────────────
// 終端機輸出
// ─────────────────────────────────────────────────────────
const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code, s) => (useColor ? `${code}${s}\x1b[0m` : s);
const DIM = "\x1b[2m";
const BOLD = "\x1b[1m";
const banner = (text) => console.log("\n" + c(BOLD, `━━ ${text} ${"━".repeat(Math.max(4, 50 - text.length))}`));

// 這次用的帳號（儀表板和收據會記下名字；default = 平常的登入）
const accountNames = { Claude: runAccounts.claude.name, Codex: runAccounts.codex.name };
if (!v.mock && (accountNames.Claude !== DEFAULT_ACCOUNT || accountNames.Codex !== DEFAULT_ACCOUNT)) {
  const show = (n) => (n === DEFAULT_ACCOUNT ? "平常的登入" : n);
  console.log(c(DIM, `帳號：Claude 用「${show(accountNames.Claude)}」、Codex 用「${show(accountNames.Codex)}」`));
}

const AGENTS = {
  Claude: { name: "Claude", color: "\x1b[38;5;208m", run: runClaude, logName: "claude.log" },
  Codex: { name: "Codex", color: "\x1b[36m", run: runCodex, logName: "codex.log" },
};

// ─────────────────────────────────────────────────────────
// 資料夾、收據、規則
// ─────────────────────────────────────────────────────────
mkdirSync(workspace, { recursive: true });
const collabDir = path.join(workspace, ".collab");
mkdirSync(collabDir, { recursive: true });
const logMd = path.join(collabDir, "LOG.md");
const rulesFile = path.join(collabDir, "RULES.md");
const stopFile = path.join(collabDir, "STOP");
const noteFile = path.join(collabDir, "NOTE.txt");
const pauseFile = path.join(collabDir, "PAUSE");
const journal = new Journal(collabDir);

const DEFAULT_RULES = `# 協作規則（兩位 AI 上工前都要讀）

你可以照自己的需要修改這個檔案。改了以後，兩位 AI 下次上場前會重新讀一次。

1. 只在工作資料夾裡工作，不讀也不改工作資料夾外面的檔案。
2. 不要修改或刪除 .collab/ 裡的任何檔案（交接簿、收據、這份規則）。
3. 刪除檔案、大量覆蓋檔案前，先在回覆裡說明原因；能用修改就不要整個重寫。
4. 不要安裝全域套件、不要改系統設定、不要碰其他程式的設定檔。
5. 不要上傳、推送（git push）、寄信或呼叫任何外部服務，除非目標明確要求。
6. 不要把密碼、API key、個人資料寫進檔案或回覆。
7. 不確定的事寫在回覆裡交給對方或使用者決定，不要自己猜著做危險的事。
8. 只做目標要求的事，不要順手做目標以外的大改動。
`;
if (!existsSync(rulesFile)) writeFileSync(rulesFile, DEFAULT_RULES, "utf8");
const rulesText = readFileSync(rulesFile, "utf8");
const rulesHash = createHash("sha1").update(rulesText).digest("hex").slice(0, 12);

// 受保護的檔案：開跑時讀一次（AI 跑到一半改這個檔不會生效）
const protectFile = path.join(collabDir, "PROTECT.txt");
const approveFile = path.join(collabDir, "APPROVE");
const revertFile = path.join(collabDir, "REVERT");
if (!existsSync(protectFile)) writeFileSync(protectFile, DEFAULT_PROTECT, "utf8");
const protectRules = parseProtect(readFileSync(protectFile, "utf8"));
for (const f of [approveFile, revertFile]) if (existsSync(f)) rmSync(f, { force: true });

// 上次留下的 STOP 檔先清掉，不然一開始就會停
if (existsSync(stopFile)) {
  rmSync(stopFile, { force: true });
  console.log(c(DIM, "（清掉了上次留下的 STOP 檔）"));
}
if (existsSync(pauseFile)) console.log(c("\x1b[33m", "（.collab 裡有 PAUSE 檔：會先暫停，刪掉它就開始）"));

// ─────────────────────────────────────────────────────────
// 新任務，或從收據接著做
// ─────────────────────────────────────────────────────────
let runId;
let leadName;
let coderName;
let maxRounds;
let turnNo = 0;
const acks = {}; // agent → 已確認的規則版本
const doneWork = []; // 已完成的工作棒：{ role, round, agent, text, approved }
const dashTurns = []; // 給儀表板看的每一棒
const notes = []; // 使用者插話：{ id, text, to, at, deliveredTo }
const ops = []; // 操作紀錄：AI 每用一次工具、改一個檔案就一行 { n, agent, at, kind, text }
let pendingApproval = null; // 上次停在「等你批准」還沒決定的

if (v.resume) {
  const last = journal.lastRun();
  if (!last) {
    console.error(`在 ${collabDir} 找不到任何收據，沒有可以接著做的任務。`);
    process.exit(2);
  }
  const { start, events } = last;
  const end = events.findLast((e) => e.type === "run_end");
  if (end?.status === "approved") {
    console.log(c("\x1b[32m", `上次的任務已經驗收通過了（${end.at}），不需要接著做。`));
    process.exit(0);
  }
  runId = start.runId;
  if (goal && goal !== start.goal) console.log(c(DIM, "（--resume 會沿用上次的目標，這次輸入的目標先不用）"));
  goal = start.goal;
  leadName = start.lead;
  coderName = start.coder;
  const lastRounds = events.findLast((e) => e.type === "run_resume")?.maxRounds ?? start.maxRounds;
  maxRounds = v.rounds ? Math.max(1, Number.parseInt(v.rounds, 10) || 3) : lastRounds;

  // 重建：哪些棒做完了、誰讀過規則、哪一棒沒做完
  const starts = new Map();
  let interrupted = null;
  for (const e of events) {
    if (e.type === "turn_start") starts.set(e.n, e);
    if (e.type === "turn_end") {
      const s = starts.get(e.n);
      starts.delete(e.n);
      const text = journal.readTurnText(e.textFile ?? "");
      turnNo = Math.max(turnNo, e.n);
      dashTurns.push({
        n: e.n, agent: e.agent, role: e.role, round: e.round,
        status: e.ok ? "skipped" : e.stopped ? "stopped" : "failed",
        secs: e.secs, exitCode: e.exitCode, changes: e.changes, text, error: e.error, approved: e.approved,
        diffFile: e.diffFile, diffStats: e.diffStats, protectedHits: e.protectedHits, promptFile: e.promptFile,
      });
      if (e.ok && e.role === "ack" && e.rulesHash === rulesHash) acks[e.agent] = rulesHash;
      if (e.ok && e.role !== "ack") doneWork.push({ role: e.role, round: e.round, agent: e.agent, text, approved: e.approved });
      if (!e.ok) interrupted = { ...s, ...e, reason: e.stopped ? "被緊急停止" : `失敗：${String(e.error ?? "").split("\n")[0]}` };
    }
  }
  // 操作紀錄、還沒決定的批准
  for (const e of events) {
    if (e.type === "op") ops.push({ n: e.n, agent: e.agent, at: e.at, kind: e.kind, text: e.text });
    if (e.type === "approval_needed") pendingApproval = e;
    if (e.type === "approval_result") pendingApproval = null;
  }
  if (ops.length > 2000) ops.splice(0, ops.length - 2000);
  // 插話：送出過、但還沒交給任何一棒的，這次接著送
  for (const e of events) {
    if (e.type === "note") notes.push({ id: e.id, text: e.text, to: e.to, at: e.at, deliveredTo: null, auto: e.source === "受保護檔案" || undefined });
    if (e.type === "note_delivered") {
      const nt = notes.find((x) => x.id === e.id);
      if (nt) nt.deliveredTo = e.n;
    }
  }
  for (const t of dashTurns) t.notes = notes.filter((x) => x.deliveredTo === t.n).map((x) => x.text);
  // 有開工、沒收工的棒：程式當掉或視窗被關
  for (const s of starts.values()) {
    turnNo = Math.max(turnNo, s.n);
    interrupted = { ...s, reason: "沒有收工紀錄（程式可能被關掉或當機）" };
  }

  banner("接著上次的任務");
  console.log(`目標：${goal}`);
  console.log(`已完成：${doneWork.length ? doneWork.map((d) => `${d.agent}${ROLE_LABEL[d.role]}${d.round ? `(第${d.round}輪)` : ""}`).join(" → ") : "還沒有完成任何一棒"}`);
  if (interrupted) {
    console.log(c("\x1b[33m", `停在：第 ${interrupted.n} 棒 ${interrupted.agent}（${ROLE_LABEL[interrupted.role]}），${interrupted.reason}`));
    const before = interrupted.snapshotFile ? journal.readSnapshot(interrupted.snapshotFile) : null;
    if (before) {
      console.log(`這一棒開始後，工作資料夾到現在的變化：${describeChanges(diffSnapshots(before, snapshot(workspace)))}`);
      console.log(c(DIM, "（做到一半的改動會留著，接手的人會先看現況再繼續；想還原請用 git 或自己的備份）"));
    }
  }
  if (end) console.log(c(DIM, `上次結束原因：${end.status}`));
  journal.write({ type: "run_resume", runId, maxRounds, accounts: accountNames });
  appendFileSync(logMd, `\n**（${new Date().toLocaleString("zh-TW", { hour12: false })} 接著上次繼續）**\n`, "utf8");
} else {
  runId = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14) + "-" + randomBytes(2).toString("hex");
  leadName = v.swap ? "Codex" : "Claude";
  coderName = v.swap ? "Claude" : "Codex";
  maxRounds = Math.max(1, Number.parseInt(v.rounds ?? "3", 10) || 3);
  journal.write({ type: "run_start", runId, goal, lead: leadName, coder: coderName, maxRounds, mock: v.mock, rulesHash, accounts: accountNames });
  const stamp = new Date().toLocaleString("zh-TW", { hour12: false });
  if (!existsSync(logMd)) writeFileSync(logMd, `# 協作交接簿\n`, "utf8");
  appendFileSync(logMd, `\n---\n\n# 新任務（${stamp}）\n\n**目標：** ${goal}\n\n規劃/審查：${leadName}　實作：${coderName}\n`, "utf8");
}
const lead = AGENTS[leadName];
const coder = AGENTS[coderName];

// ─────────────────────────────────────────────────────────
// 儀表板看的狀態
// ─────────────────────────────────────────────────────────
let status = "running";
let pauseWanted = false; // 儀表板按了暫停
let summary = null; // 結束時的總結
let approval = null; // 正在等你批准的內容
let approvalDecision = null; // 儀表板按下的決定
const LIVE = new Set(["running", "paused", "needs_approval"]);
const isPaused = () => pauseWanted || existsSync(pauseFile);
const publicState = () => ({
  runId, goal, status, lead: leadName, coder: coderName, maxRounds, mock: v.mock, accounts: accountNames,
  round: [...dashTurns].reverse().find((t) => t.round)?.round ?? 0,
  acks: { Claude: Boolean(acks.Claude), Codex: Boolean(acks.Codex) },
  pauseRequested: status === "running" && isPaused(),
  notes: notes.map(({ id, text, to, deliveredTo }) => ({ id, text, to, deliveredTo })),
  turns: dashTurns,
  summary,
  history,
  approval,
  ops: ops.slice(-500),
});

// ─────────────────────────────────────────────────────────
// 插話：使用者給下一棒的補充指示
// ─────────────────────────────────────────────────────────
const NOTE_MAX = 4000;
function addNote(text, to = "next", source = "儀表板") {
  text = String(text ?? "").replace(/\r\n/g, "\n").trim();
  if (!text) return { ok: false, error: "內容是空的" };
  if (text.length > NOTE_MAX) return { ok: false, error: `太長了（最多 ${NOTE_MAX} 字）` };
  if (!["next", "Claude", "Codex"].includes(to)) to = "next";
  if (!LIVE.has(status)) return { ok: false, error: "任務已經結束了" };
  const id = randomBytes(4).toString("hex");
  const rec = journal.write({ type: "note", runId, id, text, to, source });
  notes.push({ id, text, to, at: rec.at, deliveredTo: null });
  console.log(c("\x1b[35m", `✎ 收到插話（${source}，給${to === "next" ? "下一棒" : to}）：${text.split("\n")[0].slice(0, 80)}`));
  return { ok: true, id };
}
/** 把還沒送出、對象符合的插話拿出來，標記成這一棒收到 */
function takeNotes(agentName, n) {
  const mine = notes.filter((x) => x.deliveredTo == null && (x.to === "next" || x.to === agentName));
  for (const x of mine) {
    x.deliveredTo = n;
    journal.write({ type: "note_delivered", runId, id: x.id, n });
  }
  return mine;
}

// ─────────────────────────────────────────────────────────
// 暫停：這一棒做完，下一棒開始前停下來等
// ─────────────────────────────────────────────────────────
function setPause(on) {
  if (!LIVE.has(status)) return { ok: false, error: "任務已經結束了" };
  pauseWanted = Boolean(on);
  if (!on && existsSync(pauseFile)) rmSync(pauseFile, { force: true });
  journal.write({ type: on ? "pause_requested" : "resume_requested", runId });
  console.log(c("\x1b[35m", on ? "⏸ 收到暫停：這一棒做完就先停下來" : "▶ 收到繼續"));
  return { ok: true, paused: isPaused() };
}
async function waitIfPaused() {
  if (!isPaused() || stopper.signal.aborted) return;
  status = "paused";
  journal.write({ type: "paused", runId });
  console.log(c("\x1b[35m" + BOLD, "\n⏸ 已暫停。可以趁現在看看資料夾、在儀表板插話；按「繼續」或刪掉 .collab\\PAUSE 就接著做。"));
  while (isPaused() && !stopper.signal.aborted) await new Promise((r) => setTimeout(r, 400));
  if (stopper.signal.aborted) return; // 暫停中按了緊急停止
  status = "running";
  journal.write({ type: "resumed", runId });
  console.log(c("\x1b[35m", "▶ 繼續"));
}

// ─────────────────────────────────────────────────────────
// 歷史：同一個資料夾以前跑過的任務（從收據整理）
// ─────────────────────────────────────────────────────────
function buildHistory() {
  const runs = new Map();
  for (const e of journal.readAll()) {
    if (e.type === "run_start") runs.set(e.runId, { runId: e.runId, goal: e.goal, startedAt: e.at, lead: e.lead, coder: e.coder, status: "unfinished", rounds: 0, turns: 0, secs: 0, endedAt: null });
    const r = runs.get(e.runId);
    if (!r) continue;
    if (e.type === "turn_end") {
      r.turns++;
      r.secs += e.secs || 0;
      r.rounds = Math.max(r.rounds, e.round || 0);
    }
    if (e.type === "run_end") Object.assign(r, { status: e.status, endedAt: e.at });
    if (e.type === "run_resume") r.status = "unfinished";
  }
  return [...runs.values()].reverse().slice(0, 30);
}
let history = buildHistory();

// ─────────────────────────────────────────────────────────
// 緊急停止：按鈕、Ctrl+C、STOP 檔都走這裡
// ─────────────────────────────────────────────────────────
const stopper = new AbortController();
let stopReason = "";
function requestStop(reason) {
  if (stopper.signal.aborted || !LIVE.has(status)) return;
  stopReason = reason;
  journal.write({ type: "stop_requested", runId, reason });
  console.log("\n" + c("\x1b[31m" + BOLD, `■ 緊急停止（${reason}）：正在關掉兩位 AI…`));
  stopper.abort();
}
let sigints = 0;
process.on("SIGINT", () => {
  sigints++;
  if (sigints > 1) process.exit(130);
  requestStop("Ctrl+C");
});
function pollControlFiles() {
  if (existsSync(stopFile)) {
    rmSync(stopFile, { force: true });
    requestStop("STOP 檔");
  }
  if (existsSync(noteFile)) {
    try {
      const text = readFileSync(noteFile, "utf8");
      rmSync(noteFile, { force: true });
      const r = addNote(text, "next", "NOTE.txt");
      if (!r.ok) console.log(c("\x1b[33m", `NOTE.txt 沒有收：${r.error}`));
    } catch {
      /* 檔案還在寫，下次再讀 */
    }
  }
}
const stopWatcher = setInterval(pollControlFiles, 700);

// ─────────────────────────────────────────────────────────
// 開儀表板
// ─────────────────────────────────────────────────────────
let dash = null;
if (!v["no-dashboard"]) {
  const port = Number.parseInt(v.port, 10) || 7788;
  const handlers = { getState: publicState, onStop: requestStop, onPause: setPause, onNote: (text, to) => addNote(text, to), getDiff, getPrompt, getReport: reportHtml, onApproval: decideApproval };
  dash = await startDashboard({ port, lan: v.lan, ...handlers });
  if (dash.error) dash = await startDashboard({ port: 0, lan: v.lan, ...handlers });
  if (dash.error) {
    console.log(c("\x1b[33m", `儀表板開不起來（${dash.error.message}），改用終端機看就好。`));
    dash = null;
  }
}

console.log(c(BOLD, `\nClaude × Codex 協作${v.mock ? "（模擬模式）" : ""}`));
console.log(`目標：${goal}`);
console.log(`工作資料夾：${workspace}`);
console.log(`規劃/審查：${lead.name}　實作：${coder.name}　最多 ${maxRounds} 輪`);
console.log(c(DIM, `交接簿：${logMd}`));
console.log(c(DIM, `規則：${rulesFile}`));
if (dash) {
  console.log(c(BOLD, `儀表板：${dash.urls[0]}`));
  if (v.lan) {
    for (const u of dash.urls.slice(1)) console.log(c(BOLD, `手機（同一個 Wi-Fi）：${u}`));
    console.log(c("\x1b[33m", "注意：--lan 讓同一個網路上的裝置都連得到這個儀表板。網址裡的通行碼就是鑰匙，拿到網址的人能看內容、按緊急停止或暫停、插話給 AI，也能批准或還原受保護的檔案。只在家裡或信任的網路用，用完就關。"));
  }
  if (!v["no-open"] && process.stdout.isTTY) openBrowser(dash.urls[0]);
} else {
  console.log(c(DIM, process.platform === "win32"
    ? `另開 PowerShell 可以看原始紀錄：Get-Content "${path.join(collabDir, coder.logName)}" -Wait -Encoding UTF8`
    : `另開終端機可以看原始紀錄：tail -f '${path.join(collabDir, coder.logName).replace(/'/g, "'\\''")}'`));
}
console.log(c(DIM, "緊急停止：儀表板紅色按鈕、Ctrl+C，或在 .collab 裡建立 STOP 檔"));
console.log(c(DIM, "插話：儀表板的留言框，或存成 .collab\\NOTE.txt　暫停：儀表板按鈕，或建立 .collab\\PAUSE"));
console.log(c(DIM, `受保護的檔案（動到會先停下來問你）：${protectRules.map((r) => r.raw).join("、") || "（沒有設定）"}　規則檔：.collab\\PROTECT.txt`));

function openBrowser(url) {
  try {
    const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", '""', url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
    const child = spawn(cmd, args, { stdio: "ignore", detached: true, windowsHide: true });
    child.on("error", () => {});
    child.unref();
  } catch {}
}

// ─────────────────────────────────────────────────────────
// 工單內容（prompt）
// ─────────────────────────────────────────────────────────
const clip = (s, n = 6000) => (s.length > n ? s.slice(0, n) + "\n…（後面省略，完整內容在 .collab/LOG.md）" : s);

const common = (me, other, roleText) => `你是 ${me.name}，正在和另一位 AI（${other.name}）合作。你這一輪的角色是「${roleText}」。
目標：${goal}
工作資料夾就是你目前所在的資料夾，只在這裡面工作。
交接簿：.collab/LOG.md（每一輪雙方說過的話都在裡面，有需要就讀）。
你已經確認過 .collab/RULES.md 的規則，這一輪一樣要遵守：
<<<規則
${clip(rulesText, 3000)}
規則>>>
請用繁體中文回覆。`;

function ackPrompt(me, other) {
  return `你是 ${me.name}，等一下會和另一位 AI（${other.name}）合作。
目標：${goal}
開始工作前，請先打開 .collab/RULES.md，完整讀過一次（這一輪只讀，不要改任何檔案）。
然後用三到五點，條列你會遵守的重點。
如果每一條你都能遵守，回覆的「最後一行」只寫 RULES-ACK。
如果有任何一條做不到，說明原因，不要寫 RULES-ACK。
請用繁體中文回覆。`;
}

function planPrompt() {
  const prior = doneWork.length ? "\n（這是接續之前中斷的任務，請先看交接簿和資料夾現況，在現有成果上規劃。）" : "";
  return `${common(lead, coder, "規劃者")}${prior}

這一輪請你：
1. 先看看資料夾裡現在有什麼。
2. 寫出實作計畫：步驟、要建立或修改的檔案、驗收標準（怎樣算做完）。
3. 這一輪不要自己改任何檔案。
最後用一段「給 ${coder.name} 的指示：」開頭的文字，清楚交代對方要做什麼。`;
}

function codePrompt(lastFromLead, round) {
  return `${common(coder, lead, "實作者")}

這是第 ${round} 次實作。${lead.name} 最新的${round === 1 ? "計畫" : "審查意見"}如下：
<<<
${clip(lastFromLead)}
>>>

請照上面的指示在工作資料夾裡動手完成（建立或修改檔案）。不要做目標以外的事。
如果資料夾裡已經有做到一半的東西，先看清楚再接著做，不要整個重來。
做完後簡短回報：改了哪些檔案、怎麼確認它能用、還有什麼沒做到。`;
}

function reviewPrompt(lastFromCoder, round) {
  return `${common(lead, coder, "審查者")}

${coder.name} 第 ${round} 次實作的回報如下：
<<<
${clip(lastFromCoder)}
>>>

請親自打開相關檔案檢查，對照目標和你先前定的驗收標準。這一輪不要自己改任何檔案。
- 如果全部都符合：簡短說明理由，並在回覆的「最後一行」只寫 APPROVED 這個字。
- 如果還有問題：列出具體要修正的項目給 ${coder.name}，不要寫 APPROVED。`;
}

const lastLineIs = (text, word) => {
  const lines = String(text ?? "").trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return new RegExp(`^[*_\`\\s]*${word}[*_\`.!。\\s]*$`, "i").test(lines.at(-1) ?? "");
};

// ─────────────────────────────────────────────────────────
// 跑一棒：開工收據 → 叫 AI → 收工收據（含改了哪些檔案）
// ─────────────────────────────────────────────────────────
async function runTurn(agent, role, prompt, round) {
  pollControlFiles(); // 每一棒開始前也看一次 STOP / NOTE.txt，不漏掉
  await waitIfPaused();
  pollControlFiles();
  if (stopper.signal.aborted) await finish("stopped", `■ 已緊急停止（${stopReason || "手動"}），在暫停時停下來的。之後可以用 --resume 接著做。`);
  turnNo += 1;
  const n = turnNo;
  banner(`第 ${n} 棒：${agent.name}（${ROLE_LABEL[role]}）`);

  const before = snapshot(workspace, journal.blobDir);
  const snapshotFile = journal.saveSnapshot(runId, n, before);
  journal.write({ type: "turn_start", runId, n, agent: agent.name, role, round, snapshotFile });

  // 讀規則那一棒不插話，留給真正工作的那一棒
  const got = role === "ack" ? [] : takeNotes(agent.name, n);
  if (got.length) {
    prompt += `\n\n使用者在進行中補充了以下指示（請優先照做；如果和規則衝突，以規則為準並在回覆裡說明）：\n<<<補充\n${got.map((x, i) => `${i + 1}. ${x.text}`).join("\n")}\n補充>>>`;
  }

  // 工單收據：這一棒實際交給 AI 的完整內容（儀表板可以點開看）
  let promptFile;
  try { promptFile = journal.saveTurnText(runId, n, agent.name, `${role}-prompt`, prompt); } catch {}
  const dt = { n, agent: agent.name, role, round, status: "running", lines: [], startedAt: Date.now(), notes: got.map((x) => x.text), promptFile };
  dashTurns.push(dt);

  const tag = c(agent.color + BOLD, `[${agent.name}·${ROLE_LABEL[role]}]`);
  const say = (text, style) => {
    for (const line of String(text).split(/\r?\n/)) {
      if (!line.trim()) continue;
      console.log(`${tag} ${style === "dim" ? c(DIM, line) : line}`);
      dt.lines.push({ text: line, dim: style === "dim" });
      if (dt.lines.length > 400) dt.lines.shift();
      if (style === "dim" && /^(🔧|📝)/u.test(line.trim())) recordOp(agent.name, n, line.trim());
    }
  };
  const logFile = path.join(collabDir, agent.logName);
  appendFileSync(logFile, `\n--- ${runId} 第 ${n} 棒（${ROLE_LABEL[role]}） ---\n`);
  if (got.length) say(`（收到你的插話 ${got.length} 則，已加進這一棒的工單）`, "dim");

  let res;
  try {
    res = v.mock
      ? await runMock({ role, prompt, cwd: workspace, say, logFile, roundNo: round, signal: stopper.signal })
      : await agent.run({ role, prompt, cwd: workspace, opts, say, logFile, signal: stopper.signal });
  } catch (err) {
    res = { ok: false, exitCode: null, text: "", error: `程式錯誤：${err?.message ?? err}` };
  }
  if (stopper.signal.aborted) res = { ...res, ok: false, stopped: true, error: "已緊急停止" };

  const secs = Math.round((Date.now() - dt.startedAt) / 1000);
  const after = snapshot(workspace, journal.blobDir);
  const changes = diffSnapshots(before, after);
  const diffFile = `${runId}-${String(n).padStart(3, "0")}.json`;
  const diffStats = saveDiffs(diffFile, before, after, changes);
  const hits = findProtected(changes, protectRules);
  const textFile = journal.saveTurnText(runId, n, agent.name, role, res.text || "");
  const approved = role === "review" && res.ok && lastLineIs(res.text, "APPROVED");
  journal.write({
    type: "turn_end", runId, n, agent: agent.name, role, round,
    ok: res.ok, stopped: Boolean(res.stopped), exitCode: res.exitCode ?? null, secs, changes, textFile,
    error: res.ok ? undefined : res.error, approved, rulesHash: role === "ack" ? rulesHash : undefined,
    diffFile: diffStats ? diffFile : undefined, diffStats: diffStats ?? undefined, protectedHits: hits.length ? hits : undefined,
    promptFile,
  });
  Object.assign(dt, {
    status: res.ok ? "ok" : res.stopped ? "stopped" : "failed",
    secs, exitCode: res.exitCode ?? null, changes, text: res.text, error: res.ok ? undefined : res.error, approved,
    diffFile: diffStats ? diffFile : undefined, diffStats: diffStats ?? undefined, protectedHits: hits.length ? hits : undefined,
  });

  const changedCount = changes.added.length + changes.modified.length + changes.deleted.length;
  appendFileSync(
    logMd,
    `\n## 第 ${n} 棒 · ${agent.name}（${ROLE_LABEL[role]}）${res.ok ? "" : res.stopped ? " · ■ 已停止" : " · ❌ 失敗"}\n${got.length ? `\n> 使用者插話：${got.map((x) => x.text.replace(/\n/g, " ")).join("／")}\n` : ""}\n${res.text || "（沒有回覆）"}\n${role === "code" || changedCount ? `\n_檔案：${describeChanges(changes)}_\n` : ""}${res.ok ? "" : `\n> ${String(res.error).split("\n")[0]}\n`}`,
    "utf8",
  );
  console.log(c(DIM, `（${agent.name} 這一棒花了 ${secs} 秒${role === "code" || changedCount ? `；${describeChanges(changes)}` : ""}）`));

  if (hits.length) {
    const req = { type: "approval_needed", runId, n, agent: agent.name, files: hits, snapshotFile };
    if (res.stopped || !res.ok) {
      // 這一棒本來就要停了：先記下來，下次 --resume 會先問你
      journal.write(req);
      console.log(c("\x1b[33m" + BOLD, `⚠ 這一棒動到受保護的檔案：${hits.map((h) => h.path).join("、")}。下次 --resume 會先問你要不要還原。`));
    } else {
      await approvalGate(req, before);
    }
  }

  if (res.stopped) await finish("stopped", `■ 已緊急停止（${stopReason || "手動"}）。做到一半的改動留在資料夾裡，之後可以用 --resume 接著做。`);
  if (!res.ok) {
    console.error("\n" + c("\x1b[31m", `✖ ${res.error}`));
    console.error(c(DIM, `詳細紀錄：${logFile}`));
    await finish("failed", "✖ 這一棒失敗了。修好問題（例如登入）後，可以用 --resume 從這一棒重新開始。");
  }
  return { text: res.text, approved };
}

function buildSummary() {
  const per = {};
  for (const name of ["Claude", "Codex"]) per[name] = { turns: 0, secs: 0 };
  for (const t of dashTurns) {
    if (t.status === "running") continue;
    per[t.agent].turns++;
    per[t.agent].secs += t.secs || 0;
  }
  // 整個任務（含接續的部分）從第一棒開始前到現在，資料夾的總變化
  const first = journal.lastRun()?.events.find((e) => e.type === "turn_start" && e.snapshotFile);
  const base = first ? journal.readSnapshot(first.snapshotFile) : null;
  const after = snapshot(workspace, journal.blobDir);
  const changes = base ? diffSnapshots(base, after) : { added: [], modified: [], deleted: [] };
  const diffStats = base ? saveDiffs(`${runId}-summary.json`, base, after, changes) : null;
  const rounds = dashTurns.reduce((m, t) => Math.max(m, t.round || 0), 0);
  const notesUsed = notes.filter((x) => x.deliveredTo != null && !x.auto).length;
  return { per, rounds, maxRounds, turns: dashTurns.length, changes, diffStats, notesUsed, totalSecs: per.Claude.secs + per.Codex.secs };
}

// ─────────────────────────────────────────────────────────
// 逐行差異：每一棒（和整個任務）改了哪幾行
// ─────────────────────────────────────────────────────────
const MAX_DIFF_FILES = 200;
function saveDiffs(name, before, after, changes) {
  try {
    const files = [];
    const list = [
      ...changes.added.map((f) => [f, "added"]),
      ...changes.modified.map((f) => [f, "modified"]),
      ...changes.deleted.map((f) => [f, "deleted"]),
    ];
    for (const [f, st] of list) {
      if (files.length >= MAX_DIFF_FILES) {
        files.push({ path: f, status: st, note: `這一棒改了超過 ${MAX_DIFF_FILES} 個檔案，後面的不逐行比較` });
        continue;
      }
      const a = st === "added" ? "" : journal.readBlob(before[f]);
      const b = st === "deleted" ? "" : journal.readBlob(after[f]);
      files.push(fileDiff(f, a, b, st));
    }
    journal.saveDiff(name, { files });
    const stats = {};
    for (const d of files) stats[d.path] = d.note ? { note: true } : { add: d.add, del: d.del };
    return stats;
  } catch (err) {
    console.log(c(DIM, `（逐行差異沒有存成功：${err?.message ?? err}）`));
    return null;
  }
}
function getDiff(nRaw, file) {
  let name;
  if (nRaw === "summary") name = `${runId}-summary.json`;
  else {
    const t = dashTurns.find((x) => String(x.n) === String(nRaw));
    name = t?.diffFile;
  }
  if (!name) return { ok: false, error: "找不到這一棒的差異紀錄" };
  const data = journal.readDiff(name);
  if (!data) return { ok: false, error: "找不到這一棒的差異紀錄" };
  const d = data.files.find((x) => x.path === file);
  return d ? { ok: true, ...d } : { ok: false, error: "這一棒沒有改這個檔案" };
}

// 工單：某一棒實際交給 AI 的完整內容
function getPrompt(nRaw) {
  const t = dashTurns.find((x) => String(x.n) === String(nRaw));
  if (!t) return { ok: false, error: "找不到這一棒" };
  if (!t.promptFile) return { ok: false, error: "這一棒沒有留下工單（可能是舊版跑的）" };
  const text = journal.readTurnText(t.promptFile);
  return text ? { ok: true, n: t.n, agent: t.agent, role: t.role, text } : { ok: false, error: "工單檔案不見了" };
}

// 整份報告：一個可以離線打開、也能「重播」的 HTML 檔
function reportHtml() {
  return staticSnapshotHtml(buildSnapshot(publicState(), getDiff, getPrompt));
}
function saveReport() {
  try {
    const dir = path.join(collabDir, "reports");
    mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${runId}.html`);
    writeFileSync(file, reportHtml(), "utf8");
    return file;
  } catch (err) {
    console.log(c(DIM, `（報告沒有存成功：${err?.message ?? err}）`));
    return null;
  }
}

// ─────────────────────────────────────────────────────────
// 操作紀錄：一行一個動作（像 Union MCP 的請求清單）
// ─────────────────────────────────────────────────────────
function recordOp(agentName, n, text) {
  const kind = text.startsWith("📝") ? "file" : "tool";
  const rec = journal.write({ type: "op", runId, n, agent: agentName, kind, text: text.slice(0, 300) });
  ops.push({ n, agent: agentName, at: rec.at, kind, text: rec.text });
  if (ops.length > 2000) ops.shift();
}

// ─────────────────────────────────────────────────────────
// 受保護的檔案：動到了就停下來等你決定
// ─────────────────────────────────────────────────────────
function decideApproval(decision) {
  if (status !== "needs_approval") return { ok: false, error: "現在沒有要批准的事" };
  if (decision !== "continue" && decision !== "revert") return { ok: false, error: "不認得的決定" };
  approvalDecision = decision;
  return { ok: true };
}
function restoreFiles(files, before) {
  const root = path.resolve(workspace);
  const restored = [];
  const failed = [];
  for (const { path: rel } of files) {
    const full = path.resolve(root, rel);
    if (!full.startsWith(root + path.sep)) {
      failed.push({ path: rel, why: "路徑在工作資料夾外面" });
      continue;
    }
    try {
      if (before && rel in before) {
        const buf = journal.readBlobBuffer(before[rel]);
        if (!buf) {
          failed.push({ path: rel, why: "原本的內容沒有存（二進位檔或超過 512 KB）" });
          continue;
        }
        mkdirSync(path.dirname(full), { recursive: true });
        writeFileSync(full, buf);
      } else {
        rmSync(full, { force: true }); // 原本沒有這個檔案：刪掉新加的
        // 順便收掉因此變空的資料夾（只到工作資料夾為止）
        for (let d = path.dirname(full); d.startsWith(root + path.sep); d = path.dirname(d)) {
          try {
            if (readdirSync(d).length) break;
            rmdirSync(d);
          } catch {
            break;
          }
        }
      }
      restored.push(rel);
    } catch (err) {
      failed.push({ path: rel, why: err?.message ?? String(err) });
    }
  }
  return { restored, failed };
}
async function approvalGate(req, before) {
  if (!req.at) req = journal.write(req);
  approval = { n: req.n, agent: req.agent, files: req.files, at: req.at };
  approvalDecision = null;
  status = "needs_approval";
  console.log("\n" + c("\x1b[33m" + BOLD, `⚠ 第 ${req.n} 棒 ${req.agent} 動到了受保護的檔案，先停下來等你決定：`));
  for (const h of req.files) console.log(c("\x1b[33m", `   ${h.status === "added" ? "+" : h.status === "deleted" ? "−" : "~"} ${h.path}（${h.why}）`));
  console.log(c(BOLD, "   儀表板按「繼續」或「還原這些檔案再繼續」或「緊急停止」"));
  console.log(c(DIM, "   沒開儀表板的話：在 .collab 裡建立 APPROVE 檔（繼續）或 REVERT 檔（還原再繼續），Ctrl+C 是緊急停止"));
  let decision = null;
  while (!decision) {
    pollControlFiles();
    if (stopper.signal.aborted) decision = "stop";
    else if (approvalDecision) decision = approvalDecision;
    else if (existsSync(revertFile)) {
      rmSync(revertFile, { force: true });
      decision = "revert";
    } else if (existsSync(approveFile)) {
      rmSync(approveFile, { force: true });
      decision = "continue";
    } else await new Promise((r) => setTimeout(r, 400));
  }
  approval = null;
  approvalDecision = null;
  if (decision === "stop") {
    // 不記錄決定：下次 --resume 會再問一次
    await finish("stopped", `■ 已緊急停止（${stopReason || "手動"}），停在等你批准的時候。受保護的檔案保持 AI 改過的樣子；下次 --resume 會再問你一次。`);
  }
  let result = { restored: [], failed: [] };
  if (decision === "revert") {
    const snap = before ?? (req.snapshotFile ? journal.readSnapshot(req.snapshotFile) : null);
    result = restoreFiles(req.files, snap);
  }
  journal.write({ type: "approval_result", runId, n: req.n, decision, ...result });
  status = "running";
  if (decision === "revert") {
    console.log(c("\x1b[32m", `↩ 已還原：${result.restored.join("、") || "（沒有）"}`));
    for (const f of result.failed) console.log(c("\x1b[31m", `   還原不了 ${f.path}：${f.why}`));
    appendFileSync(logMd, `\n> 受保護的檔案：使用者選擇還原（${result.restored.join("、")}）${result.failed.length ? `；還原不了：${result.failed.map((f) => f.path).join("、")}` : ""}\n`, "utf8");
    // 下一棒會知道檔案被還原了
    const id = randomBytes(4).toString("hex");
    const text = `（自動通知）使用者把你們剛剛改到的受保護檔案還原了：${result.restored.join("、")}。這些檔案不要再動，除非目標明確要求；需要的話在回覆裡說明原因，交給使用者決定。`;
    const rec = journal.write({ type: "note", runId, id, text, to: "next", source: "受保護檔案" });
    notes.push({ id, text, to: "next", at: rec.at, deliveredTo: null, auto: true });
  } else {
    console.log(c("\x1b[32m", "✔ 你同意了，接著做"));
    appendFileSync(logMd, `\n> 受保護的檔案：使用者同意保留（${req.files.map((h) => h.path).join("、")}）\n`, "utf8");
  }
}
const fmtSecs = (s) => (s >= 60 ? `${Math.floor(s / 60)} 分 ${s % 60} 秒` : `${s} 秒`);

async function finish(finalStatus, message) {
  clearInterval(stopWatcher);
  status = finalStatus;
  summary = buildSummary();
  journal.write({ type: "run_end", runId, status: finalStatus, summary });
  history = buildHistory();
  banner("結果");
  const color = finalStatus === "approved" ? "\x1b[32m" : finalStatus === "not_approved" ? "\x1b[33m" : "\x1b[31m";
  console.log(c(color, message));
  console.log("");
  console.log(`總共 ${summary.turns} 棒、${summary.rounds} 輪，AI 實際工作 ${fmtSecs(summary.totalSecs)}`);
  for (const name of ["Claude", "Codex"]) console.log(`  ${name}：${summary.per[name].turns} 棒，${fmtSecs(summary.per[name].secs)}`);
  if (summary.notesUsed) console.log(`  你插話：${summary.notesUsed} 則`);
  console.log(`資料夾總變化：${describeChanges(summary.changes)}`);
  const reportFile = saveReport();
  if (reportFile) console.log(c(DIM, `整份報告（可離線打開、可重播）：${reportFile}`));
  appendFileSync(logMd, `\n**結果：${message}**\n\n_總共 ${summary.turns} 棒、${summary.rounds} 輪；Claude ${fmtSecs(summary.per.Claude.secs)}，Codex ${fmtSecs(summary.per.Codex.secs)}；${describeChanges(summary.changes)}_\n`, "utf8");
  if (dash) {
    // 等一下，讓儀表板拿到最後的狀態再關
    await new Promise((r) => setTimeout(r, Number(process.env.COLLAB_DASH_LINGER_MS ?? 2500)));
    dash.server.close();
  }
  process.exit(finalStatus === "approved" ? 0 : finalStatus === "not_approved" ? 3 : finalStatus === "stopped" ? 130 : 1);
}

// ─────────────────────────────────────────────────────────
// 主流程：讀規則 → 規劃 → (實作 → 審查) × N
// ─────────────────────────────────────────────────────────
if (pendingApproval) {
  console.log(c("\x1b[33m", "上次停下來時，有受保護的檔案還沒決定要不要保留，先處理這件事。"));
  const { at, ...req } = pendingApproval;
  await approvalGate({ ...req, at }, null);
}
for (const agent of [lead, coder]) {
  if (acks[agent.name] === rulesHash) continue;
  const other = agent === lead ? coder : lead;
  const { text } = await runTurn(agent, "ack", ackPrompt(agent, other), 0);
  if (!lastLineIs(text, "RULES-ACK")) {
    await finish("failed", `✖ ${agent.name} 沒有確認規則（回覆最後一行不是 RULES-ACK），為了安全先停下來。請看交接簿裡它的說明，必要時修改 .collab/RULES.md 再用 --resume。`);
  }
  acks[agent.name] = rulesHash;
}

// 從收據決定接下來做哪一棒：規劃、實作1、審查1、實作2、審查2…
let fromLead = "";
let fromCoder = "";
for (const d of doneWork) {
  if (d.role === "code") fromCoder = d.text;
  else fromLead = d.text;
}
if (doneWork.at(-1)?.approved) await finish("approved", `✔ ${lead.name} 已經驗收通過了。成果在：${workspace}`);
let step = doneWork.length; // 下一棒在順序裡的位置（0 = 規劃）

if (step === 0) {
  fromLead = (await runTurn(lead, "plan", planPrompt(), 0)).text;
  step = 1;
}
while (Math.ceil(step / 2) <= maxRounds) {
  const round = Math.ceil(step / 2); // step 1,2 → 第 1 輪；3,4 → 第 2 輪
  if (step % 2 === 1) {
    fromCoder = (await runTurn(coder, "code", codePrompt(fromLead, round), round)).text;
  } else {
    const r = await runTurn(lead, "review", reviewPrompt(fromCoder, round), round);
    fromLead = r.text;
    if (r.approved) await finish("approved", `✔ ${lead.name} 驗收通過（第 ${round} 輪）。成果在：${workspace}`);
  }
  step++;
}
await finish("not_approved", `△ 跑完 ${maxRounds} 輪還沒通過。最後的審查意見在 ${logMd}。可以用 --resume -r ${maxRounds + 2} 多給幾輪接著做。`);
