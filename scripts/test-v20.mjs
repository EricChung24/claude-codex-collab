#!/usr/bin/env node
// 測試 v0.20 的新東西：版本點（每一棒自動存一版、看差異、退回）和更新後舊紀錄照樣能用
//   node scripts/test-v20.mjs
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fileDiff, gitAvailable, HISTORY_DIR, initVersions, listVersions, resolveVersion, restoreVersion, saveVersion } from "../lib/versions.mjs";
import { VERSIONS_CSS, VERSIONS_JS } from "../lib/versions-ui.mjs";
import { ICON_SVG, ICON_EMOJI } from "../lib/icons.mjs";
import { makeTr } from "../lib/i18n.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? "✔" : "✖"} ${msg}`); if (!cond) failed++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = mkdtempSync(path.join(os.tmpdir(), "socollab-v20-"));
const readJournal = (ws) => readFileSync(path.join(ws, ".collab", "journal.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));

if (!gitAvailable()) {
  console.log("（這台電腦沒有 git，版本點的測試跳過）");
  process.exit(0);
}

// ── 版本點本身 ──
const vw = path.join(tmp, "unit");
mkdirSync(path.join(vw, ".git"), { recursive: true });
writeFileSync(path.join(vw, ".git", "HEAD"), "使用者自己的 git");
mkdirSync(path.join(vw, ".collab"), { recursive: true });
writeFileSync(path.join(vw, ".collab", "journal.jsonl"), "{}\n");
ok(initVersions(vw).ok && existsSync(path.join(vw, HISTORY_DIR)), "版本點存在 .collab/history.git");
const v0 = saveVersion(vw, "起點", { force: true });
ok(!!v0 && v0.count === 0, "沒有檔案也能存起點");
writeFileSync(path.join(vw, "a.txt"), "one\n");
const v1 = saveVersion(vw, "第 1 棒");
ok(v1?.files?.[0]?.path === "a.txt" && v1.files[0].st === "A" && v1.files[0].add === 1, "第 1 棒：新增 a.txt（+1 行）");
ok(saveVersion(vw, "沒改") === null, "沒有改東西就不存新版本");
writeFileSync(path.join(vw, "a.txt"), "two\n");
writeFileSync(path.join(vw, "b.txt"), "b\n");
writeFileSync(path.join(vw, ".collab", "journal.jsonl"), "{}\n{}\n");
const v2 = saveVersion(vw, "第 2 棒");
ok(v2?.files.map((f) => f.st + f.path).join() === "Ma.txt,Ab.txt", `第 2 棒：改 a.txt、加 b.txt，不含 .collab 和 .git（${v2?.files.map((f) => f.path).join("、")}）`);
ok(/-one\n\+two/.test(fileDiff(vw, v1.sha, v2.sha, "a.txt")), "兩版之間看得到逐行差異");
ok(listVersions(vw).map((x) => x.message).join("|") === "第 2 棒|第 1 棒|起點", "版本清單：新的在前面");
ok(resolveVersion(vw, v1.short) === v1.sha && !resolveVersion(vw, "zz") && !resolveVersion(vw, "--all"), "短碼找得到，亂寫的找不到");
const r = restoreVersion(vw, v1.short, { backupMessage: "退回前的備份", message: "退回到第 1 棒" });
ok(r.ok && r.removed.join() === "b.txt" && readFileSync(path.join(vw, "a.txt"), "utf8") === "one\n" && !existsSync(path.join(vw, "b.txt")), "退回到第 1 棒：a.txt 變回去、b.txt 刪掉");
ok(r.backup === null && r.before === v2.sha, "現在的樣子已經存過了，就不重複存備份（記下退回前是哪一版）");
ok(readFileSync(path.join(vw, ".git", "HEAD"), "utf8") === "使用者自己的 git", "沒碰到使用者自己的 .git");
ok(readFileSync(path.join(vw, ".collab", "journal.jsonl"), "utf8") === "{}\n{}\n", "退回不會動到 .collab 的紀錄");
const back = restoreVersion(vw, r.before, {});
ok(back.ok && existsSync(path.join(vw, "b.txt")) && readFileSync(path.join(vw, "a.txt"), "utf8") === "two\n", "退回之後還能再退回來");
writeFileSync(path.join(vw, "c.txt"), "還沒存的改動\n");
const r2 = restoreVersion(vw, v1.sha, { backupMessage: "退回前的備份" });
ok(r2.ok && r2.backup?.files?.some((f) => f.path === "c.txt") && !existsSync(path.join(vw, "c.txt")), "還沒存的改動，退回前會先存成備份");
ok(restoreVersion(vw, r2.backup.sha, {}).ok && readFileSync(path.join(vw, "c.txt"), "utf8") === "還沒存的改動\n", "從備份拿得回來");

// ── 終端機：node collab.mjs history ──
const cli = (...a) => spawnSync(process.execPath, [path.join(ROOT, "collab.mjs"), "history", ...a], { encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });
const h1 = cli("-w", vw);
ok(h1.status === 0 && /#1/.test(h1.stdout) && /第 2 棒/.test(h1.stdout), "history 列出版本");
const h2 = cli("restore", "1", "-w", vw);
ok(h2.status === 0 && !existsSync(path.join(vw, "a.txt")) && !existsSync(path.join(vw, "b.txt")), "history restore 1：退回到起點（沒有檔案）");
const note = path.join(vw, ".collab", "NOTE.txt");
ok(existsSync(note) && /退回/.test(readFileSync(note, "utf8")), "退回後留一張紙條，下一棒的 AI 會知道");
ok(readJournal(vw).some((e) => e.type === "restore"), "退回記在紀錄裡");
const h3 = cli("restore", "zzzz", "-w", vw);
ok(h3.status !== 0, "找不到的版本會擋下來");
const h4 = cli("-w", path.join(tmp, "nothing-here"));
ok(h4.status !== 0 && /\.collab|紀錄/.test(h4.stdout + h4.stderr), "沒有紀錄的資料夾會說清楚");

// ── 網頁：版本視窗的程式碼放得進去、有圖示、有英文 ──
ok(!/[`]|\$\{/.test(VERSIONS_JS) && !/[`]|\$\{/.test(VERSIONS_CSS), "版本視窗的網頁程式碼沒有反引號和 ${");
ok(VERSIONS_JS.includes('"/api/restore"') && VERSIONS_JS.includes("data-restore"), "版本視窗有退回按鈕");
ok(ICON_EMOJI["🕘"] === "history" && ICON_SVG.history, "版本按鈕的圖示來自 Lucide");
const tr = makeTr("en");
for (const zhText of ["🕘 版本", "每一棒自動存的版本點：看每一版改了哪些檔案，需要時退回到某一版", "找不到 git", "git 可以用"]) {
  const out = tr(zhText);
  ok(!/[一-龥]/.test(out), `英文翻譯：${zhText} → ${out}`);
}

{
  const { renderMarkdown } = await import("../lib/mdview.mjs");
  const { i18nScript } = await import("../lib/i18n.mjs").catch(() => ({}));
  const html = renderMarkdown('```subtasks\n[{"title":"x","module":"A"}]\n```', { wrap: false });
  ok(html.includes('<thead translate="yes">') && html.includes('translate="yes">🧬'), "AI 回覆裡排好的分工表頭標成要翻譯（英文模式不會留中文）");
  const src = readFileSync(path.join(ROOT, "lib", "i18n.mjs"), "utf8");
  ok(src.includes("function tno(el)") && src.includes('querySelector("[translate=yes]")'), "翻譯程式認得 translate=\"yes\"");
}

// ── 整個流程（假 AI）：每一棒自動存版本、控制台能看能退回、FORMAT.json ──
async function runMock(ws, args, onUrl) {
  const port = 19000 + Math.floor(Math.random() * 2000);
  const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "--mock", "--auto-close", "--no-open", "--port", String(port), "-w", ws, ...args], {
    cwd: tmp, env: { ...process.env, COLLAB_MOCK_DELAY: "400", COLLAB_DASH_LINGER_MS: "200", COLLAB_WORKER_DIR: path.join(tmp, "workers"), NO_COLOR: "1" }, stdio: ["ignore", "pipe", "pipe"],
  });
  let out = "";
  child.stdout.on("data", (b) => (out += b));
  child.stderr.on("data", (b) => (out += b));
  const exited = new Promise((res) => child.on("close", res));
  let url = null;
  for (let i = 0; i < 60 && !url; i++) { url = /http:\/\/127\.0\.0\.1:\d+\/\?t=[0-9a-f]+/.exec(out)?.[0]; if (!url) await sleep(250); }
  if (url && onUrl) await onUrl(url.split("/?")[0], url.split("t=")[1]);
  const code = await Promise.race([exited, sleep(150000).then(() => "timeout")]);
  if (child.exitCode == null) child.kill();
  return { code, out, url };
}

const ws = path.join(tmp, "ws");
let seen = null;
const run1 = await runMock(ws, ["做一個 hello 網頁"], async (base, tok) => {
  for (let i = 0; i < 200; i++) {
    const s = await fetch(`${base}/api/state?t=${tok}`).then((x) => x.json()).catch(() => null);
    if (s?.versions?.length >= 2) { seen = s; break; }
    await sleep(150);
  }
  const bad = await fetch(`${base}/api/restore?t=${tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sha: "zzzz" }) }).then((x) => x.json()).catch(() => ({}));
  ok(bad.ok === false, "控制台：亂寫的版本退不回去");
});
ok(run1.code === 0, `假 AI 跑完（結束碼 ${run1.code}）`);
ok(seen?.versionsOn === true && seen.versions[0].kind === "start", "控制台拿得到版本清單，第一版是起點");
const j1 = readJournal(ws);
const vers = j1.filter((e) => e.type === "version");
ok(vers.length >= 3 && vers.filter((e) => e.kind === "turn").every((e) => e.n > 0 && e.files.length), `每一棒有改檔案就存一版（${vers.length} 版）`);
ok(listVersions(ws).length === vers.length, "紀錄裡的版本和 history.git 對得上");
const fmt = JSON.parse(readFileSync(path.join(ws, ".collab", "FORMAT.json"), "utf8"));
ok(fmt.format === 2 && fmt.socollab === JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).version, "寫下紀錄格式和 SoCollab 版本（FORMAT.json）");

// ── 舊版的紀錄（沒有模組、沒有版本點、沒有 FORMAT.json）：更新後照樣接著做 ──
const old = path.join(tmp, "old");
const oldRun = await runMock(old, ["--no-versions", "做一個 hello 網頁"]);
ok(oldRun.code === 0 && !existsSync(path.join(old, HISTORY_DIR)), "--no-versions 不存版本點");
const stripped = readJournal(old).map((e) => { const x = { ...e }; delete x.modules; delete x.labels; return x; }).filter((e) => e.type !== "version" && e.type !== "modules");
writeFileSync(path.join(old, ".collab", "journal.jsonl"), stripped.map((e) => JSON.stringify(e)).join("\n") + "\n");
rmSync(path.join(old, ".collab", "FORMAT.json"), { force: true });
rmSync(path.join(old, ".collab", "MODULES.md"), { force: true });
const before = readFileSync(path.join(old, ".collab", "journal.jsonl"), "utf8");
const reRun = await runMock(old, ["--resume", "再加一個關於我們的頁面"]);
ok(reRun.code === 0, `舊格式的紀錄用 --resume 接著做也能跑完（結束碼 ${reRun.code}）`);
const bdir = path.join(old, ".collab", "backups");
const bk = existsSync(bdir) ? readdirSync(bdir).filter((f) => f.startsWith("journal-before-format-2")) : [];
ok(bk.length === 1 && readFileSync(path.join(bdir, bk[0]), "utf8") === before, "轉換前先把舊紀錄備份一份（一字不改）");
const after = readFileSync(path.join(old, ".collab", "journal.jsonl"), "utf8");
ok(after.startsWith(before), "舊的紀錄一行都沒被改掉，只往後加");
ok(JSON.parse(readFileSync(path.join(old, ".collab", "FORMAT.json"), "utf8")).format === 2, "接著做之後寫上新的格式");
const mods2 = [...readJournal(old)].reverse().find((e) => Array.isArray(e.modules) && e.modules.length)?.modules ?? [];
ok(mods2.some((m) => m.letter === "A"), "舊紀錄沒有模組：照案號補上");
ok(existsSync(path.join(old, HISTORY_DIR)) && listVersions(old).length >= 1, "舊專案接著做時開始存版本點");
ok(readdirSync(path.join(old, ".collab")).some((f) => /\.pdf$/i.test(f)) || existsSync(path.join(old, ".collab", "reports")), "結案報告照樣產生");

rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n✖ ${failed} 項沒通過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
