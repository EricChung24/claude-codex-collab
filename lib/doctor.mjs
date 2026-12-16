// ── 健檢（doctor）──────────────────────────────────────────
// 比喻：出門前檢查鑰匙、錢包、手機。正式跑之前，先確認兩位 AI 都「到班、有登入」。
// 每一項顯示 ✔ / ⚠ / ✖，有問題就用白話說怎麼修。這個指令不花任何額度。

import { spawn } from "node:child_process";
import net from "node:net";
import { existsSync, mkdtempSync, rmSync, statfsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { resolveLauncher, spawnPlan } from "./launch.mjs";

const isWin = process.platform === "win32";

function runCmd(bin, args, { timeoutMs = 20000, stripKeys = false, extraEnv = null } = {}) {
  return new Promise((resolve) => {
    const env = { ...process.env, ...(extraEnv ?? {}) };
    if (stripKeys) {
      for (const k of ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "OPENAI_API_KEY", "CODEX_API_KEY"]) delete env[k];
    }
    const plan = spawnPlan(bin, args);
    let child;
    try {
      child = spawn(plan.cmd, plan.args, { shell: plan.shell, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    } catch (err) {
      return resolve({ code: -1, stdout: "", stderr: String(err), notFound: true });
    }
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr: stderr + String(err), notFound: true });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const notFound = /ENOENT|is not recognized|不是內部或外部命令|command not found/i.test(stderr) || (isWin && code === 9009);
      resolve({ code, stdout: stdout.trim(), stderr: stderr.trim(), notFound });
    });
  });
}

function portFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once("error", () => resolve(false));
    srv.once("listening", () => srv.close(() => resolve(true)));
    srv.listen(port, "127.0.0.1");
  });
}

export async function runDoctor({ claudeBin, codexBin, port, color, workspace, accounts = null }) {
  // accounts：{ claude: { name, env }, codex: { name, env } }，用哪個帳號就檢查哪個帳號的登入
  const acc = (a) => accounts?.[a] ?? { name: "default", env: {} };
  const accLabel = (a) => (acc(a).name === "default" ? "" : `（帳號：${acc(a).name}）`);
  const c = color;
  const results = [];
  const add = (level, title, detail = "", fix = "") => {
    results.push({ level, title, detail, fix });
    const icon = level === "ok" ? c("\x1b[32m", "✔") : level === "warn" ? c("\x1b[33m", "⚠") : c("\x1b[31m", "✖");
    console.log(`${icon} ${title}${detail ? c("\x1b[2m", `　${detail}`) : ""}`);
    if (fix) for (const line of fix.split("\n")) console.log(c("\x1b[2m", `    → ${line}`));
  };

  console.log(c("\x1b[1m", "\nClaude × Codex 協作：健檢\n"));

  // 1. Node
  const major = Number(process.versions.node.split(".")[0]);
  if (major >= 20) add("ok", `Node.js ${process.versions.node}`);
  else add("bad", `Node.js ${process.versions.node} 太舊`, "需要 20 版以上", "到 https://nodejs.org 下載 LTS 版，或執行 winget install OpenJS.NodeJS.LTS，裝完重開 PowerShell");

  // 2. PowerShell 指令碼執行原則（只影響你自己在 PowerShell 打 npm / claude / codex，不影響這個程式）
  if (isWin) {
    const pol = await runCmd("powershell", ["-NoProfile", "-Command", "Get-ExecutionPolicy"], { timeoutMs: 15000 });
    const p = pol.stdout.trim();
    if (/Restricted|AllSigned/i.test(p)) {
      add("warn", `PowerShell 指令碼執行原則是 ${p}`, "直接打 npm、claude、codex 可能會被擋",
        "在 PowerShell 裡改打 npm.cmd、claude.cmd、codex.cmd 就能繞過（這個程式本身不受影響）");
    } else if (p) add("ok", `PowerShell 指令碼執行原則：${p}`);
  }

  // 3. Claude Code
  const cv = await runCmd(claudeBin, ["--version"]);
  if (cv.notFound || cv.code !== 0) {
    add("bad", "找不到 Claude Code（claude）", cv.stderr.split("\n")[0], "執行 npm i -g @anthropic-ai/claude-code，裝完關掉 PowerShell 再開");
  } else {
    add("ok", `Claude Code ${cv.stdout.split("\n")[0]}`, launchNote(claudeBin));
    const st = await runCmd(claudeBin, ["auth", "status", "--json"], { stripKeys: true, extraEnv: acc("claude").env });
    let info = null;
    try {
      info = JSON.parse(st.stdout);
    } catch {}
    if (info?.loggedIn) {
      const method = String(info.authMethod ?? "");
      if (/api/i.test(method) && !/claude\.ai|oauth|subscription/i.test(method)) {
        add("warn", `Claude Code${accLabel("claude")} 已登入，但方式是 ${method}`, "這樣會按用量計費", "執行 claude，輸入 /login，改用 Claude 帳號（Pro/Max）登入");
      } else add("ok", `Claude Code${accLabel("claude")} 已登入`, [info.email ?? info.oauthAccount?.emailAddress, method ? `方式：${method}` : ""].filter(Boolean).join("　"));
    } else if (info) {
      add("bad", `Claude Code${accLabel("claude")} 還沒登入`, "", acc("claude").name === "default" ? "執行 claude，照畫面在瀏覽器登入，看到對話畫面後輸入 /exit" : `執行 node collab.mjs account login claude ${acc("claude").name}`);
    } else {
      add("warn", "看不出 Claude Code 有沒有登入", st.stderr.split("\n")[0], "執行 claude 看看會不會要你登入");
    }
  }

  // 4. Codex
  const xv = await runCmd(codexBin, ["--version"]);
  if (xv.notFound || xv.code !== 0) {
    add("bad", "找不到 Codex（codex）", xv.stderr.split("\n")[0], "執行 npm i -g @openai/codex，裝完關掉 PowerShell 再開");
  } else {
    add("ok", `Codex ${xv.stdout.split("\n")[0]}`, launchNote(codexBin));
    const st = await runCmd(codexBin, ["login", "status"], { stripKeys: true, extraEnv: acc("codex").env });
    const text = `${st.stdout}\n${st.stderr}`.trim();
    if (st.code === 0 && !/not logged in/i.test(text)) {
      if (/api key/i.test(text) && !/chatgpt/i.test(text)) {
        add("warn", `Codex${accLabel("codex")} 已登入，但用的是 API key`, text.split("\n")[0], "執行 codex logout 再 codex login，選 Sign in with ChatGPT");
      } else add("ok", `Codex${accLabel("codex")} 已登入`, text.split("\n").filter((l) => !/^WARNING/i.test(l))[0] ?? "");
    } else {
      add("bad", `Codex${accLabel("codex")} 還沒登入`, "", acc("codex").name === "default" ? "執行 codex login，選 Sign in with ChatGPT" : `執行 node collab.mjs account login codex ${acc("codex").name}`);
    }
  }

  // 5. 會改成按用量計費的環境變數（程式會自動拿掉，這裡只是提醒）
  const keys = ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "OPENAI_API_KEY", "CODEX_API_KEY"].filter((k) => process.env[k]);
  if (keys.length) add("warn", `有設定 ${keys.join("、")}`, "協作程式會自動不帶進去，仍用你的方案額度", "如果你自己直接打 claude / codex，它們可能會改用這把 key 計費");
  else add("ok", "沒有設定 API key 環境變數", "會用你的方案額度");

  // 6. Git（選用：讓你能還原 AI 的改動；Windows 上 Claude 的 Bash 工具也靠它）
  const gv = await runCmd("git", ["--version"]);
  if (gv.code === 0) add("ok", gv.stdout);
  else add("warn", "沒有安裝 Git（選用）", "", "想要能還原 AI 的改動，可以裝 Git：winget install Git.Git");

  // 7. 儀表板連接埠
  if (await portFree(port)) add("ok", `儀表板連接埠 ${port} 可以用`);
  else add("warn", `連接埠 ${port} 被占用`, "跑的時候會自動換一個", "或用 --port 7799 指定別的");

  // 8. 工作資料夾
  if (workspace) checkWorkspace(workspace, add);

  // 9. Codex 沙盒（Windows）
  if (isWin) add("warn", "Codex 的 Windows 沙盒沒辦法在這裡自動檢查", "", "如果實作時 Codex 說 sandbox 出錯：先用 --swap 讓 Codex 只做唯讀的規劃/審查，或改在 WSL 裡跑");

  const bad = results.filter((r) => r.level === "bad").length;
  const warn = results.filter((r) => r.level === "warn").length;
  console.log("");
  if (bad) console.log(c("\x1b[31m", `有 ${bad} 個問題要先處理（照上面 → 的說明做），處理完再跑一次 node collab.mjs doctor。`));
  else if (warn) console.log(c("\x1b[33m", `可以開始了。有 ${warn} 個提醒，看一下就好。`));
  else console.log(c("\x1b[32m", "全部正常，可以開始了！"));
  return bad ? 1 : 0;
}

/** 說明會怎麼啟動這個工具（Windows 才有差） */
function launchNote(bin) {
  const l = resolveLauncher(bin);
  if (!l.file) return "";
  if (!isWin) return l.file;
  if (l.kind === "npm-shim") return `直接用 node 啟動（不經 cmd.exe）：${l.prefix[0]}`;
  if (l.kind === "exe") return `直接啟動：${l.file}`;
  return `透過 cmd.exe 啟動：${l.file}`;
}

/** 工作資料夾：能不能寫、會不會被同步軟體鎖住、路徑太長、空間夠不夠 */
function checkWorkspace(ws, add) {
  const full = path.resolve(ws);
  if (full === path.resolve(os.homedir()) || full === path.parse(full).root) {
    add("bad", `工作資料夾不能是 ${full}`, "為了安全，不能讓 AI 在整個家目錄或磁碟根目錄工作", "改用專用的子資料夾，例如 -w .\\my-project");
    return;
  }
  // 還不存在就看它的上一層（跑的時候會自動建立）
  let probe = full;
  while (!existsSync(probe) && path.dirname(probe) !== probe) probe = path.dirname(probe);
  try {
    const t = mkdtempSync(path.join(probe, ".collab-doctor-"));
    rmSync(t, { recursive: true, force: true });
    add("ok", `工作資料夾可以寫入`, full + (existsSync(full) ? "" : "（還不存在，開始時會自動建立）"));
  } catch (err) {
    add("bad", "工作資料夾沒辦法寫入", `${probe}：${err.code ?? err.message}`, "換一個資料夾，例如放在 文件 底下");
  }
  if (/[\\/]OneDrive[^\\/]*([\\/]|$)/i.test(full) || /Dropbox|Google Drive/i.test(full)) {
    add("warn", "工作資料夾在雲端同步資料夾裡", full, "同步軟體有時會鎖住檔案，AI 改檔可能失敗。建議改放在 C:\\dev\\ 這類不同步的地方");
  }
  if (isWin && full.length > 180) {
    add("warn", `工作資料夾的路徑很長（${full.length} 個字元）`, "", "Windows 路徑超過 260 字元會出錯，專案裡的檔案再多幾層就可能超過。建議放在短一點的地方，例如 C:\\dev\\");
  }
  try {
    const st = statfsSync(probe);
    const freeGB = (st.bavail * st.bsize) / 1024 ** 3;
    if (freeGB < 1) add("warn", `磁碟剩下 ${freeGB.toFixed(2)} GB`, "", "空間不太夠，先清一點再跑");
  } catch {
    /* 舊版 Node 沒有 statfs，略過 */
  }
}
