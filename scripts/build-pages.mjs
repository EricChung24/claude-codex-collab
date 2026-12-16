// 產生 GitHub Pages 用的展示頁：docs/index.html
// 做法：在暫存資料夾用 --mock 真的跑一次（中途插一句話），
// 拿它自動存下的報告，打開時自動重播。不連任何外部網站，也不含你的路徑或帳號。
//
//   node scripts/build-pages.mjs
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = mkdtempSync(path.join(os.tmpdir(), "collab-pages-"));
const ws = path.join(tmp, "demo");
mkdirSync(path.join(ws, ".collab"), { recursive: true });

// 展示：子代理分 3 個分身；第 6 棒 Codex「沒額度」，自動換 Claude 接手（右邊的小雲變成第二隻小章魚）
const child = spawn(process.execPath, [path.join(root, "collab.mjs"), "--mock", "--no-open", "--auto-close", "--auto-switch", "--workers", "3", "--port", "7799", "-w", ws, "做一個顯示今天日期的 hello 網頁"], {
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
  console.error(`模擬執行沒有通過（結束碼 ${code}）`);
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
  .replace("<title>Claude × Codex 協作儀表板</title>", "<title>Claude × Codex 協作儀表板 · 展示</title>")
  .replace("<script>\n", "<script>\nwindow.__AUTOPLAY__ = true;\n");
mkdirSync(path.join(root, "docs"), { recursive: true });
writeFileSync(path.join(root, "docs", "index.html"), html, "utf8");
writeFileSync(path.join(root, "docs", ".nojekyll"), "", "utf8");
rmSync(tmp, { recursive: true, force: true });
console.log(`完成：docs/index.html（${Math.round(html.length / 1024)} KB）`);
