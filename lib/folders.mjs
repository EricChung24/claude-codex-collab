// ── 選工作資料夾 ─────────────────────────────────────────────
// 1. 「瀏覽…」：叫出作業系統自己的選資料夾視窗
//      Windows：PowerShell 的 FolderBrowserDialog；Mac：AppleScript 的 choose folder；Linux：zenity（有裝才有）
// 2. 叫不出來時：在頁面裡一層一層點進去選，只能看「家目錄」底下
// 3. 最近用過的資料夾：存在 ~/.claude-codex-collab/recent.json（只存路徑）

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const MAX_RECENT = 12;

export function recentFile(env = process.env) {
  const base = env.COLLAB_ACCOUNTS_DIR ? path.dirname(path.resolve(env.COLLAB_ACCOUNTS_DIR)) : path.join(os.homedir(), ".claude-codex-collab");
  return path.join(base, "recent.json");
}

export function listRecent(file = recentFile()) {
  let list = [];
  try {
    const data = JSON.parse(readFileSync(file, "utf8"));
    if (Array.isArray(data)) list = data.filter((x) => typeof x === "string");
  } catch {}
  return list.slice(0, MAX_RECENT).map((p) => ({ path: p, exists: existsSync(p) }));
}

export function addRecent(dir, file = recentFile()) {
  const full = path.resolve(dir);
  const list = [full, ...listRecent(file).map((x) => x.path).filter((p) => p !== full)].slice(0, MAX_RECENT);
  try {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(list, null, 2), "utf8");
  } catch {}
  return list;
}

/** 在家目錄裡嗎（不給頁面看家目錄以外的地方） */
export function insideHome(p, home = os.homedir()) {
  const rel = path.relative(path.resolve(home), path.resolve(p));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

/** 列出某個資料夾底下的子資料夾（頁面裡的簡易瀏覽器用） */
export function listDirs(p, { home = os.homedir(), showHidden = false } = {}) {
  let dir = path.resolve(p || home);
  if (!insideHome(dir, home)) dir = path.resolve(home);
  while (!existsSync(dir) && insideHome(path.dirname(dir), home) && path.dirname(dir) !== dir) dir = path.dirname(dir);
  let dirs = [];
  try {
    dirs = readdirSync(dir, { withFileTypes: true })
      .filter((d) => (d.isDirectory() || (d.isSymbolicLink() && isDir(path.join(dir, d.name)))) && (showHidden || !d.name.startsWith(".")))
      .map((d) => d.name)
      .filter((n) => !["node_modules", "Library", "AppData", "$RECYCLE.BIN"].includes(n))
      .sort((a, b) => a.localeCompare(b))
      .slice(0, 400);
  } catch (err) {
    return { ok: false, path: dir, error: err.code ?? err.message, dirs: [], parent: parentOf(dir, home), home };
  }
  return { ok: true, path: dir, dirs, parent: parentOf(dir, home), home, sep: path.sep };
}

function isDir(p) {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}
function parentOf(dir, home) {
  const up = path.dirname(dir);
  return up !== dir && insideHome(up, home) ? up : null;
}

/** 叫出作業系統的選資料夾視窗。回傳 { ok, path } / { ok:false, cancelled } / { ok:false, unsupported } */
export function pickFolderNative(start, { platform = process.platform, timeoutMs = 5 * 60_000 } = {}) {
  const startDir = start && existsSync(start) ? path.resolve(start) : os.homedir();
  let cmd, args;
  if (platform === "win32") {
    // 起始資料夾從環境變數帶進去，不拼進指令裡
    const ps = [
      "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8",
      "Add-Type -AssemblyName System.Windows.Forms",
      "$f = New-Object System.Windows.Forms.FolderBrowserDialog",
      "$f.Description = '選 AI 要工作的資料夾'",
      "$f.ShowNewFolderButton = $true",
      "$f.SelectedPath = $env:COLLAB_PICK_START",
      "$o = New-Object System.Windows.Forms.Form -Property @{TopMost = $true; ShowInTaskbar = $false}",
      "if ($f.ShowDialog($o) -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $f.SelectedPath } else { exit 3 }",
    ].join("; ");
    cmd = "powershell.exe";
    args = ["-NoProfile", "-STA", "-ExecutionPolicy", "Bypass", "-Command", ps];
  } else if (platform === "darwin") {
    const script = [
      "on run argv",
      "set p to POSIX file (item 1 of argv)",
      "try",
      'return POSIX path of (choose folder with prompt "選 AI 要工作的資料夾" default location p)',
      "on error number -128",
      'return ""',
      "end try",
      "end run",
    ];
    cmd = "osascript";
    args = [...script.flatMap((l) => ["-e", l]), startDir];
  } else {
    cmd = "zenity";
    args = ["--file-selection", "--directory", "--title=選 AI 要工作的資料夾", `--filename=${startDir}${path.sep}`];
  }
  return new Promise((resolve) => {
    let out = "";
    let err = "";
    let child;
    try {
      child = spawn(cmd, args, { env: { ...process.env, COLLAB_PICK_START: startDir }, stdio: ["ignore", "pipe", "pipe"], windowsHide: false });
    } catch (e) {
      return resolve({ ok: false, unsupported: true, error: String(e.message ?? e) });
    }
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.stdout.setEncoding("utf8").on("data", (d) => (out += d));
    child.stderr.setEncoding("utf8").on("data", (d) => (err += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ ok: false, unsupported: true, error: String(e.message ?? e) });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const picked = out.trim().split(/\r?\n/).pop() ?? "";
      if (code === 0 && picked) return resolve({ ok: true, path: picked.replace(/[\\/]$/, "") || picked });
      if (code === 0 || code === 3 || (platform !== "win32" && platform !== "darwin" && code === 1)) return resolve({ ok: false, cancelled: true });
      resolve({ ok: false, unsupported: true, error: err.trim().split("\n")[0] || `結束代碼 ${code}` });
    });
  });
}
