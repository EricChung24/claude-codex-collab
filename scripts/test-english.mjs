#!/usr/bin/env node
// 英文模式檢查：英文介面要「全英文」，任何地方出現中文就算失敗
//   node scripts/test-english.mjs
// 用測試用的假 AI 以 --lang en 跑一次完整任務（子代理、沒額度換人、問 PM、插話、結案），然後掃：
//   1. 終端機輸出
//   2. .collab 裡給人看的檔案（規則、交接簿、工單、交接文件…）
//   3. 報告裡存的所有資料（儀表板、重播、工單、文件視窗都用它）
//   4. PDF 結案報告裡寫進去的每一段字
//   5. 健檢、模型清單、帳號清單、說明的輸出
//   6. 啟動頁和儀表板畫面（有裝 jsdom 才檢查：npm i --no-save jsdom，或設 JSDOM_DIR 指到有 jsdom 的資料夾）
// 使用者自己打的內容（目標、插話、PM 提問）這裡都用英文，所以不需要例外。
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CJK = /[⺀-⿿぀-ヿ㄀-ㄯ㐀-䶿一-鿿豈-﫿　-〿＀-￯]/;
let failed = 0;
const found = new Map(); // 來源 → Set(有中文的句子)
function scan(where, text) {
  if (text == null) return;
  for (const line of String(text).split(/\r?\n/)) {
    if (!CJK.test(line)) continue;
    if (!found.has(where)) found.set(where, new Set());
    found.get(where).add(line.trim().slice(0, 160));
  }
}
function scanValue(where, v, key = "") {
  if (v == null) return;
  if (typeof v === "string") return scan(where, v);
  if (Array.isArray(v)) return v.forEach((x) => scanValue(where, x, key));
  if (typeof v === "object") for (const [k, x] of Object.entries(v)) scanValue(where, x, k);
}

const tmp = mkdtempSync(path.join(os.tmpdir(), "collab-en-"));
const ws = path.join(tmp, "ws");
const home = path.join(tmp, "home");
mkdirSync(path.join(ws, ".collab"), { recursive: true });
mkdirSync(home, { recursive: true });
const env = {
  ...process.env,
  HOME: home,
  USERPROFILE: home,
  COLLAB_ACCOUNTS_DIR: path.join(home, ".claude-codex-collab", "accounts"),
  COLLAB_MOCK_DELAY: "120",
  COLLAB_MOCK_QUOTA: "Codex:6",
  COLLAB_DASH_LINGER_MS: "0",
  COLLAB_WORKER_DIR: path.join(tmp, "workers"),
  NO_COLOR: "1",
  LANG: "en_US.UTF-8",
};
writeFileSync(path.join(ws, ".collab", "PRD.md"), "# Hello page PRD\n\n## Goal\nA small page that shows **today's date**.\n\n## Features\n- [ ] Page title\n- [ ] Today's date\n", "utf8");

// ── 1～4：完整跑一次 ──
const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "--lang", "en", "--mock", "--no-open", "--auto-close", "--auto-switch",
  "--claude-workers", "1", "--codex-workers", "1", "--gemini-workers", "1", "--port", "7812", "-w", ws, "Make a hello page that shows today's date"], { cwd: tmp, env, stdio: ["ignore", "pipe", "pipe"] });
let out = "";
child.stdout.on("data", (b) => (out += b));
child.stderr.on("data", (b) => (out += b));
let pmAsked = false;
const asker = setInterval(async () => {
  const m = /http:\/\/127\.0\.0\.1:(\d+)\/\?t=([a-f0-9]+)/.exec(out);
  if (!m || pmAsked) return;
  pmAsked = true;
  await new Promise((r) => setTimeout(r, 2500));
  try {
    await fetch(`http://127.0.0.1:${m[1]}/api/pm?t=${m[2]}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "Where are we now?" }) });
  } catch {}
}, 300);
setTimeout(() => writeFileSync(path.join(ws, ".collab", "NOTE.txt"), "Please make the title bigger", "utf8"), 4000);
const timer = setTimeout(() => child.kill(), 240000);
const code = await new Promise((r) => child.on("exit", r));
clearTimeout(timer);
clearInterval(asker);
console.log(`${code === 0 ? "✔" : "✖"} English run finished (exit code ${code})`);
if (code !== 0) {
  failed++;
  console.log(out.slice(-3000));
}
scan("terminal output", out);

const collabDir = path.join(ws, ".collab");
for (const f of readdirSync(collabDir)) {
  const p = path.join(collabDir, f);
  if (!statSync(p).isFile() || !/\.(md|txt)$/i.test(f) || f === "PRD.md") continue;
  scan(`.collab/${f}`, readFileSync(p, "utf8"));
}
if (existsSync(path.join(ws, "SPEC.md"))) scan("SPEC.md", readFileSync(path.join(ws, "SPEC.md"), "utf8"));

const reportDir = path.join(collabDir, "reports");
const htmlFile = existsSync(reportDir) && readdirSync(reportDir).filter((f) => f.endsWith(".html")).sort().at(-1);
let snapshot = null;
let reportHtml = "";
if (htmlFile) {
  reportHtml = readFileSync(path.join(reportDir, htmlFile), "utf8");
  const m = /window\.__SNAPSHOT__ = (\{.*?\});\n/s.exec(reportHtml);
  if (m) snapshot = JSON.parse(m[1]);
}
console.log(`${snapshot ? "✔" : "✖"} report data found`);
if (!snapshot) failed++;
else scanValue("report data (dashboard, replay, tickets, docs)", snapshot);

if (snapshot) {
  const { buildReportPdf } = await import("../lib/report-pdf.mjs");
  const texts = [];
  const r = buildReportPdf(snapshot, { lang: "en", onText: (t) => texts.push(t) });
  console.log(`${r.ok ? "✔" : "✖"} English PDF built`);
  if (!r.ok) failed++;
  scan("PDF report", [...new Set(texts)].join("\n"));
}

// ── 4b：再跑兩種情況：每次實作完的網站檢查，以及中途緊急停止後 --resume ──
async function runCase(name, args, { stopAfterMs = 0 } = {}) {
  const w = path.join(tmp, name);
  mkdirSync(path.join(w, ".collab"), { recursive: true });
  const run = (extra) => new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "--lang", "en", "--mock", "--no-open", "--auto-close", "--auto-switch", ...extra, "-w", w, "Make a hello page that shows today's date"], { cwd: tmp, env, stdio: ["ignore", "pipe", "pipe"] });
    let o = "";
    p.stdout.on("data", (b) => (o += b));
    p.stderr.on("data", (b) => (o += b));
    const t = setTimeout(() => p.kill(), 200000);
    p.on("exit", () => { clearTimeout(t); resolve(o); });
  });
  let first = run(args);
  if (stopAfterMs) setTimeout(() => writeFileSync(path.join(w, ".collab", "STOP"), "", "utf8"), stopAfterMs);
  scan(`terminal output (${name})`, await first);
  if (stopAfterMs) scan(`terminal output (${name}, --resume)`, await run(["--resume", ...args]));
  for (const f of readdirSync(path.join(w, ".collab"))) {
    const p = path.join(w, ".collab", f);
    if (statSync(p).isFile() && /\.(md|txt)$/i.test(f)) scan(`.collab/${f} (${name})`, readFileSync(p, "utf8"));
  }
}
await runCase("site-check", ["--check-url", "index.html", "--port", "7815"]);
await runCase("stop-resume", ["--port", "7816"], { stopAfterMs: 1500 });

// ── 5：健檢、模型、帳號、說明 ──
for (const args of [["doctor", "--lang", "en"], ["models", "--lang", "en"], ["account", "list", "--lang", "en"], ["account", "help", "--lang", "en"], ["browser", "--lang", "en"], ["--help", "--lang", "en"], ["--perm", "nope", "--lang", "en", "x"]]) {
  const r = spawnSync(process.execPath, [path.join(ROOT, "collab.mjs"), ...args], { cwd: tmp, env, encoding: "utf8", timeout: 60000 });
  scan(`node collab.mjs ${args.join(" ")}`, (r.stdout || "") + (r.stderr || ""));
}

// ── 6：畫面（需要 jsdom） ──
let JSDOM = null;
for (const dir of [process.env.JSDOM_DIR, ROOT].filter(Boolean)) {
  try {
    JSDOM = createRequire(path.join(dir, "noop.js"))("jsdom").JSDOM;
    break;
  } catch {}
}
async function scanPage(where, html, url) {
  const errors = [];
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    pretendToBeVisual: true,
    url,
    beforeParse(w) {
      w.localStorage.setItem("socollab.lang", "en");
      w.scrollTo = () => {};
      w.HTMLElement.prototype.scrollTo = () => {};
      w.HTMLElement.prototype.scrollIntoView = () => {};
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} });
      const g = { addColorStop() {} };
      w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (t, k) => (k === "measureText" ? () => ({ width: 1 }) : typeof k === "string" && k.startsWith("create") ? () => g : () => {}) });
      w.fetch = async () => ({ ok: false, status: 500, json: async () => ({}), text: async () => "" });
      w.addEventListener("error", (e) => errors.push(String(e.message)));
    },
  });
  const w = dom.window;
  await new Promise((r) => setTimeout(r, 2500));
  const doc = w.document;
  // 把每個隱藏的區塊也打開來看（選單、提示、視窗）
  const walker = doc.createTreeWalker(doc.body, 4);
  let n;
  const lines = [];
  while ((n = walker.nextNode())) {
    const p = n.parentElement;
    if (!p || p.closest("script,style,textarea,[data-user]")) continue;
    if (n.nodeValue.trim()) lines.push(n.nodeValue.trim());
  }
  for (const el of doc.querySelectorAll("[title],[placeholder],[aria-label],[alt],option,input[type=button],input[type=submit]")) {
    for (const a of ["title", "placeholder", "aria-label", "alt", "value"]) {
      const v = el.getAttribute(a);
      if (v && !el.closest("[data-user]")) lines.push(`@${a}: ${v}`);
    }
  }
  lines.push(`<title> ${doc.title}`);
  scan(where, lines.join("\n"));
  if (errors.length) {
    console.log(`✖ ${where}: script errors: ${errors.slice(0, 3).join(" | ")}`);
    failed++;
  }
  w.close();
}
if (!JSDOM) {
  console.log("- screens skipped: jsdom isn't installed (npm i --no-save jsdom)");
} else {
  if (reportHtml) await scanPage("dashboard / report page", reportHtml, "http://127.0.0.1:7812/?t=x");
  // 啟動頁：開起來拿 HTML
  const ui = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "ui", "--no-open", "--port", "7813", "--lang", "en"], { cwd: tmp, env, stdio: ["ignore", "pipe", "pipe"] });
  let uiOut = "";
  ui.stdout.on("data", (b) => (uiOut += b));
  ui.stderr.on("data", (b) => (uiOut += b));
  let url = null;
  for (let i = 0; i < 50 && !url; i++) {
    await new Promise((r) => setTimeout(r, 200));
    url = /http:\/\/127\.0\.0\.1:\d+\/\?t=[a-f0-9]+/.exec(uiOut)?.[0];
  }
  scan("node collab.mjs ui", uiOut);
  if (url) {
    const html = await (await fetch(url)).text();
    await scanPage("launcher page", html, url);
  } else {
    console.log("✖ launcher didn't start");
    failed++;
  }
  ui.kill();
}

// ── 結果 ──
if (found.size) {
  for (const [where, set] of found) {
    console.log(`✖ Chinese text in ${where} (${set.size}):`);
    for (const s of [...set].slice(0, 40)) console.log(`    ${s}`);
    if (set.size > 40) console.log(`    … ${set.size - 40} more`);
  }
  failed++;
} else {
  console.log("✔ no Chinese anywhere in English mode");
}
rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n${failed} check(s) failed` : "\nAll passed");
process.exit(failed ? 1 : 0);
