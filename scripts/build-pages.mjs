// 產生 GitHub Pages 用的展示頁：docs/index.html
// 做法：在暫存資料夾用測試用的假 AI 真的跑一次（中途插一句話），
// 拿它自動存下的報告，打開時自動重播；PDF 結案報告和粉圓體（只留用到的字）也一起放進 docs/。
// 不連任何外部網站，也不含你的路徑或帳號。
//
//   node scripts/build-pages.mjs
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadFont } from "../lib/ttf.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = mkdtempSync(path.join(os.tmpdir(), "collab-pages-"));
const ws = path.join(tmp, "demo");
mkdirSync(path.join(ws, ".collab"), { recursive: true });
// 展示「文件」視窗：放一份小小的 PRD（有表格、清單、流程圖），按右上角「📄 文件」就看得到排好版的樣子
writeFileSync(path.join(ws, ".collab", "PRD.md"), [
  "# Hello 網頁 PRD",
  "",
  "## 1. 目標",
  "做一個打開就能看到**今天日期**的小網頁，手機和電腦都好看。",
  "",
  "## 2. 使用者",
  "| 角色 | 想做的事 | 優先 |",
  "| --- | --- | :---: |",
  "| 訪客 | 看今天是幾月幾號 | 高 |",
  "| 自己 | 練習寫網頁 | 中 |",
  "",
  "## 3. 功能",
  "- [x] 頁面標題",
  "- [ ] 顯示今天的日期（例如 `2026/12/16 星期三`）",
  "- [ ] 簡單的樣式",
  "  - 深色背景",
  "  - 字要大",
  "",
  "## 4. 流程",
  "```mermaid",
  "flowchart LR",
  "  A[打開網頁] --> B{有 JavaScript?}",
  "  B -- 有 --> C[顯示今天日期]",
  "  B -- 沒有 --> D[顯示提示文字]",
  "```",
  "",
  "> 不做：登入、後端、存資料。",
  "",
].join("\n"), "utf8");

// 展示：Claude、Codex、Gemini 各分 1 個子代理；第 6 棒 Codex「沒額度」，自動換 Claude 接手（右邊的小雲變成第二隻小章魚）
const child = spawn(process.execPath, [path.join(root, "collab.mjs"), "--mock", "--no-open", "--auto-close", "--auto-switch", "--claude-workers", "1", "--codex-workers", "1", "--gemini-workers", "1", "--port", "7799", "-w", ws, "做一個顯示今天日期的 hello 網頁"], {
  cwd: tmp,
  env: { ...process.env, COLLAB_MOCK_DELAY: "600", COLLAB_MOCK_QUOTA: "Codex:6", COLLAB_DASH_LINGER_MS: "0", COLLAB_WORKER_DIR: path.join(tmp, "workers"), NO_COLOR: "1" },
  stdio: ["ignore", "pipe", "inherit"],
});
// 跑到一半問 PM 一句，讓展示頁看得到 PM 對話框
let out = "";
child.stdout.on("data", (b) => (out += b));
setTimeout(async () => {
  const m = /http:\/\/127\.0\.0\.1:(\d+)\/\?t=([a-f0-9]+)/.exec(out);
  if (!m) return;
  try {
    await fetch(`http://127.0.0.1:${m[1]}/api/pm?t=${m[2]}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "現在做到哪裡了？" }) });
  } catch {}
}, 7000);
// 第 4 棒（Codex 第一次實作）開始前插一句話，讓展示頁看得到「插話」
setTimeout(() => writeFileSync(path.join(ws, ".collab", "NOTE.txt"), "標題請用「你好！」，字放大一點", "utf8"), 4500);
const code = await new Promise((r) => child.on("exit", r));
if (code !== 0) {
  console.error(`展示用的執行沒有通過（結束碼 ${code}）`);
  process.exit(1);
}
const dir = path.join(ws, ".collab", "reports");
const report = readdirSync(dir).filter((f) => f.endsWith(".html")).sort().at(-1);
let html = readFileSync(path.join(dir, report), "utf8");
// 結案訊息裡有「成果在：資料夾」：展示頁換成相對路徑
html = html.split(JSON.stringify(ws).slice(1, -1)).join("./demo").split(ws).join("./demo");
if (html.includes(tmp) || html.includes(os.homedir())) {
  console.error("報告裡出現了本機路徑，不輸出");
  process.exit(1);
}
html = html
  .replace("<title>SoCollab 儀表板</title>", "<title>SoCollab 儀表板 · 展示</title>")
  .replace("<script>\n", "<script>\nwindow.__AUTOPLAY__ = true;\n");
mkdirSync(path.join(root, "docs"), { recursive: true });
writeFileSync(path.join(root, "docs", "index.html"), html, "utf8");
writeFileSync(path.join(root, "docs", ".nojekyll"), "", "utf8");
// PDF 結案報告：展示頁的「下載報告（PDF）」用
const pdf = readdirSync(dir).filter((f) => f.endsWith(".pdf")).sort().at(-1);
if (!pdf) {
  console.error("沒有產生 PDF 報告");
  process.exit(1);
}
const pdfBuf = readFileSync(path.join(dir, pdf));
if (pdfBuf.includes(Buffer.from(tmp)) || pdfBuf.includes(Buffer.from(os.homedir()))) console.warn("注意：PDF 裡可能有本機路徑（文字是壓縮過的，這裡只能粗略檢查）");
writeFileSync(path.join(root, "docs", "report.pdf"), pdfBuf);
// 粉圓體：只留展示頁用到的字（整套 4.6 MB → 幾百 KB）
const font = loadFont(readFileSync(path.join(root, "fonts", "Huninn-Regular.ttf")), "Huninn-Regular.ttf");
const cps = new Set([..."0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ .,:;!?()[]{}'\"-_/+=*&%#@<>|~`$^，。、：；！？（）「」『』《》〈〉…—．・　％＋＝／"].map((c) => c.codePointAt(0)));
for (const ch of html) cps.add(ch.codePointAt(0));
mkdirSync(path.join(root, "docs", "font"), { recursive: true });
const sub = font.webSubset([...cps]);
writeFileSync(path.join(root, "docs", "font", "huninn.ttf"), sub);
writeFileSync(path.join(root, "docs", "font", "OFL.txt"), readFileSync(path.join(root, "fonts", "OFL.txt")));
console.log(`PDF：docs/report.pdf（${Math.round(pdfBuf.length / 1024)} KB），字型：docs/font/huninn.ttf（${Math.round(sub.length / 1024)} KB）`);
rmSync(tmp, { recursive: true, force: true });
console.log(`完成：docs/index.html（${Math.round(html.length / 1024)} KB）`);
