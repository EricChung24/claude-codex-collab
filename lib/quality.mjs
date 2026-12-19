// ── 品質守門：改 B 不壞 A ──
// 比喻：大樓裡每一棟有自己的管理員（模組），整棟大樓有一套消防檢查（回歸測試）。
//   1. 模組負責哪些檔案、對外的介面是什麼：寫在 .collab/MODULES.md 的「檔案：」「介面：」
//      這一棒做 A 模組，卻改到 B 模組的檔案 → 標出「跨模組修改」，審查者要特別看
//   2. 每一棒實作完：先跑動到的模組自己的測試，再跑整套回歸測試。沒過 → 不能算通過，交回去修
//   3. 找重複的程式碼（一樣的好幾行出現在兩個地方），交給審查者判斷要不要抽成共用的
// 只用 Node 內建的東西，不連網路。測試指令在工作資料夾裡跑，金鑰類的環境變數會先拿掉。

import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { globToRegExp } from "./protect.mjs";
import { ProcTree } from "./proctree.mjs";

// ── 1. MODULES.md 的欄位 ──
const FIELD_WORDS = [
  ["files", /^(檔案|負責檔案|files?|owns)$/i],
  ["api", /^(介面|對外介面|interface|api)$/i],
  ["test", /^(測試|模組測試|tests?)$/i],
];
const FIELD_RE = /^\s*[-*>]?\s*([^\s:：]{2,10})\s*[:：]\s*(.+?)\s*$/;
const ALL_TESTS_RE = /^\s*(全部測試|回歸測試|all tests|regression)\s*[:：]\s*(.+?)\s*$/i;

/** 「檔案：src/ui/**」這種一行 → { key, value }；不是欄位就回 null */
export function parseField(line) {
  const m = FIELD_RE.exec(String(line ?? ""));
  if (!m) return null;
  const hit = FIELD_WORDS.find(([, re]) => re.test(m[1]));
  if (!hit) return null;
  const value = m[2].slice(0, 300);
  return { key: hit[0], value: hit[0] === "files" ? splitGlobs(value) : value };
}
/** 「全部測試：npm test」 → "npm test" */
export function parseAllTests(text) {
  for (const line of String(text ?? "").split(/\r?\n/)) {
    const m = ALL_TESTS_RE.exec(line);
    if (m) return m[2].slice(0, 300);
  }
  return "";
}
/** 「src/ui/**, index.html、docs/」 → ["src/ui/**", "index.html", "docs/**"] */
export function splitGlobs(s) {
  return [...new Set(String(s ?? "").split(/[,，、;；\s]+/).map((g) => g.trim().replace(/\\/g, "/").replace(/^\.\//, "").replace(/^\//, "").replace(/`/g, "")).filter(Boolean).map((g) => (g.endsWith("/") ? g + "**" : g)))].slice(0, 20);
}

// ── 2. 跨模組修改 ──
const ruleCache = new Map();
const rulesOf = (globs) => {
  const key = globs.join("\n");
  if (!ruleCache.has(key)) ruleCache.set(key, globs.map((g) => ({ re: globToRegExp(g), base: !g.includes("/") })));
  return ruleCache.get(key);
};
/** 這個檔案歸哪個模組管（照 MODULES.md 的「檔案：」，第一個對到的；沒人管回 ""） */
export function ownerOf(file, mods) {
  const f = String(file).replace(/\\/g, "/");
  const base = f.split("/").pop();
  for (const m of mods || []) {
    if (!m.files?.length) continue;
    if (rulesOf(m.files).some((r) => r.re.test(r.base ? base : f))) return m.letter;
  }
  return "";
}
/**
 * 這一棒改到「別的模組」的檔案。
 * letters：這一棒負責的模組（照回報和分工表裡的案號）；空的就不判斷（不知道這一棒做哪個模組）。
 * 回傳 [{ path, owner }]
 */
export function crossModule(changes, mods, letters) {
  const mine = new Set(letters || []);
  if (!mine.size || !(mods || []).some((m) => m.files?.length)) return [];
  const out = [];
  for (const f of [...(changes?.added || []), ...(changes?.modified || []), ...(changes?.deleted || [])]) {
    const owner = ownerOf(f, mods);
    if (owner && !mine.has(owner)) out.push({ path: f, owner });
  }
  return out.slice(0, 30);
}
/** 這一棒動到哪些模組的檔案（照「檔案：」） */
export function touchedModules(changes, mods) {
  const s = new Set();
  for (const f of [...(changes?.added || []), ...(changes?.modified || []), ...(changes?.deleted || [])]) {
    const o = ownerOf(f, mods);
    if (o) s.add(o);
  }
  return [...s].sort();
}

// ── 3. 測試 ──
const readText = (p) => { try { return readFileSync(p, "utf8"); } catch { return ""; } };
/** 照專案裡的檔案猜整套測試的指令（猜不到回 ""） */
export function detectTestCmd(ws) {
  try {
    const pkg = JSON.parse(readText(path.join(ws, "package.json")) || "{}");
    const t = pkg?.scripts?.test;
    if (typeof t === "string" && t.trim() && !/no test specified/i.test(t)) return "npm test";
  } catch {}
  if (existsSync(path.join(ws, "pytest.ini")) || /\[tool\.pytest/.test(readText(path.join(ws, "pyproject.toml")))) return "python -m pytest -q";
  try {
    if (readdirSync(path.join(ws, "tests")).some((f) => /^test_.*\.py$/.test(f))) return "python -m pytest -q";
  } catch {}
  if (existsSync(path.join(ws, "go.mod"))) return "go test ./...";
  if (existsSync(path.join(ws, "Cargo.toml"))) return "cargo test";
  return "";
}
/** 要跑哪些：動到的模組自己的測試先跑，最後跑整套。一樣的指令只跑一次 */
export function testPlan(mods, letters, allCmd) {
  const out = [];
  const seen = new Set();
  for (const L of letters || []) {
    const m = (mods || []).find((x) => x.letter === L);
    if (m?.test && !seen.has(m.test)) { seen.add(m.test); out.push({ letter: L, cmd: m.test }); }
  }
  if (allCmd && !seen.has(allCmd)) out.push({ letter: "", cmd: allCmd });
  return out;
}
/** 給測試用的環境：拿掉金鑰、密碼類的變數；CI=1 讓測試工具不要進入「一直看著」的模式 */
export function testEnv(env = process.env) {
  const out = {};
  for (const [k, v] of Object.entries(env)) if (!/API_KEY|SECRET|PASSWORD|TOKEN|PRIVATE_KEY|CREDENTIAL|_AUTH/i.test(k)) out[k] = v;
  return { ...out, CI: "1", FORCE_COLOR: "0", NO_COLOR: "1" };
}
const tail = (s, n) => (s.length > n ? "…" + s.slice(-n) : s);
/** 跑一個測試指令。回傳 { cmd, ok, code, secs, out, timedOut, stopped } */
export function runTest(cmd, { cwd, timeoutMs = 300000, signal, env } = {}) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    let out = "";
    let done = false;
    let child;
    try {
      child = spawn(cmd, { cwd, env: env ?? testEnv(), shell: true, windowsHide: true, detached: process.platform !== "win32", stdio: ["ignore", "pipe", "pipe"] });
    } catch (err) {
      resolve({ cmd, ok: false, code: null, secs: 0, out: String(err?.message ?? err) });
      return;
    }
    const tree = new ProcTree(child).watch();
    const add = (b) => { out = tail(out + b.toString("utf8"), 20000); };
    child.stdout.on("data", add);
    child.stderr.on("data", add);
    const finish = (extra) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener?.("abort", onAbort);
      resolve({ cmd, secs: Math.round((Date.now() - t0) / 100) / 10, out: tail(out.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").trim(), 4000), ...extra });
    };
    const stop = (why) => { tree.kill({ graceMs: 1000 }).catch(() => {}); finish({ ok: false, code: null, [why]: true }); };
    const timer = setTimeout(() => stop("timedOut"), timeoutMs);
    const onAbort = () => stop("stopped");
    signal?.addEventListener?.("abort", onAbort, { once: true });
    child.on("error", (err) => { add(Buffer.from(String(err?.message ?? err))); finish({ ok: false, code: null }); });
    child.on("close", (code) => { tree.release(); finish({ ok: code === 0, code }); });
  });
}

// ── 4. 重複的程式碼 ──
const CODE_EXT = /\.(m?[jt]sx?|cjs|py|go|rs|java|kt|cs|rb|php|swift|c|cc|cpp|h|hpp|vue|svelte|css|scss)$/i;
const SKIP = /(^|\/)(node_modules|\.git|\.collab|dist|build|out|coverage|vendor|\.next|target|__pycache__)\//;
/** 一行變成比較用的樣子：去頭尾空白、連續空白變一個；空行、只有括號、註解不算 */
const norm = (line) => {
  const s = line.trim().replace(/\s+/g, " ");
  if (s.length < 4 || /^([{}()[\];,]|\/\/|#|\/?\*|<\/?[a-z]+>$|import |from |export \{|\}\)?;?$)/i.test(s)) return "";
  return s;
};
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/**
 * 找重複：changed 裡的檔案，有沒有連續 win 行（不算空行和括號）跟別的地方一模一樣。
 * files：要比對的所有檔案（相對路徑，通常是 snapshot 的清單）。
 * 回傳 [{ a: {file, line}, b: {file, line}, lines }]，最多 max 筆
 */
export function findDupes(ws, files, changed, { win = 6, max = 8, maxFiles = 1500, maxBytes = 200000 } = {}) {
  const want = new Set((changed || []).filter((f) => CODE_EXT.test(f) && !SKIP.test(f)));
  if (!want.size) return [];
  const list = (files || []).filter((f) => CODE_EXT.test(f) && !SKIP.test(f) && !/\.min\.|\.lock$|-lock\./.test(f)).slice(0, maxFiles);
  const index = new Map(); // 雜湊 → [{file, line}]（第一個出現的位置）
  const mine = []; // 變動過的檔案的每一段
  for (const f of list) {
    let text;
    try {
      const full = path.join(ws, f);
      if (statSync(full).size > maxBytes) continue;
      text = readFileSync(full, "utf8");
    } catch { continue; }
    const rows = [];
    text.split(/\r?\n/).forEach((l, i) => { const n = norm(l); if (n) rows.push({ n, line: i + 1 }); });
    for (let i = 0; i + win <= rows.length; i++) {
      const h = hash(rows.slice(i, i + win).map((r) => r.n).join("\n"));
      const at = { file: f, line: rows[i].line, end: rows[i + win - 1].line };
      const arr = index.get(h);
      if (arr) { if (arr.length < 4) arr.push(at); } else index.set(h, [at]);
      if (want.has(f)) mine.push({ h, at });
    }
  }
  // 合併連在一起的段落：同一對檔案、行號一直往下接的，算成一筆
  const found = [];
  for (const { h, at } of mine) {
    const other = index.get(h).find((x) => x.file !== at.file || Math.abs(x.line - at.line) >= win);
    if (!other) continue;
    const last = found.at(-1);
    if (last && last.a.file === at.file && last.b.file === other.file && at.line <= last.a.end + 2 && other.line <= last.b.end + 2 && other.line >= last.b.line) {
      last.a.end = Math.max(last.a.end, at.end);
      last.b.end = Math.max(last.b.end, other.end);
      continue;
    }
    // 同一段的兩邊已經記過（A↔B 和 B↔A 都在變動清單裡）
    const near = (x, lo, hi) => x >= lo - win && x <= hi + win;
    if (found.some((d) => d.a.file === other.file && d.b.file === at.file && near(other.line, d.a.line, d.a.end) && near(at.line, d.b.line, d.b.end))) continue;
    found.push({ a: { ...at }, b: { ...other } });
    if (found.length > max * 3) break;
  }
  return found.slice(0, max).map((d) => ({ a: { file: d.a.file, line: d.a.line }, b: { file: d.b.file, line: d.b.line }, lines: d.a.end - d.a.line + 1 }));
}

// ── 5. 給 AI 的文字 ──
/** 實作者的「精簡守則」 */
export function leanRules(en) {
  return en
    ? `\n\nWrite lean code (the reviewer checks this):
- Reuse first: look for an existing function, component or package in the project before writing a new one; don't make a second copy of something that exists.
- Only what was asked: no extra features, options, settings or layers of abstraction nobody asked for.
- Small changes: touch only the files of the module you're working on. If you must change another module's file, say which and why in your report, and don't change its interface.
- No new packages unless truly needed; if you add one, name it and say why in your report.
- After changing code, run the project's tests and say whether they passed.`
    : `\n\n程式要精簡（審查者會檢查）：
- 先重用：寫新的函式、元件、套件前，先找專案裡有沒有現成的；不要把已經有的再寫一份。
- 只做要求的：不加沒人要的功能、選項、設定，也不多包一層抽象。
- 改動要小：只改你負責的模組的檔案。一定要改到別的模組的檔案，回報裡寫是哪個、為什麼，而且不要改它的介面。
- 不加新套件；真的要加，回報裡寫名字和理由。
- 改完跑專案的測試，回報有沒有通過。`;
}
/** 給審查者看的自動檢查結果（測試、跨模組、重複） */
export function guardReport({ tests, cross, dupes, mods }, en) {
  const parts = [];
  if (tests?.length) {
    const bad = tests.filter((t) => !t.ok);
    parts.push(en
      ? `Tests (run automatically after the build): ${bad.length ? `${bad.length} of ${tests.length} FAILED. You must not write APPROVED until they pass; list the fix for the builder.` : `all ${tests.length} passed.`}\n${tests.map((t) => `- ${t.ok ? "PASS" : t.timedOut ? "TIMED OUT" : "FAIL"} ${t.letter ? `[module ${t.letter}] ` : "[all] "}\`${t.cmd}\` (${t.secs}s)${t.ok ? "" : `\n<<<Output\n${t.out}\nOutput>>>`}`).join("\n")}`
      : `測試（實作完自動跑的）：${bad.length ? `${tests.length} 個裡面有 ${bad.length} 個沒過。測試沒過不可以寫 APPROVED，請列出要修的地方給實作者。` : `${tests.length} 個全部通過。`}\n${tests.map((t) => `- ${t.ok ? "通過" : t.timedOut ? "超時" : "沒過"} ${t.letter ? `［${t.letter} 模組］` : "［全部］"}\`${t.cmd}\`（${t.secs} 秒）${t.ok ? "" : `\n<<<輸出\n${t.out}\n輸出>>>`}`).join("\n")}`);
  }
  if (cross?.length) {
    const name = (L) => (mods || []).find((m) => m.letter === L)?.name || L;
    parts.push(en
      ? `Cross-module changes (this turn worked on another module but changed these files): ${cross.map((x) => `${x.path} (owned by ${x.owner} ${name(x.owner)})`).join(", ")}. Check that the owning module still works and its interface didn't change.`
      : `跨模組修改（這一棒做的是別的模組，卻改了這些檔案）：${cross.map((x) => `${x.path}（屬於 ${x.owner} ${name(x.owner)}）`).join("、")}。請確認那個模組還正常、介面沒有被改掉。`);
  }
  if (dupes?.length) {
    parts.push(en
      ? `Possible duplicate code (found automatically; decide whether it should become one shared function):\n${dupes.map((d) => `- ${d.a.file}:${d.a.line} and ${d.b.file}:${d.b.line}, ${d.lines} lines alike`).join("\n")}`
      : `疑似重複的程式碼（自動找到的，請判斷要不要抽成一個共用的函式）：\n${dupes.map((d) => `- ${d.a.file}:${d.a.line} 和 ${d.b.file}:${d.b.line}，${d.lines} 行一樣`).join("\n")}`);
  }
  if (!parts.length) return "";
  return en ? `\n\nAutomatic checks after the build:\n<<<Checks\n${parts.join("\n\n")}\nChecks>>>\n` : `\n\n實作完的自動檢查：\n<<<檢查\n${parts.join("\n\n")}\n檢查>>>\n`;
}
/** 審查者的精簡檢查項目 */
export function leanReviewAsk(en) {
  return en
    ? "\nAlso check: duplicated code that should reuse something existing, features nobody asked for, changes outside the module being worked on, and new packages. Ask for these to be removed."
    : "\n也請檢查：有沒有重寫已經有的東西、加了沒人要的功能、改到負責模組以外的檔案、加了新套件。有的話請要求拿掉。";
}
