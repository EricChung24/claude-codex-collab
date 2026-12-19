// 產生 GitHub Pages：介紹頁 docs/index.html（中文）、docs/en.html（英文），
// 儀表板展示 docs/demo.html（中文）、docs/demo-en.html（英文），docs/launcher.html（啟動頁預覽）
// 做法：在暫存資料夾用測試用的假 AI 真的跑一次（中途插一句話），
// 拿它自動存下的報告，打開時自動重播；PDF 結案報告和粉圓體（只留用到的字）也一起放進 docs/。
// 不連任何外部網站，也不含你的路徑或帳號。
//
//   node scripts/build-pages.mjs
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadFont } from "../lib/ttf.mjs";
import { landingHtml } from "../lib/landing.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = mkdtempSync(path.join(os.tmpdir(), "collab-pages-"));
const HOME_RE = [tmp, os.homedir()];

// 每種語言的展示內容：英文版整個用英文跑一次（不是把中文翻過去），所以英文頁沒有中文
const DEMO = {
  zh: {
    file: "demo.html", pdf: "report.pdf", port: 7799,
    goal: "做一個顯示今天日期的 hello 網頁",
    note: "標題請用「你好！」，字放大一點",
    ask: "現在做到哪裡了？",
    prd: ["# Hello 網頁 PRD", "", "## 1. 目標", "做一個打開就能看到**今天日期**的小網頁，手機和電腦都好看。", "", "## 2. 使用者", "| 角色 | 想做的事 | 優先 |", "| --- | --- | :---: |", "| 訪客 | 看今天是幾月幾號 | 高 |", "| 自己 | 練習寫網頁 | 中 |", "", "## 3. 功能", "- [x] 頁面標題", "- [ ] 顯示今天的日期（例如 `2026/12/16 星期三`）", "- [ ] 簡單的樣式", "  - 深色背景", "  - 字要大", "", "## 4. 流程", "```mermaid", "flowchart LR", "  A[打開網頁] --> B{有 JavaScript?}", "  B -- 有 --> C[顯示今天日期]", "  B -- 沒有 --> D[顯示提示文字]", "```", "", "> 不做：登入、後端、存資料。", ""],
  },
  en: {
    file: "demo-en.html", pdf: "report-en.pdf", port: 7797,
    goal: "Build a hello web page that shows today's date",
    note: "Make the title say \"Hello!\" and a bit bigger",
    ask: "Where are we now?",
    prd: ["# Hello page PRD", "", "## 1. Goal", "A small page that shows **today's date** as soon as it opens, and looks good on phones and computers.", "", "## 2. Users", "| Role | Wants to | Priority |", "| --- | --- | :---: |", "| Visitor | See today's date | High |", "| Me | Practice building a page | Medium |", "", "## 3. Features", "- [x] Page title", "- [ ] Show today's date (for example `Wed, Dec 16 2026`)", "- [ ] Simple styling", "  - Dark background", "  - Large text", "", "## 4. Flow", "```mermaid", "flowchart LR", "  A[Open the page] --> B{JavaScript on?}", "  B -- yes --> C[Show today's date]", "  B -- no --> D[Show a hint]", "```", "", "> Out of scope: sign-in, back end, saving data.", ""],
  },
};

// 展示「分支圖」：先把展示用的資料夾變成一個小小的 git 專案（兩條分支、一次合併、兩個 tag），
// 作者和時間都固定，不含任何人的名字或信箱
const GIT_DEMO = {
  zh: [["main", "建立專案"], ["tag", "v0.1"], ["main", "加上使用說明"], ["branch", "feature/date"], ["feature/date", "日期改成本地時間"], ["main", "修正標題錯字"], ["feature/date", "加上日期的測試"], ["merge", "feature/date", "合併 feature/date"], ["tag", "v0.2"], ["branch", "fix/style"], ["fix/style", "深色背景試做"], ["main", "調整字體大小"]],
  en: [["main", "Start the project"], ["tag", "v0.1"], ["main", "Add a how-to"], ["branch", "feature/date"], ["feature/date", "Use local time for the date"], ["main", "Fix a typo in the title"], ["feature/date", "Add date tests"], ["merge", "feature/date", "Merge feature/date"], ["tag", "v0.2"], ["branch", "fix/style"], ["fix/style", "Try a dark background"], ["main", "Bigger heading"]],
};
function seedGit(ws, lang) {
  let t = Date.UTC(2026, 11, 14, 2, 0, 0) / 1000, k = 0;
  const env = { ...process.env, GIT_AUTHOR_NAME: "Demo", GIT_AUTHOR_EMAIL: "demo@example.invalid", GIT_COMMITTER_NAME: "Demo", GIT_COMMITTER_EMAIL: "demo@example.invalid", GIT_CONFIG_NOSYSTEM: "1", HOME: tmp };
  const git = (...a) => {
    const r = spawnSync("git", ["-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false", "-c", "init.defaultBranch=main", ...a], { cwd: ws, env: { ...env, GIT_AUTHOR_DATE: t + " +0800", GIT_COMMITTER_DATE: t + " +0800" }, encoding: "utf8" });
    if (r.status !== 0) throw new Error("git " + a.join(" ") + ": " + r.stderr);
  };
  try { git("init", "-q"); } catch { console.warn("沒有 git：展示頁的分支圖會是空的"); return; }
  writeFileSync(path.join(ws, ".gitignore"), ".collab/\n", "utf8");
  let on = "main";
  for (const step of GIT_DEMO[lang]) {
    t += 3600 * 5;
    if (step[0] === "tag") { git("tag", step[1]); continue; }
    if (step[0] === "branch") { git("branch", step[1]); continue; }
    if (step[0] === "merge") { if (on !== "main") git("checkout", "-q", "main"); on = "main"; git("merge", "-q", "--no-ff", step[1], "-m", step[2]); continue; }
    if (on !== step[0]) git("checkout", "-q", step[0]);
    on = step[0];
    const file = ["README.md", "docs/how-to.md", "src/date.js", "src/page.js", "tests/date.test.js", "src/theme.css", "src/page.js"][k++ % 7];
    mkdirSync(path.dirname(path.join(ws, file)), { recursive: true });
    appendFileSync(path.join(ws, file), (file.endsWith(".js") ? "// " : file.endsWith(".css") ? "/* " : file.endsWith(".html") ? "<!-- " : "- ") + step[1] + (file.endsWith(".css") ? " */" : file.endsWith(".html") ? " -->" : "") + "\n", "utf8");
    git("add", "-A");
    git("commit", "-q", "-m", step[1]);
  }
  if (on !== "main") git("checkout", "-q", "main");
}

// 展示用的 skill（自己寫的小例子）：專案裡放一個 date-format，再放一個假的「來源」讓規劃者建議安裝 release-notes
function seedSkills(ws, lang) {
  const zh = lang !== "en";
  const sk = path.join(ws, ".claude", "skills", "date-format");
  mkdirSync(sk, { recursive: true });
  writeFileSync(path.join(sk, "SKILL.md"), zh
    ? "---\nname: date-format\ndescription: 在網頁上顯示日期時用：統一用「2026 年 12 月 19 日（星期六）」這種格式，跟著使用者的語言。\n---\n\n# 日期格式\n\n1. 用 Intl.DateTimeFormat，不要自己拼字串。\n2. 中文頁面用 zh-TW，英文用 en-US。\n3. 寫一個小測試確認星期幾對。\n"
    : "---\nname: date-format\ndescription: Use when a page shows a date: always a format like \"Saturday, December 19, 2026\", following the user's language.\n---\n\n# Date format\n\n1. Use Intl.DateTimeFormat instead of building strings.\n2. zh-TW for Chinese pages, en-US for English.\n3. Add a small test that checks the weekday.\n", "utf8");
  const src = path.join(tmp, "skill-source-" + lang);
  const rn = path.join(src, "skills", "release-notes");
  mkdirSync(path.join(rn, "scripts"), { recursive: true });
  writeFileSync(path.join(rn, "SKILL.md"), zh
    ? "---\nname: release-notes\ndescription: 結案時整理這次改了什麼，寫成條列的更新紀錄（中英文各一份）。\n---\n\n# 更新紀錄\n\n看這次的提交和任務清單，每項一行，先寫使用者看得到的改變。\n"
    : "---\nname: release-notes\ndescription: At close-out, write up what changed as a bulleted changelog (one in each language).\n---\n\n# Release notes\n\nRead this run's commits and task list; one line per item, user-visible changes first.\n", "utf8");
  writeFileSync(path.join(rn, "scripts", "collect.sh"), "#!/bin/sh\ngit log --oneline -20\n", "utf8");
  writeFileSync(path.join(src, "LICENSE"), "MIT License (demo)\n", "utf8");
  return src;
}

// 展示用的測試：package.json 的 test 檢查 index.html 有沒有標題和今天日期（第一輪沒日期會沒過，第二輪才過）
function seedTests(ws, lang) {
  const zh = lang !== "en";
  writeFileSync(path.join(ws, "package.json"), JSON.stringify({ name: "hello-date", private: true, scripts: { test: "node check-date.mjs" } }, null, 2) + "\n", "utf8");
  writeFileSync(path.join(ws, "check-date.mjs"), `import { existsSync, readFileSync } from "node:fs";
const html = existsSync("index.html") ? readFileSync("index.html", "utf8") : "";
const checks = [[/<h1>/.test(html), ${JSON.stringify(zh ? "有標題" : "has a title")}], [/toLocaleDateString|Intl\\.DateTimeFormat/.test(html), ${JSON.stringify(zh ? "顯示今天日期" : "shows today's date")}]];
for (const [ok, what] of checks) console.log((ok ? "✓ " : "✗ ") + what);
process.exit(checks.every(([ok]) => ok) ? 0 : 1);
`, "utf8");
}

async function runDemo(lang) {
  const d = DEMO[lang];
  const ws = path.join(tmp, "demo-" + lang);
  mkdirSync(path.join(ws, ".collab"), { recursive: true });
  // 展示「文件」視窗：放一份小小的 PRD（有表格、清單、流程圖）
  writeFileSync(path.join(ws, ".collab", "PRD.md"), d.prd.join("\n"), "utf8");
  seedGit(ws, lang);
  const skillSrc = seedSkills(ws, lang);
  seedTests(ws, lang);
  // 展示：Claude、Codex、Gemini 各分 1 個子代理；第 6 棒 Codex「沒額度」，自動換 Claude 接手
  const child = spawn(process.execPath, [path.join(root, "collab.mjs"), "--mock", "--no-open", "--auto-close", "--auto-switch", "--learn", "--skills", "--guard", "--lang", lang, "--claude-workers", "1", "--codex-workers", "1", "--gemini-workers", "1", "--port", String(d.port), "-w", ws, d.goal], {
    cwd: tmp,
    env: { ...process.env, SOCOLLAB_LANG: lang, COLLAB_MOCK_DELAY: "600", COLLAB_MOCK_QUOTA: "Codex:6", COLLAB_DASH_LINGER_MS: "0", COLLAB_WORKER_DIR: path.join(tmp, "workers-" + lang), COLLAB_TEST_SKILL_SOURCE: skillSrc, NO_COLOR: "1" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  // 跑到一半問 PM 一句，讓展示頁看得到 PM 對話框
  let out = "";
  child.stdout.on("data", (b) => (out += b));
  setTimeout(async () => {
    const m = /http:\/\/127\.0\.0\.1:(\d+)\/\?t=([a-f0-9]+)/.exec(out);
    if (!m) return;
    try {
      await fetch(`http://127.0.0.1:${m[1]}/api/pm?t=${m[2]}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: d.ask }) });
    } catch {}
  }, 7000);
  // 第 4 棒（Codex 第一次實作）開始前插一句話，讓展示頁看得到「插話」
  setTimeout(() => writeFileSync(path.join(ws, ".collab", "NOTE.txt"), d.note, "utf8"), 4500);
  const code = await new Promise((r) => child.on("exit", r));
  if (code !== 0) {
    console.error(`展示用的執行沒有通過（${lang}，結束碼 ${code}）`);
    process.exit(1);
  }
  const dir = path.join(ws, ".collab", "reports");
  const report = readdirSync(dir).filter((f) => f.endsWith(".html")).sort().at(-1);
  let html = readFileSync(path.join(dir, report), "utf8");
  // 結案訊息裡有「成果在：資料夾」：展示頁換成相對路徑
  html = html.split(JSON.stringify(ws).slice(1, -1)).join("./demo").split(ws).join("./demo");
  if (HOME_RE.some((x) => html.includes(x))) {
    console.error("報告裡出現了本機路徑，不輸出");
    process.exit(1);
  }
  const pdf = readdirSync(dir).filter((f) => f.endsWith(".pdf")).sort().at(-1);
  if (!pdf) {
    console.error("沒有產生 PDF 報告");
    process.exit(1);
  }
  const pdfBuf = readFileSync(path.join(dir, pdf));
  if (HOME_RE.some((x) => pdfBuf.includes(Buffer.from(x)))) console.warn("注意：PDF 裡可能有本機路徑（文字是壓縮過的，這裡只能粗略檢查）");
  return { html, pdfBuf };
}

// 中文頁和英文頁互相切換：🌐 按鈕換語言時，直接換到另一個語言跑出來的展示頁
function langSwitch(me) {
  const other = me === "zh" ? DEMO.en.file : DEMO.zh.file;
  const head = "<script>(function(){try{var l=localStorage.getItem(\"socollab.lang\");" +
    (me === "zh" ? "if(!l&&/^en/i.test(navigator.language||\"\"))l=\"en\";" : "") +
    "if(l&&l.indexOf(\"" + me + "\")!==0)location.replace(\"" + other + "\"+location.hash);}catch(e){}})();</script>";
  const tail = "<script>(function(){var prev=window.__LANG_SAVE__;window.__LANG_SAVE__=function(l){try{if(prev)prev(l);}catch(e){}if(String(l).indexOf(\"" + me + "\")!==0)location.replace(\"" + other + "\"+location.hash);};})();</script>";
  return { head, tail };
}

mkdirSync(path.join(root, "docs"), { recursive: true });
const pages = {};
for (const lang of ["zh", "en"]) {
  const { html: raw, pdfBuf } = await runDemo(lang);
  const sw = langSwitch(lang);
  let html = raw
    .replace("<title>SoCollab 儀表板</title>", lang === "en" ? "<title>SoCollab dashboard · demo</title>" : "<title>SoCollab 儀表板 · 展示</title>")
    .replace("<head>", "<head>\n" + sw.head)
    .replace("<script>\n", "<script>\nwindow.__AUTOPLAY__ = true;\n")
    .replace(/<\/body>(?![\s\S]*<\/body>)/, sw.tail + "\n</body>");
  if (lang === "en") html = html.replace(/<html lang="zh-Hant">/, '<html lang="en">').split('fetch("report.pdf"').join('fetch("' + DEMO.en.pdf + '"');
  writeFileSync(path.join(root, "docs", DEMO[lang].file), html, "utf8");
  writeFileSync(path.join(root, "docs", DEMO[lang].pdf), pdfBuf);
  pages[lang] = html;
  console.log(`完成：docs/${DEMO[lang].file}（${Math.round(html.length / 1024)} KB），docs/${DEMO[lang].pdf}（${Math.round(pdfBuf.length / 1024)} KB）`);
}
writeFileSync(path.join(root, "docs", ".nojekyll"), "", "utf8");

// 啟動頁預覽：真的開一次啟動頁，把它讀到的資料（範本、模型、帳號）存下來，
// 展示頁用這些資料畫出來；按「開始」只會說明這是展示版，不會真的執行
async function launcherPreview() {
  const home = path.join(tmp, "home");
  mkdirSync(home, { recursive: true });
  const child = spawn(process.execPath, [path.join(root, "collab.mjs"), "ui", "--no-open", "--port", "7796"], {
    cwd: tmp,
    env: { ...process.env, HOME: home, USERPROFILE: home, NO_COLOR: "1", PATH: path.dirname(process.execPath) },
    stdio: ["ignore", "pipe", "inherit"],
  });
  let out = "";
  child.stdout.on("data", (b) => (out += b));
  let m = null;
  for (let i = 0; i < 100 && !m; i++) { await new Promise((r) => setTimeout(r, 100)); m = /http:\/\/127\.0\.0\.1:(\d+)\/\?t=([a-f0-9]+)/.exec(out); }
  if (!m) { child.kill(); throw new Error("啟動頁沒有開起來"); }
  const base = `http://127.0.0.1:${m[1]}`;
  const t = m[2];
  const get = async (p, q = "") => (await fetch(`${base}${p}?t=${t}${q}`)).text();
  let page = await get("/");
  const ws = path.join(home, "SoCollab", "my-project");
  const data = {
    "/api/info": await get("/api/info", "&w=" + encodeURIComponent(ws)),
    "/api/models": await get("/api/models"),
    "/api/accounts": await get("/api/accounts"),
    "/api/wsprefs": await get("/api/wsprefs", "&w=" + encodeURIComponent(ws)),
    "/api/wscheck": await get("/api/wscheck", "&w=" + encodeURIComponent(ws)),
    "/api/recent": await get("/api/recent"),
    "/api/newws": await get("/api/newws"),
  };
  child.kill();
  // 本機路徑換成示意路徑
  const scrub = (x) => [tmp, home, os.homedir()].reduce((acc, p) => acc.split(JSON.stringify(p).slice(1, -1)).join("~").split(p).join("~"), x);
  for (const k in data) data[k] = scrub(data[k]);
  page = scrub(page).split(t).join("demo");
  const shim = "<script>(function(){var D=" + JSON.stringify(data).replace(/</g, "\\u003c") + ";" +
    "var real=window.fetch;window.__DEMO__=true;" +
    "window.fetch=function(u,o){var p=String(u).split(\"?\")[0];var m=(o&&o.method||\"GET\").toUpperCase();" +
    "if(p.indexOf(\"/api/\")!==0)return real.apply(this,arguments);" +
    "var body=m===\"GET\"?(D[p]||(p===\"/api/dirs\"?'{\"path\":\"~\",\"dirs\":[]}':\"{}\")):JSON.stringify({ok:false,error:document.documentElement.lang===\"en\"||/^en/.test(localStorage.getItem(\"socollab.lang\")||\"\")?\"This is a preview: nothing really runs here. On your own computer, run: node collab.mjs ui\":\"這是展示版，不會真的執行。請在自己的電腦用：node collab.mjs ui\"});" +
    "return Promise.resolve(new Response(body,{status:200,headers:{\"content-type\":\"application/json\"}}));};})();</script>";
  page = page.replace("<head>", "<head>\n" + shim).replace(/<title>[^<]*<\/title>/, "<title>SoCollab 啟動頁 · 展示</title>");
  if (HOME_RE.some((x) => page.includes(x))) throw new Error("啟動頁預覽裡出現了本機路徑");
  writeFileSync(path.join(root, "docs", "launcher.html"), page, "utf8");
  console.log(`完成：docs/launcher.html（${Math.round(page.length / 1024)} KB）`);
  return page;
}
const launcher = await launcherPreview();

// 介紹頁：首屏嵌著上面的儀表板展示
const version = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")).version;
const landing = {};
for (const [lang, file] of [["zh", "index.html"], ["en", "en.html"]]) {
  landing[lang] = landingHtml(lang, version);
  writeFileSync(path.join(root, "docs", file), landing[lang], "utf8");
  console.log(`完成：docs/${file}（介紹頁，${Math.round(landing[lang].length / 1024)} KB）`);
}

// 粉圓體：只留展示頁用到的字（整套 4.6 MB → 幾百 KB）
const font = loadFont(readFileSync(path.join(root, "fonts", "Huninn-Regular.ttf")), "Huninn-Regular.ttf");
const cps = new Set([..."0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ .,:;!?()[]{}'\"-_/+=*&%#@<>|~`$^，。、：；！？（）「」『』《》〈〉…—．・　％＋＝／"].map((c) => c.codePointAt(0)));
for (const h of [pages.zh, pages.en, launcher, landing.zh, landing.en]) for (const ch of h) cps.add(ch.codePointAt(0));
mkdirSync(path.join(root, "docs", "font"), { recursive: true });
const sub = font.webSubset([...cps]);
writeFileSync(path.join(root, "docs", "font", "huninn.ttf"), sub);
writeFileSync(path.join(root, "docs", "font", "OFL.txt"), readFileSync(path.join(root, "fonts", "OFL.txt")));
console.log(`字型：docs/font/huninn.ttf（${Math.round(sub.length / 1024)} KB）`);
// 英文字和數字的字型：Space Grotesk 整個檔案照搬（保留字距微調），JetBrains Mono 只留拉丁字母和數字
for (const [web, file] of [["sg-400.ttf", "SpaceGrotesk-Regular.ttf"], ["sg-500.ttf", "SpaceGrotesk-Medium.ttf"], ["sg-700.ttf", "SpaceGrotesk-Bold.ttf"]]) writeFileSync(path.join(root, "docs", "font", web), readFileSync(path.join(root, "fonts", file)));
const latin = [];
for (let c = 0x20; c <= 0x24f; c++) latin.push(c);
for (let c = 0x2000; c <= 0x21ff; c++) latin.push(c);
for (const [web, file] of [["jbm-400.ttf", "JetBrainsMono-Regular.ttf"], ["jbm-600.ttf", "JetBrainsMono-SemiBold.ttf"]]) {
  const f = loadFont(readFileSync(path.join(root, "fonts", file)), file);
  writeFileSync(path.join(root, "docs", "font", web), f.webSubset(latin));
}
writeFileSync(path.join(root, "docs", "font", "OFL-SpaceGrotesk.txt"), readFileSync(path.join(root, "fonts", "OFL-SpaceGrotesk.txt")));
writeFileSync(path.join(root, "docs", "font", "OFL-JetBrainsMono.txt"), readFileSync(path.join(root, "fonts", "OFL-JetBrainsMono.txt")));
rmSync(tmp, { recursive: true, force: true });
