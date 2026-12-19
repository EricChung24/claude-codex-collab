#!/usr/bin/env node
// 測試 v0.18 的新東西：自訂 AI（填一行指令就能上場）、檔案架構節點圖
//   node scripts/test-v18.mjs
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MAX_CUSTOM, buildInvocation, checkAgent, loadAgents, mergeAgents, parseAgentSpec, removeAgent, splitCommand, stripAnsi, upsertAgent } from "../lib/custom-agents.mjs";
import { runAgentCli } from "../lib/agent-cli.mjs";
import { FILEMAP_CSS, FILEMAP_HTML, FILEMAP_JS, findRefs, scanTree } from "../lib/filemap.mjs";
import { CUSTOM_UI_CSS, CUSTOM_UI_HTML, customUiJs } from "../lib/custom-ui.mjs";
import { EMBLEM_BOT, MINI_BOT } from "../lib/pixel.mjs";
import { buildSnapshot, startDashboard } from "../lib/dashboard.mjs";
import { ICON_EMOJI, ICON_SVG } from "../lib/icons.mjs";
import { makeTr } from "../lib/i18n.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? "✔" : "✖"} ${msg}`); if (!cond) failed++; };
const tmp = mkdtempSync(path.join(os.tmpdir(), "socollab-v18-"));
const env = { ...process.env, COLLAB_ACCOUNTS_DIR: path.join(tmp, "home", "accounts") };

// ── 自訂 AI：指令怎麼讀 ──
ok(JSON.stringify(splitCommand('qwen -p "照 stdin 做" --yes')) === JSON.stringify(["qwen", "-p", "照 stdin 做", "--yes"]), "指令切段：雙引號裡的空白不切開");
ok(JSON.stringify(splitCommand("a 'b c' \"\"")) === JSON.stringify(["a", "b c", ""]), "單引號、空字串也讀得懂");
ok(splitCommand('a "b') === null, "引號沒關起來會被抓出來");
const a1 = parseAgentSpec("OpenCode=opencode run");
ok(a1.name === "OpenCode" && a1.bin === "opencode" && a1.args.join(" ") === "run", "「名字=指令」讀成名字、指令、參數");
ok(parseAgentSpec("opencode run").error, "沒有 = 會說要怎麼寫");
ok(parseAgentSpec("Claude=foo").error && parseAgentSpec("codex=foo").error && parseAgentSpec("next=foo").error, "不能用內建的名字（Claude、Codex、next…）");
ok(parseAgentSpec("1abc=foo").error && parseAgentSpec("a/b=foo").error && parseAgentSpec("x".repeat(21) + "=foo").error, "名字要英文開頭、不能有奇怪符號、最多 20 字");
ok(checkAgent({ name: "X", command: "a\nb" }).error, "指令只能一行");
ok(/name=command/.test(parseAgentSpec("bad", { lang: "en" }).error), "英文模式的錯誤是英文");

// ── 存起來、列出、拿掉 ──
ok(loadAgents(env).length === 0, "一開始沒有自訂 AI");
ok(upsertAgent("OpenCode=opencode run", { env }).ok, "登記 OpenCode");
ok(upsertAgent("Aider=aider --message-file {prompt_file}", { env }).ok, "登記 Aider");
upsertAgent("opencode=opencode run --model x", { env });
const saved = loadAgents(env);
ok(saved.length === 2 && saved[0].command === "opencode run --model x", "同名（不分大小寫）會更新指令，不會變兩位");
ok(JSON.parse(readFileSync(path.join(tmp, "home", "agents.json"), "utf8")).every((x) => Object.keys(x).join() === "name,command"), "agents.json 只存名字和指令");
for (let i = 0; i < MAX_CUSTOM; i++) upsertAgent(`Bot${i}=x`, { env });
ok(loadAgents(env).length === MAX_CUSTOM && !upsertAgent("TooMany=x", { env }).ok, `最多 ${MAX_CUSTOM} 位`);
ok(removeAgent("aider", { env }).ok && !loadAgents(env).some((a) => a.name === "Aider"), "拿掉 Aider");
ok(!removeAgent("nobody", { env }).ok, "拿掉不存在的會說沒有");
const merged = mergeAgents([parseAgentSpec("A=one"), parseAgentSpec("B=two")], [parseAgentSpec("a=three")]);
ok(merged.length === 2 && merged.find((x) => x.name.toLowerCase() === "a").command === "three", "這次 --agent 給的，蓋過存好的同名設定");

// ── 終端機指令：node collab.mjs agent ──
const out = [];
const cli = (args, lang = "zh") => runAgentCli(args, { env, lang, log: (s) => out.push(String(s)), err: (s) => out.push("ERR " + s) });
ok((await cli(["add", "Qwen=qwen", "-p", "go"])) === 0 && loadAgents(env).some((a) => a.name === "Qwen" && a.command === "qwen -p go"), "agent add 沒加引號也行（後面的字會接起來）");
ok((await cli(["add", "Codex=x"])) === 2, "agent add 內建名字會失敗");
out.length = 0;
await cli([]);
ok(out.some((l) => l.includes("Qwen") && l.includes("找不到")), "agent 列出全部，找不到的指令會提醒");
out.length = 0;
await cli(["list"], "en");
ok(out.every((l) => !/[一-龥]/.test(l.replace(/\/[^\s]*/g, ""))), "英文模式的列表全是英文");

// ── 工單怎麼交給它 ──
const inv1 = buildInvocation(parseAgentSpec("A=tool run"), "工單內容");
ok(inv1.stdin === "工單內容" && inv1.args.join(" ") === "run" && !inv1.file, "預設從 stdin 送工單");
const inv2 = buildInvocation(parseAgentSpec("A=tool --message-file {prompt_file}"), "工單內容", { tmpDir: tmp });
ok(inv2.stdin === "" && existsSync(inv2.file) && readFileSync(inv2.file, "utf8") === "工單內容" && inv2.args[1] === inv2.file, "{prompt_file} 換成存著工單的檔案");
const inv3 = buildInvocation(parseAgentSpec('A=tool -p {prompt}'), "做 X");
ok(inv3.stdin === "" && inv3.args[1] === "做 X", "{prompt} 換成工單本身");
ok(stripAnsi("\x1b[32m綠色\x1b[0m 字\r") === "綠色 字", "去掉終端機顏色碼");

// ── 整個流程：假的自訂 AI 擔任規劃審查和實作，跑到驗收通過 ──
const bot = path.join(tmp, "bot.mjs");
writeFileSync(bot, `import { readFileSync, writeFileSync } from "node:fs";
let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (d) => (input += d));
process.stdin.on("end", () => {
  if (process.argv[2]) input = readFileSync(process.argv[2], "utf8");
  console.log("\\x1b[32m小機器人\\x1b[0m收到工單 " + input.length + " 字" + (process.argv[2] ? "（從檔案）" : ""));
  if (input.length < 3000 && input.includes("RULES-ACK")) { console.log("我讀過規則了。"); console.log("RULES-ACK"); return; }
  writeFileSync("hello.txt", "hi\\n");
  console.log("做好了 hello.txt。");
  console.log("APPROVED");
});
`);
const runCollab = (args, extraEnv = {}) => new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), ...args], { cwd: tmp, env: { ...env, NO_COLOR: "1", ...extraEnv }, stdio: ["ignore", "pipe", "pipe"] });
  let o = "";
  child.stdout.on("data", (b) => (o += b));
  child.stderr.on("data", (b) => (o += b));
  const timer = setTimeout(() => child.kill(), 120000);
  child.on("close", (code) => { clearTimeout(timer); resolve({ code, out: o }); });
});
const ws = path.join(tmp, "ws");
const r1 = await runCollab(["--no-dashboard", "--auto-close", "-r", "1", "--agent", `Bot=node ${bot}`, "--agent", `FileBot=node ${bot} {prompt_file}`, "--lead", "Bot", "--coder", "filebot", "-w", ws, "寫一個 hello"]);
const j = existsSync(path.join(ws, ".collab", "journal.jsonl")) ? readFileSync(path.join(ws, ".collab", "journal.jsonl"), "utf8") : "";
ok(r1.code === 0 && /"approved":true|"status":"approved"/.test(j), `自訂 AI 擔任規劃審查和實作，跑到驗收通過（結束碼 ${r1.code}）`);
if (r1.code !== 0) console.log(r1.out.slice(-1500));
ok(/"agent":"Bot"/.test(j) && /"agent":"FileBot"/.test(j), "收據簿記著是哪位自訂 AI 做的（名字照登記的寫法）");
ok(r1.out.includes("（從檔案）"), "{prompt_file} 真的把工單交給它");
ok(existsSync(path.join(ws, "hello.txt")), "自訂 AI 做出來的檔案留在工作資料夾");
ok(!readdirSync(os.tmpdir()).some((f) => f.startsWith(`socollab-code-`) && f.includes(String(process.pid))), "暫存的工單檔用完就刪");
const r2 = await runCollab(["--no-dashboard", "--lead", "Nobody", "-w", path.join(tmp, "ws2"), "x"]);
ok(r2.code === 2 && /agent add/.test(r2.out), "沒登記的名字會說怎麼登記");
const r3 = await runCollab(["--no-dashboard", "--auto-close", "-r", "1", "--agent", "Ghost=this-command-does-not-exist-xyz", "--lead", "Ghost", "--coder", "Ghost", "-w", path.join(tmp, "ws3"), "x"]);
ok(r3.code !== 0 && /找不到 Ghost 的指令/.test(r3.out), "指令找不到時說清楚是哪位、哪個指令");

// ── 角色：綠色小機器人 ──
ok(EMBLEM_BOT.includes("emb-bot") && MINI_BOT.includes("mini-bot") && /#3ecf8e/i.test(EMBLEM_BOT), "自訂 AI 有自己的原創像素角色（綠色小機器人）");

// ── 檔案架構：找出引用 ──
ok(JSON.stringify(findRefs("import a from './a.js';\nimport { b } from \"../lib/b\";\nimport x from 'react';\nconst c = require('./c');\nexport * from './d';\nimport('./e.mjs')", ".js").sort()) === JSON.stringify(["../lib/b", "./a.js", "./c", "./d", "./e.mjs"]), "JS：import、require、export from、動態 import（套件名稱不算）");
ok(JSON.stringify(findRefs('<script src="app.js"></script><link rel="stylesheet" href="css/style.css"><img src="https://x.com/a.png"><a href="about.html">', ".html").sort()) === JSON.stringify(["about.html", "app.js", "css/style.css"]), "HTML：script、link、本機的頁面連結（網址不算）");
ok(findRefs("@import 'base.css';\nbody{background:url(img/bg.png)}", ".css").sort().join() === "base.css,img/bg.png", "CSS：@import 和 url()");
ok(findRefs("from .utils import x\nimport app.models", ".py").sort().join() === "py:.utils,py:app.models", "Python：from . import 和 import");

// ── 檔案架構：掃資料夾 ──
const fw = path.join(tmp, "fw");
for (const d of ["src/lib", "node_modules/pkg", ".git", ".collab", "css", "app", "big"]) mkdirSync(path.join(fw, d), { recursive: true });
writeFileSync(path.join(fw, "index.html"), '<link href="css/style.css"><script type="module" src="src/main.js"></script>');
writeFileSync(path.join(fw, "css", "style.css"), "@import './base.css';");
writeFileSync(path.join(fw, "css", "base.css"), "body{}");
writeFileSync(path.join(fw, "src", "main.js"), "import { a } from './lib';\nimport x from 'left-pad';");
writeFileSync(path.join(fw, "src", "lib", "index.js"), "export const a = 1;");
writeFileSync(path.join(fw, "app", "__init__.py"), "");
writeFileSync(path.join(fw, "app", "main.py"), "from .models import User\n");
writeFileSync(path.join(fw, "app", "models.py"), "class User: pass\n");
writeFileSync(path.join(fw, "node_modules", "pkg", "x.js"), "");
writeFileSync(path.join(fw, ".collab", "LOG.md"), "");
for (let i = 0; i < 12; i++) writeFileSync(path.join(fw, "big", `f${i}.txt`), "x");
try { symlinkSync(os.tmpdir(), path.join(fw, "link-out")); } catch {}
const tree = scanTree(fw, { perDir: 10 });
const ids = tree.nodes.map((n) => n.id);
ok(ids.includes("src/lib/index.js") && ids.includes("css/style.css") && ids.includes("app/models.py"), "資料夾和檔案都變成節點");
ok(!ids.some((x) => x.startsWith("node_modules") || x.startsWith(".git") || x.startsWith(".collab")), "不畫 node_modules、.git、.collab");
ok(!ids.includes("link-out"), "不跟著捷徑跑出資料夾");
const has = (a, b) => tree.edges.some(([x, y]) => x === a && y === b);
ok(has("index.html", "css/style.css") && has("index.html", "src/main.js"), "網頁引用的 CSS、JS 連起來");
ok(has("src/main.js", "src/lib/index.js"), "./lib 找到 lib/index.js");
ok(has("css/style.css", "css/base.css"), "CSS @import 連起來");
ok(has("app/main.py", "app/models.py"), "Python 相對 import 連起來");
ok(tree.edges.length === 5, `沒有多出來的線（${tree.edges.length} 條）`);
const more = tree.nodes.find((n) => n.more);
ok(more && more.parent === "big" && more.more === 2 && tree.truncated, "一個資料夾太多檔案時，多的收成「還有 N 個」");
ok(tree.files >= 8 && tree.dirs >= 5 && tree.nodes[0].id === "" && tree.nodes[0].dir, "根資料夾、檔案數、資料夾數都對");
const tiny = scanTree(fw, { maxNodes: 5 });
ok(tiny.nodes.filter((n) => !n.more).length <= 5 && tiny.truncated, "節點太多時會停，不會把整台電腦掃完");

// ── 儀表板：/api/tree、按鈕、報告裡附檔案架構 ──
const d = await startDashboard({ port: 0, lan: false, getState: () => ({ status: "running", turns: [], goal: "x" }), onStop() {}, onPause() {}, onNote() { return { ok: true }; }, getTree: () => scanTree(fw) });
const u = new URL(d.urls[0]);
const t1 = await fetch(`${u.origin}/api/tree?t=${u.searchParams.get("t")}`).then((r) => r.json());
ok(t1.ok && t1.tree.edges.length === 5, "儀表板的 /api/tree 回得出節點和引用");
ok((await fetch(`${u.origin}/api/tree?t=nope`)).status === 403, "沒有通行碼看不到檔案架構");
const page = await (await fetch(d.urls[0])).text();
d.close();
let syntaxOk = true;
for (const m of page.matchAll(/<script>([\s\S]*?)<\/script>/g)) { try { new Function(m[1]); } catch (e) { syntaxOk = false; console.log("  " + e.message); } }
ok(syntaxOk, "儀表板頁面的程式語法正確");
ok(page.includes('id="fm-open"') && page.includes('id="fmbox"') && page.indexOf('id="fmbox"') < page.indexOf('id="diffbox"'), "有「檔案架構」按鈕；差異視窗疊在節點圖上面");
ok(page.includes("emb-bot") && page.includes("mini-bot"), "儀表板認得自訂 AI 的小機器人");
const snap = buildSnapshot({ turns: [], docs: [] }, null, null, null, null, () => scanTree(fw));
ok(snap.tree && snap.tree.nodes.length === scanTree(fw).nodes.length, "離線報告、展示頁也帶著檔案架構");
for (const [k, v] of Object.entries({ FILEMAP_CSS, FILEMAP_HTML, FILEMAP_JS, CUSTOM_UI_CSS, CUSTOM_UI_HTML })) ok(!/[`]|\$\{/.test(v), `${k} 可以放進頁面樣板（沒有反引號）`);
try { new Function(customUiJs()); ok(true, "啟動頁的自訂 AI 程式語法正確"); } catch (e) { ok(false, "啟動頁的自訂 AI 程式語法正確：" + e.message); }

// ── 啟動頁：開頁就跑的那段，不能用到排在它後面才建立的東西 ──
// v0.18.0～v0.23.0 的「＋ 自訂 AI → 加入」沒反應：自訂 AI 的程式排在開頁就跑的 adapt() 後面，
// adapt() 叫到 aiEmb() 時 isCustomVal 還沒建立（Cannot access 'isCustomVal' before initialization），整頁的程式就停了。
{
  const uiEnv = { ...process.env, COLLAB_ACCOUNTS_DIR: path.join(tmp, "ui-home", "accounts") };
  const ui = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "ui", "--no-open", "--port", "7821"], { cwd: tmp, env: uiEnv, stdio: ["ignore", "pipe", "pipe"] });
  let uiOut = "";
  ui.stdout.on("data", (b) => (uiOut += b));
  ui.stderr.on("data", (b) => (uiOut += b));
  let url = null;
  for (let i = 0; i < 50 && !url; i++) {
    await new Promise((r) => setTimeout(r, 200));
    url = /http:\/\/127\.0\.0\.1:\d+\/\?t=[a-f0-9]+/.exec(uiOut)?.[0];
  }
  ok(!!url, "啟動頁開起來了");
  if (url) {
    const html = await (await fetch(url)).text();
    const START = /\nadapt\(\); drawDevmode\(\);/;
    const main = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => START.test(s)) || "";
    const at = main.search(START);
    const before = main.slice(0, Math.max(at, 0)), after = main.slice(Math.max(at, 0));
    // 排在「開頁就跑」後面才宣告的 const、let、function；前面的程式只要提到其中一個，開頁時就可能踩到還沒建立的 const
    const late = [...after.matchAll(/^(?:const|let|(?:async\s+)?function\*?)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
    const used = late.filter((n) => new RegExp("(^|[^\\w$.])" + n.replace(/\$/g, "\\$") + "(?![\\w$])").test(before));
    ok(at > 0 && !used.length, "啟動頁開頁就跑的程式沒有用到排在後面的東西" + (used.length ? "（" + used.join("、") + "）" : at > 0 ? "" : "（找不到 adapt(); drawDevmode();）"));
    ok(at > 0 && before.includes("const isCustomVal") && before.includes('$("cai-add").addEventListener'), "自訂 AI 的程式排在開頁就跑之前（「加入」按得動）");
    // 「加入」走的 API：加進去、列得出來、存到 agents.json，重開也還在
    const u = new URL(url), t = u.searchParams.get("t");
    const post = (body) => fetch(`${u.origin}/api/agent?t=${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
    const added = await post({ action: "add", spec: "PageBot=pagebot-cmd-xyz run" });
    const listed = await fetch(`${u.origin}/api/agents?t=${t}`).then((r) => r.json());
    ok(added.ok && listed.agents.some((x) => x.name === "PageBot" && x.command === "pagebot-cmd-xyz run" && x.found === false), "啟動頁的「加入」會登記自訂 AI，列表看得到（找不到指令會標出來）");
    ok(loadAgents(uiEnv).some((x) => x.name === "PageBot"), "啟動頁加的自訂 AI 存進 agents.json");
    const again = await post({ action: "add", spec: "PageBot=pagebot-cmd-xyz run" });
    ok(again.ok && loadAgents(uiEnv).filter((x) => x.name === "PageBot").length === 1, "同一位按兩次「加入」不會變兩位");
    await post({ action: "remove", name: "PageBot" });
  }
  ui.kill();
}
const demo = readFileSync(path.join(ROOT, "docs", "demo.html"), "utf8");
ok(demo.includes('"tree":{') && demo.includes('id="fm-open"'), "展示頁有檔案架構（改了介面記得 node scripts/build-pages.mjs）");

// ── 圖示和英文 ──
ok(ICON_EMOJI["🕸"] === "network" && ["network", "zoom-in", "zoom-out", "maximize"].every((k) => ICON_SVG[k]), "新圖示來自 Lucide（network、zoom-in、zoom-out、maximize）");
const tr = makeTr("en");
for (const zh of ["檔案架構", "只看改過的", "引用線", "這次新增", "最新一棒動到的", "拖節點、拖背景移動，滾輪縮放，點資料夾的 ▸ 收合", "＋ 自訂 AI", "把別的終端機 AI 加進來，例如 OpenCode、Aider", "工單從 stdin 送進去；指令裡寫 {prompt_file} 會換成存著工單的檔案。它要把結果印在終端機上。SoCollab 沒辦法限制它的權限，但每一棒做完照樣會檢查受保護的檔案。"]) ok(!/[一-龥]/.test(tr(zh)), `英文翻譯：${zh.slice(0, 20)} → ${tr(zh).slice(0, 40)}`);

// ── 更新紀錄：中文版和英文版每一版都要有，而且條數一樣、英文版是英文 ──
const sections = (f) => {
  const out = new Map();
  let cur = null;
  for (const line of readFileSync(path.join(ROOT, f), "utf8").split("\n")) {
    const m = /^## (v[\d.]+)\s*$/.exec(line);
    if (m) { cur = m[1]; out.set(cur, []); } else if (cur && /^\s*- /.test(line)) out.get(cur).push(line);
  }
  return out;
};
const zhLog = sections("CHANGELOG.md"), enLog = sections("CHANGELOG.en.md");
const pkgVer = "v" + JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).version;
ok([...zhLog.keys()].join() === [...enLog.keys()].join(), `更新紀錄中英文的版本一樣（${zhLog.size} 版）`);
ok(zhLog.has(pkgVer) && enLog.has(pkgVer), `目前版本 ${pkgVer} 中英文更新紀錄都有寫`);
const diffCount = [...zhLog].filter(([v, items]) => (enLog.get(v) || []).length !== items.length).map(([v]) => v);
ok(!diffCount.length, "每一版中英文的條數一樣" + (diffCount.length ? "（不一樣：" + diffCount.join("、") + "）" : ""));
const zhInEn = [...enLog].flatMap(([v, items]) => items.filter((l) => /[一-龥]/.test(l.replace(/粉圓體|粉圓|繁中/g, ""))).map(() => v));
ok(!zhInEn.length, "英文版更新紀錄的內容是英文" + (zhInEn.length ? "（有中文：" + [...new Set(zhInEn)].join("、") + "）" : ""));

rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n✖ ${failed} 項沒通過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
