// 模組：把需求依功能分組，每組一個字母（A 畫面與前端、B 後端與 API、C 資料…），組裡的案號從 01 開始編。
// 比喻：大樓分棟。A 棟、B 棟各自從 01 室開始編號，看到「B03」就知道是 B 棟（後端）的第 3 間。
//   - 規劃的 AI 在任務清單用「### B 後端與 API」當標題，底下列「- [ ] B01 …」
//   - 沒有寫模組標題、或新需求沒給案號：照內容猜它屬於哪個模組（猜不到就放 A）
//   - 使用者可以改名或加模組：改 .collab/MODULES.md、在控制台任務清單點模組名稱、或跟 PM 說
//   - 舊的只有 A01、A02 的專案照常可以用（只有一個模組時畫面不分組）
// 子代理的「標籤」也在這裡：每一份工作標上模組、角色（前端、後端、測試…）、負責的案號。

import { isEn } from "./lang.mjs";
import { parseField } from "./quality.mjs";

/** 功能種類：模組的預設名稱，也是子代理的角色。re 是用來猜的關鍵字 */
export const KINDS = [
  { key: "ui", zh: "畫面與前端", en: "Screens & front end", short: "前端", shortEn: "Front end", icon: "monitor", re: /畫面|頁面|前端|介面|樣式|按鈕|表單|版面|首頁|元件|動畫|主題|深色|手機版|\bui\b|\bux\b|html|css|react|vue|svelte|component|screen|page|front[- ]?end|style|layout|button|\bforms?\b|theme|dark mode|responsive/gi },
  { key: "api", zh: "後端與 API", en: "Back end & API", short: "後端", shortEn: "Back end", icon: "server", re: /後端|伺服器|路由|登入|註冊|驗證|權限|金流|付款|通知|排程|\bapi\b|server|endpoint|route|\bauth\b|login|sign[- ]?in|webhook|back[- ]?end|payment|cron/gi },
  { key: "data", zh: "資料與儲存", en: "Data & storage", short: "資料", shortEn: "Data", icon: "database", re: /資料庫|資料表|欄位|儲存|存檔|匯入|匯出|備份|快取|database|\bdb\b|sql|schema|model|migration|import|export|storage|cache|backup/gi },
  { key: "test", zh: "測試與品質", en: "Tests & quality", short: "測試", shortEn: "Tests", icon: "flask-conical", re: /測試|驗收|檢查清單|除錯|\btests?\b|\bqa\b|checklist|e2e|\bunit\b/gi },
  { key: "docs", zh: "文件與說明", en: "Docs & how-to", short: "文件", shortEn: "Docs", icon: "book-open", re: /說明|文件|教學|手冊|readme|\bdocs?\b|usage|\bhow[- ]to\b|guide|manual/gi },
  { key: "deploy", zh: "部署與設定", en: "Deploy & setup", short: "部署", shortEn: "Deploy", icon: "rocket", re: /部署|上線|發佈|環境|設定檔|安裝|deploy|release|publish|docker|\bci\b|config|setup|install|hosting/gi },
];
/** 猜不到的：核心功能。check 只給子代理用（只看不改的檢查） */
const CORE = { key: "core", zh: "核心功能", en: "Core features", short: "核心", shortEn: "Core", icon: "puzzle" };
const CHECK = { key: "check", zh: "檢查", en: "Review", short: "檢查", shortEn: "Review", icon: "scan-search" };
const ALL_KINDS = [...KINDS, CORE, CHECK];

export const kindInfo = (key) => ALL_KINDS.find((k) => k.key === key) ?? CORE;
export const kindName = (key, en = isEn()) => (en ? kindInfo(key).en : kindInfo(key).zh);
export const roleName = (key, en = isEn()) => (en ? kindInfo(key).shortEn : kindInfo(key).short);

/** 照文字猜功能種類（數關鍵字，最多的贏；都沒有就是 core） */
export function guessKind(text) {
  const s = String(text ?? "");
  let best = "core", hits = 0;
  for (const k of KINDS) {
    const n = (s.match(k.re) || []).length;
    if (n > hits) { best = k.key; hits = n; }
  }
  return best;
}

/** 照檔名猜角色：網頁檔是前端、test 是測試、.md 是文件… */
export function kindFromFiles(files) {
  const score = {};
  for (const f of files || []) {
    const s = String(f).toLowerCase();
    const k = /(^|\/)(tests?|__tests__|spec)\/|\.(test|spec)\.[a-z]+$|testing\.md$/.test(s) ? "test"
      : /\.(md|txt|rst)$/.test(s) ? "docs"
      : /\.(sql|prisma|db|sqlite)$|(^|\/)(migrations?|models?|schema)\//.test(s) ? "data"
      : /(^|\/)(api|server|routes?|controllers?|backend)\/|server\.[a-z]+$/.test(s) ? "api"
      : /\.(html?|css|scss|less|jsx|tsx|vue|svelte)$|(^|\/)(components?|pages?|public|styles?)\//.test(s) ? "ui"
      : /(dockerfile|\.ya?ml|\.env\.example|vercel\.json|netlify\.toml)$/.test(s) ? "deploy"
      : "";
    if (k) score[k] = (score[k] || 0) + 1;
  }
  return Object.entries(score).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

/** 角色名稱（AI 寫的中英文都認得）→ 種類 */
export function roleKey(s) {
  const t = String(s ?? "").trim().toLowerCase();
  if (!t) return "";
  if (ALL_KINDS.some((k) => k.key === t)) return t;
  if (/前端|畫面|介面|front|ui|screen/.test(t)) return "ui";
  if (/後端|api|伺服器|back|server/.test(t)) return "api";
  if (/資料|data|db|storage/.test(t)) return "data";
  if (/測試|test|qa|品質/.test(t)) return "test";
  if (/文件|說明|doc|how/.test(t)) return "docs";
  if (/部署|設定|deploy|setup|release/.test(t)) return "deploy";
  if (/檢查|審|review|check|audit/.test(t)) return "check";
  if (/核心|主要|core|main|build/.test(t)) return "core";
  return "";
}

const LETTER_RE = /^[A-Z]$/;
const clipName = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 30);

/** 模組標題：「### A 畫面與前端」「## 模組 B：後端」「### Module C - Data」 */
const HEAD_RE = /^\s*#{1,6}\s*(?:模組|Module)?\s*([A-Z])(?:\s*[:：.、\-–)）]\s*|\s+)(\S.*?)\s*$/;
const TASK_RE = /^\s*(?:[-*]|\d+[.)])\s*\[( |x|X|✓)\]\s+(.+?)\s*$/;
const ID_AT = /^\s*[[【(（]?([A-Z])\d{2,3}\b/;

/**
 * 從任務清單讀出模組標題。標題底下要真的有任務（案號字母一樣、或沒寫案號）才算，避免把一般的標題當成模組。
 * 回傳 [{ letter, name }]
 */
export function parseModules(text) {
  const found = new Map();
  let cur = null;
  for (const line of String(text ?? "").split(/\r?\n/)) {
    const h = HEAD_RE.exec(line);
    if (h && !/^\d/.test(h[2])) {
      cur = { letter: h[1], name: clipName(h[2].replace(/[（(]\s*\d+\s*\/\s*\d+.*?[)）]\s*$/, "")) };
      continue;
    }
    if (/^\s*#/.test(line)) { cur = null; continue; }
    const fld = cur && !TASK_RE.test(line) ? parseField(line) : null;
    if (fld) { cur[fld.key] = fld.value; continue; }
    const t = TASK_RE.exec(line);
    if (t && cur && cur.name) {
      const m = ID_AT.exec(t[2]);
      if (!m || m[1] === cur.letter) found.set(cur.letter, cur);
    }
  }
  return [...found.values()];
}

/** 任務清單裡每一項在哪個模組標題底下（給沒寫案號的項目用）：回傳跟 parseTasks 一樣順序的字母陣列 */
export function moduleHints(text) {
  const out = [];
  let cur = "";
  for (const line of String(text ?? "").split(/\r?\n/)) {
    const h = HEAD_RE.exec(line);
    if (h && !/^\d/.test(h[2])) { cur = h[1]; continue; }
    if (/^\s*#/.test(line)) { cur = ""; continue; }
    if (TASK_RE.test(line)) out.push(cur);
  }
  return out;
}

export const letterOf = (id) => (/^([A-Z])\d{2,3}$/.exec(String(id ?? "")) || [])[1] ?? "";

/** 新需求放哪個模組：照內容猜種類，找同種類的模組；找不到就放第一個模組（沒有模組就是 A） */
export function classify(text, mods) {
  if (!mods?.length) return "A";
  const kind = guessKind(text);
  return (mods.find((m) => m.kind === kind) ?? mods.find((m) => guessKind(m.name) === kind) ?? mods[0]).letter;
}

/** 模組的「檔案／介面／測試」：使用者在 MODULES.md 寫的照寫（刪掉也算）；AI 寫的只補使用者沒寫過的 */
const FIELDS = ["files", "api", "test"];
function mergeFields(m, f) {
  if (f.byUser) {
    for (const k of FIELDS) { if (f[k]?.length) m[k] = f[k]; else delete m[k]; }
    if (FIELDS.some((k) => f[k]?.length)) m.fieldsByUser = true; else delete m.fieldsByUser;
  } else if (!m.fieldsByUser) for (const k of FIELDS) if (f[k]?.length) m[k] = f[k];
  return m;
}

/** 下一個還沒用過的模組字母 */
export function nextLetter(mods) {
  for (let c = 65; c <= 90; c++) {
    const L = String.fromCharCode(c);
    if (!mods.some((m) => m.letter === L)) return L;
  }
  return "Z";
}

/**
 * 整理模組清單：
 *   - 保留原本的（名字、字母不變）；fresh 裡有同字母的就更新名字（AI 或使用者改名）
 *   - 任務用到的字母沒有模組的，自動補一個（名字照它底下的任務猜）
 * 回傳新的陣列（照字母排）
 */
export function ensureModules(mods, tasks, fresh = [], en = isEn()) {
  const out = (mods || []).map((m) => ({ ...m }));
  for (const f of fresh || []) {
    if (!f || !LETTER_RE.test(f.letter) || !clipName(f.name)) continue;
    const hit = out.find((m) => m.letter === f.letter);
    if (hit) {
      if (!hit.locked || f.byUser) Object.assign(hit, { name: clipName(f.name), kind: guessKind(f.name) === "core" ? hit.kind : guessKind(f.name), auto: false });
      if (f.byUser) hit.locked = true;
      mergeFields(hit, f);
    } else out.push(mergeFields({ letter: f.letter, name: clipName(f.name), kind: guessKind(f.name), auto: false, ...(f.byUser ? { locked: true } : {}) }, f));
  }
  const used = [...new Set((tasks || []).map((t) => letterOf(t.id)).filter(Boolean))];
  for (const L of used) {
    if (out.some((m) => m.letter === L)) continue;
    const kind = guessKind((tasks || []).filter((t) => letterOf(t.id) === L).map((t) => t.text).join(" "));
    out.push({ letter: L, name: kindName(kind, en), kind, auto: true });
  }
  return out.sort((a, b) => a.letter.localeCompare(b.letter)).slice(0, 26);
}

/** 照模組分組的任務清單（只有一個模組時跟以前一樣，不分組） */
export function moduleBlock(tasks, mods, en = isEn()) {
  const line = (t) => `- [${t.done ? "x" : " "}] ${t.id ? t.id + " " : ""}${t.text}`;
  if (!tasks?.length) return en ? "(no task list yet)" : "（還沒有任務清單）";
  if (!mods || mods.length < 2) return tasks.map(line).join("\n");
  const out = [];
  for (const m of mods) {
    const mine = tasks.filter((t) => letterOf(t.id) === m.letter);
    if (!mine.length) continue;
    out.push(`### ${m.letter} ${m.name}`, ...mine.map(line));
  }
  const rest = tasks.filter((t) => !mods.some((m) => m.letter === letterOf(t.id)));
  if (rest.length) out.push(en ? "### Other" : "### 其他", ...rest.map(line));
  return out.join("\n");
}

/** 每個模組的進度：[{ letter, name, kind, done, total }] */
export function moduleStats(tasks, mods) {
  return (mods || []).map((m) => {
    const mine = (tasks || []).filter((t) => letterOf(t.id) === m.letter);
    return { ...m, done: mine.filter((t) => t.done).length, total: mine.length };
  });
}

/** 給規劃的 AI 的分模組規則 */
export function modulesRule(mods, en = isEn(), { fields = false } = {}) {
  const now = mods?.length ? (en ? ` Modules so far: ${mods.map((m) => `${m.letter} ${m.name}`).join(", ")} (keep these letters and names; the user may have renamed them).` : `目前的模組：${mods.map((m) => `${m.letter} ${m.name}`).join("、")}（字母和名稱照用，可能是使用者改的名字）。`) : "";
  return en
    ? `Group the task list by feature into modules: each module gets a heading "### <letter> <module name>" (for example "### A Screens & front end", "### B Back end & API", "### C Data & storage", "### D Tests & docs"), and the items under it use that letter, numbered from 01 inside each module (A01, A02, B01, B02 …). A small job with only one kind of work uses just A.${fields ? ' Right under each module heading, add up to three lines: "Files: <folders or files this module owns, e.g. src/api/**>", "Interface: <what other modules may call>" and, if the project has tests for it, "Test: <command>".' : ""}${now}`
    : `任務清單要依功能分模組：每個模組用「### 字母 模組名稱」當標題（例如「### A 畫面與前端」「### B 後端與 API」「### C 資料與儲存」「### D 測試與文件」），底下的項目用同一個字母、每個模組從 01 開始編（A01、A02、B01、B02…）。小工作只有一種功能就只用 A。${fields ? "每個模組標題底下，加最多三行：「檔案：這個模組負責的資料夾或檔案，例如 src/api/**」「介面：別的模組可以呼叫的東西」，專案有它的測試的話再加「測試：指令」。" : ""}${now}`;
}

// ── 使用者自己改模組：.collab/MODULES.md ──
export function modulesFileText(mods, en = isEn(), { allTests = "", guard = false } = {}) {
  if (!guard) {
    // 沒開品質守門：和以前一樣，一行一個模組
    const head0 = en
      ? "# Modules (one per line: letter then name). Rename or add one here and the next turn uses it.\n# Case IDs use the module letter: B03 is item 3 of module B.\n"
      : "# 模組（一行一個：字母 名稱）。在這裡改名或加新的，下一棒就會用。\n# 案號的字母就是模組：B03 是 B 模組的第 3 項。\n";
    return head0 + (mods || []).map((m) => `${m.letter} ${m.name}`).join("\n") + "\n";
  }
  const head = en
    ? "# Modules (one per line: letter then name). Rename or add one here and the next turn uses it.\n# Case IDs use the module letter: B03 is item 3 of module B.\n# Under a module, optional lines: \"Files: src/api/**\" (what it owns), \"Interface: …\" (what others may call), \"Test: npm run test:api\".\n# Changing another module's files is flagged; tests run after every build and must pass before APPROVED.\n"
    : "# 模組（一行一個：字母 名稱）。在這裡改名或加新的，下一棒就會用。\n# 案號的字母就是模組：B03 是 B 模組的第 3 項。\n# 模組底下可以加：「檔案：src/api/**」（它負責的檔案）、「介面：…」（別的模組可以呼叫的）、「測試：npm run test:api」。\n# 改到別的模組的檔案會被標出來；每一棒實作完會跑測試，沒過不能算通過。\n";
  const all = allTests
    ? `${en ? "All tests" : "全部測試"}: ${allTests}\n`
    : en ? "# All tests: <command> (leave it out to detect: package.json test, pytest, go test, cargo test)\n" : "# 全部測試：指令（沒寫就自動找：package.json 的 test、pytest、go test、cargo test）\n";
  const body = (mods || []).map((m) => {
    let t = `${m.letter} ${m.name}`;
    if (m.files?.length) t += `\n  ${en ? "Files" : "檔案"}: ${m.files.join(", ")}`;
    if (m.api) t += `\n  ${en ? "Interface" : "介面"}: ${m.api}`;
    if (m.test) t += `\n  ${en ? "Test" : "測試"}: ${m.test}`;
    return t;
  }).join("\n");
  return head + all + body + "\n";
}
export function parseModulesFile(text) {
  const out = [];
  let cur = null;
  for (const line of String(text ?? "").split(/\r?\n/)) {
    if (/^\s*#/.test(line)) continue;
    const f = parseField(line);
    if (f) { if (cur) cur[f.key] = f.value; continue; }
    if (/^\s*(全部測試|回歸測試|all tests|regression)\s*[:：]/i.test(line)) { cur = null; continue; }
    const m = /^\s*[-*]?\s*([A-Z])\s*[:：.、\-–]?\s+(\S.*?)\s*$/.exec(line);
    if (m && !out.some((x) => x.letter === m[1])) { cur = { letter: m[1], name: clipName(m[2]), byUser: true }; out.push(cur); }
  }
  return out;
}

// ── 子代理的標籤 ──
const IDS_RE = /(?<![A-Za-z0-9])([A-Z]\d{2,3})(?![0-9])/g;
/** 從文字裡找出案號（不重複，最多 8 個） */
export function idsIn(text) {
  return [...new Set([...String(text ?? "").matchAll(IDS_RE)].map((m) => m[1]))].slice(0, 8);
}
/**
 * 一份子任務的標籤：模組（字母＋名稱）、角色、負責的案號。
 * AI 有寫 module／role／ids 就照它；沒寫就從標題、說明、檔案猜。
 */
export function subLabels(sub, mods = [], en = isEn()) {
  const ids = (sub.ids?.length ? sub.ids : idsIn(`${sub.title} ${sub.detail ?? ""}`)).filter((x) => /^[A-Z]\d{2,3}$/.test(x)).slice(0, 8);
  const text = `${sub.title} ${sub.detail ?? ""}`;
  let role = roleKey(sub.role);
  if (!role && /只看不改|不要改任何檔案|don't change any file|read only|邊界情況|edge cases|自我檢查|self-check/i.test(text)) role = "check";
  if (!role) {
    const g = guessKind(sub.title);
    role = g !== "core" ? g : kindFromFiles(sub.files) || guessKind(text);
  }
  let mod = LETTER_RE.test(sub.module ?? "") ? sub.module : letterOf(ids[0]);
  if (!mod && mods.length && role !== "check") mod = classify(text, mods); // 只看不改的檢查是跨模組的，不掛模組
  const m = mods.find((x) => x.letter === mod);
  if (role === "core" && m?.kind && m.kind !== "core") role = m.kind; // 猜不出角色：照它所在模組的種類
  return { mod: mod || "", modName: m?.name ?? "", role, roleName: roleName(role, en), ids };
}

/** 模組的顏色（照字母輪流用，深淺背景都看得清楚） */
export const MOD_COLORS = ["#ff9f5a", "#6ee7ff", "#b794ff", "#4ade80", "#ffd166", "#ff7eb6", "#7aa2ff", "#5eead4"];
export const modColor = (letter) => MOD_COLORS[((String(letter || "A").charCodeAt(0) - 65) % MOD_COLORS.length + MOD_COLORS.length) % MOD_COLORS.length];
/** 印在白紙（PDF）上用的深一點的顏色 */
export const MOD_COLORS_PRINT = ["#c2571a", "#0e7490", "#6d28d9", "#15803d", "#a16207", "#be185d", "#1d4ed8", "#0f766e"];
export const modColorPrint = (letter) => MOD_COLORS_PRINT[((String(letter || "A").charCodeAt(0) - 65) % MOD_COLORS_PRINT.length + MOD_COLORS_PRINT.length) % MOD_COLORS_PRINT.length];
