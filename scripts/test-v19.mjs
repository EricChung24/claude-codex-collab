#!/usr/bin/env node
// 測試 v0.19 的新東西：案號分模組（A01、B01、C01…）、子代理的標籤和分工（依賴分批、照負責的檔案合併）
//   node scripts/test-v19.mjs
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { classify, ensureModules, guessKind, idsIn, kindFromFiles, moduleBlock, modulesFileText, nextLetter, parseModules, parseModulesFile, roleKey, subLabels } from "../lib/modules.mjs";
import { mergeTasks, parseChat, parseTasks } from "../lib/pm.mjs";
import { mergeBack, parseSubtasks, planSlices, planWaves, subtasksDoc } from "../lib/workers.mjs";
import { snapshot } from "../lib/journal.mjs";
import { LABELS_CSS, LABELS_JS } from "../lib/labels.mjs";
import { FILEMAP_JS } from "../lib/filemap.mjs";
import { ICON_SVG } from "../lib/icons.mjs";
import { makeTr } from "../lib/i18n.mjs";
import { renderMarkdown } from "../lib/mdview.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? "✔" : "✖"} ${msg}`); if (!cond) failed++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = mkdtempSync(path.join(os.tmpdir(), "socollab-v19-"));

// ── 模組：從任務清單讀出來 ──
const plan = "任務清單：\n### A 畫面與前端\n- [ ] A01 首頁\n- [ ] 登入畫面\n### B 後端與 API\n- [ ] B01 登入 API\n### C 資料與儲存\n- [ ] 會員資料表\n## Acceptance criteria\n- 打開首頁看得到";
const mods = parseModules(plan);
ok(mods.map((m) => m.letter + " " + m.name).join("|") === "A 畫面與前端|B 後端與 API|C 資料與儲存", `讀出三個模組（${mods.map((m) => m.letter).join("")}）`);
ok(parseModules("### A Plan\n看一下資料夾\n### B Notes\n- 不是任務").length === 0, "底下沒有任務的標題不算模組");
ok(parseModules("### 模組 D：金流\n- [ ] D01 付款").map((m) => m.name).join() === "金流", "「### 模組 D：金流」也認得");
const parsed = parseTasks(plan);
ok(parsed[1].mod === "A" && parsed[3].mod === "C", "沒寫案號的項目記得自己在哪個模組標題底下");
const ms = ensureModules([], [], mods);
const merged = mergeTasks([], parsed, ms);
ok(merged.map((t) => t.id).join(",") === "A01,A02,B01,C01", `每個模組各自從 01 編（${merged.map((t) => t.id).join(",")}）`);
const more = mergeTasks(merged, [{ text: "註冊 API", done: false }, { text: "首頁深色模式按鈕", done: false }, { text: "資料庫備份", done: false }], ms);
ok(more.slice(4).map((t) => t.id).join(",") === "B02,A03,C02", `新需求照內容歸到對的模組（${more.slice(4).map((t) => t.id).join(",")}）`);
ok(more.slice(0, 4).map((t) => t.id).join(",") === "A01,A02,B01,C01", "已經有的案號不會變");
ok(mergeTasks(parseTasks("- [ ] A01 登入\n- [ ] B01 文件"), parseTasks("- [ ] 新增匯出")).map((t) => t.id).join(",") === "A01,B01,A02", "沒有模組的舊專案照舊接在 A 後面");
ok(classify("寫 README 使用說明", [{ letter: "A", kind: "ui" }, { letter: "D", kind: "docs" }]) === "D" && classify("??", []) === "A", "照內容猜模組，猜不到放 A");
ok(guessKind("登入 API 和權限") === "api" && guessKind("首頁版面和按鈕") === "ui" && guessKind("資料庫 schema") === "data" && guessKind("打招呼") === "core", "照文字猜功能種類");
ok(kindFromFiles(["src/App.tsx", "src/app.css"]) === "ui" && kindFromFiles(["tests/a.test.js"]) === "test" && kindFromFiles(["README.md"]) === "docs", "照檔名猜角色");
ok(guessKind("A02 Show today's date") === "core" && guessKind("Write a how-to guide") === "docs" && guessKind("information platform") === "core", "英文字只算完整的字（Show today 不會被當成 how to）");
ok(roleKey("前端") === "ui" && roleKey("back end") === "api" && roleKey("Review") === "check" && roleKey("亂寫") === "", "AI 寫的角色名稱（中英文）都認得");

// 自動補模組、使用者改名
const auto = ensureModules([], [{ id: "A01", text: "首頁" }, { id: "B01", text: "登入 API" }], [], false);
ok(auto.map((m) => m.letter + ":" + m.name + ":" + (m.auto ? 1 : 0)).join("|") === "A:畫面與前端:1|B:後端與 API:1", "任務用到的字母自動補上模組，名字照內容猜");
const renamed = ensureModules(auto, [], [{ letter: "B", name: "會員系統", byUser: true }]);
ok(renamed.find((m) => m.letter === "B").name === "會員系統" && renamed.find((m) => m.letter === "B").locked, "使用者改的名字會鎖住");
ok(ensureModules(renamed, [], [{ letter: "B", name: "後端" }]).find((m) => m.letter === "B").name === "會員系統", "AI 之後不會把使用者取的名字改掉");
ok(nextLetter(renamed) === "C", "新模組用下一個字母");
const file = modulesFileText(renamed, false);
ok(/^A 畫面與前端$/m.test(file) && /^B 會員系統$/m.test(file), "MODULES.md 一行一個「字母 名稱」");
ok(parseModulesFile(file + "C 金流\n- D: 通知\n").map((m) => m.letter + m.name).join("|") === "A畫面與前端|B會員系統|C金流|D通知", "MODULES.md 讀得回來，加的新模組也讀得到");
const block = moduleBlock(more, ms, false);
ok(/### B 後端與 API\n- \[ \] B01 登入 API\n- \[ \] B02 註冊 API/.test(block), "給 AI 的任務清單照模組分組");
ok(moduleBlock(parseTasks("- [ ] A01 x"), [{ letter: "A", name: "畫面" }], false) === "- [ ] A01 x", "只有一個模組時不分組（跟以前一樣）");
ok(JSON.stringify(mergeTasks(more, parseTasks(block), ms).map((t) => t.id)) === JSON.stringify(more.map((t) => t.id)), "分組的清單再讀回來，案號一個都不變");
const chat = parseChat('好的\n```pm\n{"relay":[],"tasks_add":["B03 匯出"],"modules":[{"letter":"E","name":"通知"},{"letter":"ee","name":"x"}]}\n```');
ok(chat.modules.length === 1 && chat.modules[0].letter === "E" && chat.modules[0].byUser, "PM 也能幫使用者改名或加模組");

// ── 子代理：標籤、依賴、分批 ──
const subs = parseSubtasks("```subtasks\n" + JSON.stringify([
  { title: "A01 首頁", module: "A", role: "前端", ids: ["A01"], deps: [], files: ["index.html"] },
  { title: "B01 登入 API", module: "b", role: "back end", ids: ["B01"], files: ["server/login.js"] },
  { title: "測試登入", role: "測試", deps: [2, "A01"], files: ["tests/"] },
  { title: "說明", deps: [99, "x"] },
]) + "\n```");
ok(subs[1].module === "B" && subs[1].role === "api" && subs[2].role === "test", "子任務的模組、角色讀得懂（大小寫、中英文）");
ok(JSON.stringify(subs[2].deps) === JSON.stringify([2, "A01"]) && !subs[3].deps, "依賴可以寫編號或案號，亂寫的丟掉");
const sl = planSlices(subs, 4, [], false);
ok(JSON.stringify(sl.map((x) => x.wave)) === "[1,1,2,1]" && JSON.stringify(sl[2].deps) === "[2,1]", `有依賴的排到第 2 批（${sl.map((x) => x.wave).join(",")}）`);
ok(JSON.stringify(planWaves([[2], [1], []]).wave) === "[2,1,1]", "互相等的依賴會被拆開，不會卡死");
ok(JSON.stringify(planWaves([[], [1], [2]]).wave) === "[1,2,3]", "一個接一個的依賴排成 3 批");
const sl2 = planSlices(subs, 2, [], false);
ok(sl2.length === 2 && sl2.every((x) => x.deps.every((d) => d >= 1 && d <= 2 && d !== x.slot)), "份數變少時依賴跟著換成新的編號");
const free = [{ id: "B01", text: "登入", done: false }, { id: "A01", text: "首頁", done: false }, { id: "B02", text: "註冊", done: false }, { id: "A02", text: "頁尾", done: false }];
const byMod = planSlices([], 2, free, false);
ok(byMod[0].ids.join() === "A01,A02" && byMod[1].ids.join() === "B01,B02", `沒拆的時候照模組分給每一份（${byMod.map((x) => x.ids.join("+")).join("｜")}）`);
const lab = subLabels({ title: "B01 登入 API", files: ["server/a.js"] }, ms, false);
ok(lab.mod === "B" && lab.role === "api" && lab.ids.join() === "B01" && lab.modName === "後端與 API" && lab.roleName === "後端", "沒寫標籤：從案號、內容、檔案猜出模組和角色");
ok(subLabels({ title: "自我檢查（只看不改）", detail: "不要改任何檔案" }, ms, false).role === "check" && !subLabels({ title: "自我檢查（只看不改）" }, ms, false).mod, "只看不改的檢查標成「檢查」，不掛模組");
ok(subLabels({ title: "A02 顯示日期" }, [{ letter: "A", name: "畫面", kind: "ui" }], false).role === "ui", "猜不出角色：照它所在模組的種類");
ok(idsIn("做 A01、B12 和 C003；不算 AB01 或 A1").join() === "A01,B12,C003", "從文字找案號");

// ── 合併：照「誰負責這個檔案」決定，超出範圍的記下來 ──
const main = path.join(tmp, "main");
mkdirSync(main, { recursive: true });
writeFileSync(path.join(main, "shared.js"), "base\n");
const base = snapshot(main);
const mk = (i, files, write) => {
  const d = path.join(tmp, "w" + i);
  mkdirSync(d, { recursive: true });
  writeFileSync(path.join(d, "shared.js"), "base\n");
  for (const [f, c] of Object.entries(write)) { mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); writeFileSync(path.join(d, f), c); }
  return { i, ok: true, dir: d, files };
};
const res = mergeBack(main, [mk(1, ["a.js"], { "shared.js": "one\n", "a.js": "a" }), mk(2, ["shared.js", "b/"], { "shared.js": "two\n", "b/x.js": "x" })], base);
ok(readFileSync(path.join(main, "shared.js"), "utf8") === "two\n", "兩份改到同一個檔案：留說好負責那個檔案的那份（不是先交的）");
ok(res.conflicts.length === 1 && res.conflicts[0].kept === 2 && res.conflicts[0].dropped === 1 && res.conflicts[0].why === "owner", "衝突記下來：留了誰、沒採用誰、為什麼");
ok(res.outside.length === 0 && existsSync(path.join(main, "b/x.js")), "寫 \"b/\" 代表整個資料夾都歸它");
const w3 = path.join(tmp, "w3");
cpSync(main, w3, { recursive: true });
writeFileSync(path.join(w3, "c.js"), "c");
writeFileSync(path.join(w3, "extra.md"), "e");
const res2 = mergeBack(main, [{ i: 3, ok: true, dir: w3, files: ["c.js"] }], snapshot(main));
ok(res2.outside.length === 1 && res2.outside[0].path === "extra.md", "改了沒說要負責的檔案：照樣放回，但記成超出範圍");
const doc = subtasksDoc({ n: 4, at: "now", workers: [{ i: 1, mod: "A", modName: "畫面", roleName: "前端", ids: ["A01"], agent: "Codex", wave: 1, put: ["index.html"], status: "ok" }, { i: 2, mod: "B", modName: "測試", roleName: "測試", ids: ["B01"], agent: "Claude", wave: 2, deps: [1], put: [], outside: ["x.md"], status: "skipped" }], merged: { conflicts: [] }, en: false });
ok(/\| 1 \| A 畫面 \| 前端 \| A01 \| Codex \| 1 \| index.html \| 完成 \|/.test(doc) && /2 · #1/.test(doc) && /跳過/.test(doc) && /超出負責範圍/.test(doc), "分工紀錄有模組、角色、案號、誰、第幾批、等誰、結果");

// ── AI 回覆裡的分工計畫排成表格，不是一長串程式碼 ──
const planHtml = renderMarkdown("給實作者的指示：\n```subtasks\n" + JSON.stringify([{ title: "A01 首頁", module: "A", role: "前端", ids: ["A01"], deps: [], files: ["index.html"] }, { title: "B01 測試", module: "B", role: "測試", ids: ["B01"], deps: [1], files: ["t.js"] }]) + "\n```", { wrap: false });
ok(planHtml.includes('class="md-subtasks"') && planHtml.includes("<td>#1</td>") && planHtml.includes("<code>index.html</code>") && planHtml.includes("分工計畫的原始文字"), "分工計畫排成表格（模組、角色、案號、等誰、檔案），原文收在下面");
ok(renderMarkdown("```subtasks\n不是 JSON\n```", { wrap: false }).includes('data-lang="subtasks"'), "分工計畫寫壞了就照原樣顯示");

// ── 網頁：標籤和篩選的程式碼放得進去 ──
ok(!/[`]|\$\{/.test(LABELS_JS) && !/[`]|\$\{/.test(LABELS_CSS), "標籤的網頁程式碼沒有反引號和 ${（放得進網頁）");
ok(LABELS_JS.includes("function workerChips") && LABELS_JS.includes("data-lbf") && LABELS_JS.includes('"/api/module"'), "標籤、篩選、改模組名稱都在");
ok(FILEMAP_JS.includes("setModule") && FILEMAP_JS.includes("fm-mdot"), "檔案架構圖可以只看某個模組，節點上有模組的小圓點");
ok(["monitor", "server", "database", "flask-conical", "book-open", "rocket", "scan-search", "puzzle", "funnel", "pencil", "plus"].every((k) => ICON_SVG[k]), "角色、篩選、改名的圖示來自 Lucide");
const tr = makeTr("en");
for (const zhText of ["模組 A：", "⏸ 等前面", "↷ 跳過", "第 2 批 · 等 #1", "照順序分批合併：放回 ", " 份（有依賴的排第 2 批）", "全部模組", "模組總覽", "改這個模組的名稱", "後端", "核心", "規劃那一棒會列出任務，依功能分成模組（A 畫面、B 後端…），每一項都有案號（A01、B01…）；有規格書的話會照它列。"]) {
  const out = tr(zhText);
  ok(!/[一-龥]/.test(out), `英文翻譯：${zhText.trim()} → ${out.trim()}`);
}

// ── 整個流程（假 AI）：規劃分模組、子代理有標籤和第 2 批、控制台可以改模組名稱、改 MODULES.md 也有用 ──
const ws = path.join(tmp, "ws");
const port = 19000 + Math.floor(Math.random() * 2000);
const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "--mock", "--auto-close", "--no-open", "--claude-workers", "2", "--codex-workers", "1", "--port", String(port), "-w", ws, "做一個 hello 網頁"], {
  cwd: tmp, env: { ...process.env, COLLAB_MOCK_DELAY: "500", COLLAB_DASH_LINGER_MS: "200", COLLAB_WORKER_DIR: path.join(tmp, "workers"), NO_COLOR: "1" }, stdio: ["ignore", "pipe", "pipe"],
});
let out = "";
child.stdout.on("data", (b) => (out += b));
child.stderr.on("data", (b) => (out += b));
const exited = new Promise((r) => child.on("close", r));
let url = null;
for (let i = 0; i < 60 && !url; i++) { url = /http:\/\/127\.0\.0\.1:\d+\/\?t=[0-9a-f]+/.exec(out)?.[0]; if (!url) await sleep(250); }
ok(!!url, "儀表板開起來了");
if (url) {
  const base2 = url.split("/?")[0], tok = url.split("t=")[1];
  const modFile = path.join(ws, ".collab", "MODULES.md");
  for (let i = 0; i < 120 && !existsSync(modFile); i++) await sleep(100);
  ok(existsSync(modFile) && /^B /m.test(readFileSync(modFile, "utf8")), "規劃完寫出 .collab/MODULES.md");
  const r1 = await fetch(`${base2}/api/module?t=${tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ letter: "B", name: "說明與測試" }) }).then((r) => r.json()).catch(() => ({}));
  ok(r1.ok && r1.modules?.find((m) => m.letter === "B")?.name === "說明與測試", "控制台改模組名稱成功");
  const r2 = await fetch(`${base2}/api/module?t=${tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ letter: "", name: "部署" }) }).then((r) => r.json()).catch(() => ({}));
  ok(r2.ok && r2.letter === "C", "控制台加新模組，拿到下一個字母 C");
  const r3 = await fetch(`${base2}/api/module?t=${tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ letter: "1", name: "x" }) }).then((r) => r.json()).catch(() => ({}));
  ok(r3.ok === false, "亂寫的字母會被擋下來");
  writeFileSync(modFile, readFileSync(modFile, "utf8").replace(/^A .*$/m, "A 網頁畫面"));
  const code = await Promise.race([exited, sleep(150000).then(() => "timeout")]);
  ok(code === 0, `跑完而且驗收通過（結束碼 ${code}）`);
  const journal = readFileSync(path.join(ws, ".collab", "journal.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const lastTasks = journal.filter((e) => e.type === "tasks").at(-1);
  ok(lastTasks?.tasks.map((t) => t.id).join(",") === "A01,A02,B01,B02", `案號分成 A、B 兩個模組（${lastTasks?.tasks.map((t) => t.id).join(",")}）`);
  const finalMods = [...journal].reverse().find((e) => Array.isArray(e.modules))?.modules ?? [];
  ok(finalMods.find((m) => m.letter === "A")?.name === "網頁畫面", "改 MODULES.md 下一棒就生效");
  ok(finalMods.find((m) => m.letter === "B")?.name === "說明與測試" && finalMods.some((m) => m.letter === "C"), "控制台改的名字和加的模組都留著");
  const ws1 = journal.find((e) => e.type === "workers_start");
  ok(ws1?.labels?.[0]?.mod === "A" && ws1.labels[0].role === "ui" && ws1.labels[0].ids.join() === "A01,A02", "第 1 份標上模組 A、前端、A01 A02");
  ok(ws1?.labels?.[2]?.wave === 2 && ws1.labels[2].deps.join() === "1", "寫測試那份排第 2 批，等第 1 份");
  const sub = readFileSync(path.join(ws, ".collab", "SUBTASKS.md"), "utf8");
  ok(/\| 3 \| B /.test(sub) && /2 · #1/.test(sub), "分工紀錄寫進 .collab/SUBTASKS.md");
  const turnsDir = path.join(ws, ".collab", "turns");
  const prompts = existsSync(turnsDir) ? readdirSync(turnsDir).filter((f) => /prompt\.md$/.test(f)).map((f) => readFileSync(path.join(turnsDir, f), "utf8")) : [];
  ok(prompts.some((p) => p.includes("任務清單要依功能分模組")), "規劃的工單有分模組的規則");
  ok(prompts.some((p) => p.includes("### B ")), "之後的工單裡，任務清單照模組分組");
} else console.log(out.slice(-2000));
if (child.exitCode == null) child.kill();

rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n✖ ${failed} 項沒通過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
