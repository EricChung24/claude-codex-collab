// node collab.mjs browser install    裝瀏覽器檢查工具（會先問你）
// node collab.mjs browser check <網址或檔名>   馬上檢查一次（截圖存到 .collab/shots）

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { browserDir, checkSite, launchBrowser, loadPlaywright, siteSummary } from "./sitecheck.mjs";

const isWin = process.platform === "win32";

function run(cmd, args, cwd) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, stdio: "inherit", shell: isWin });
    child.on("error", (e) => resolve({ code: null, error: e.message }));
    child.on("close", (code) => resolve({ code }));
  });
}

export async function runBrowserCli(args, { workspace }) {
  const sub = args[0];
  if (sub === "install") return install(args.includes("--yes") || args.includes("-y"));
  if (sub === "check" && args[1]) return check(args[1], workspace);
  if (sub === "status" || !sub) return status(workspace);
  console.error(sub === "check" ? "要寫檢查哪個網址或檔案，例如：node collab.mjs browser check http://localhost:5173" : `不認得「${sub}」。`);
  console.error("用法：node collab.mjs browser install [--yes] | browser check <網址或檔名> [-w <資料夾>] | browser status（說明：node collab.mjs browser --help）");
  return 2;
}

async function status(workspace) {
  const found = await loadPlaywright({ workspace });
  if (!found) {
    console.log("還沒裝瀏覽器檢查工具（Playwright）。要裝：node collab.mjs browser install");
    return 1;
  }
  console.log(`找到 Playwright：${found.from}`);
  const { browser, name, errors } = await launchBrowser(found.pw);
  if (browser) {
    console.log(`✓ 可以開瀏覽器（${name}）`);
    await browser.close();
    return 0;
  }
  console.log(`✖ 開不了瀏覽器：\n  ${errors.join("\n  ")}\n要裝 Chromium：node collab.mjs browser install`);
  return 1;
}

async function install(yes) {
  const dir = browserDir();
  console.log("要裝瀏覽器檢查工具（Playwright）和一個給它用的 Chromium：");
  console.log(`  放在：${dir}`);
  console.log("  大小：大約 150–300 MB（會從網路下載）");
  console.log("  用途：每次實作完，自動打開網頁截圖、記下錯誤。只看不動，不會幫你登入或送出表單。");
  if (!yes) {
    if (!process.stdin.isTTY) {
      console.log("要確定才會裝：加上 --yes 再執行一次，例如 node collab.mjs browser install --yes");
      return 2;
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const ans = (await rl.question("確定要裝嗎？(y/N) ")).trim().toLowerCase();
    rl.close();
    if (ans !== "y" && ans !== "yes") {
      console.log("沒有裝。");
      return 1;
    }
  }
  mkdirSync(dir, { recursive: true });
  if (!existsSync(path.join(dir, "package.json"))) writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "collab-browser", private: true }, null, 2));
  const npm = isWin ? "npm.cmd" : "npm";
  const npx = isWin ? "npx.cmd" : "npx";
  console.log("\n① 安裝 Playwright…");
  let r = await run(npm, ["install", "--no-audit", "--no-fund", "playwright@1"], dir);
  if (r.code !== 0) {
    console.log(`✖ npm install 沒成功${r.error ? `：${r.error}` : `（結束碼 ${r.code}）`}。請確認網路，或在 ${dir} 手動執行 npm install playwright`);
    return 1;
  }
  console.log("\n② 下載 Chromium…");
  r = await run(npx, ["playwright", "install", "chromium"], dir);
  if (r.code !== 0) {
    console.log("⚠ Chromium 沒下載成功。如果電腦上有 Chrome 或 Edge，還是可以直接用它們。");
  }
  console.log("\n③ 試開一次…");
  return status(process.cwd());
}

async function check(target, workspace) {
  const found = await loadPlaywright({ workspace });
  if (!found) {
    console.log("還沒裝瀏覽器檢查工具（Playwright）。要裝：node collab.mjs browser install");
    return 1;
  }
  const shotFile = path.join(workspace, ".collab", "shots", `check-${Date.now()}.jpg`);
  const r = await checkSite({ pw: found.pw, target, workspace, shotFile });
  console.log(siteSummary(r));
  if (r.shot) console.log(`截圖：${shotFile}`);
  return r.ok ? 0 : 1;
}
