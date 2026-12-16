// ── 找到 claude / codex 的「本體」再叫它 ─────────────────────────
// 比喻：打電話給同事，與其透過總機（cmd.exe）轉接，不如直接撥他的分機。
// Windows 上用 npm 裝的 claude、codex 其實是一個 .cmd 小檔案（npm 的「捷徑」），
// 裡面只做一件事：用 node 去跑真正的 .js 程式。
// 透過 cmd.exe 轉接有三個麻煩：路徑有空白或特殊字元會被拆壞、
// 按 Ctrl+C 會跳出「終止批次工作 (Y/N)?」、緊急停止時要多關一層。
// 所以這裡先自己沿著 PATH 找到檔案：
//   .exe / .com     → 直接執行
//   npm 的 .cmd 捷徑 → 讀出裡面指向的 .js，改用「node 那個.js」直接執行
//   其他 .cmd / .bat → 只好透過 cmd.exe（保留舊做法）

//
// 找不到的時候（例如 Mac 上 PATH 很短、或 claude 是用 nvm / Homebrew / 官方安裝程式裝的），
// 會再去這些常見的位置找：見 extraDirs()。也可以用環境變數直接指定完整路徑：
//   COLLAB_CLAUDE_BIN 或 CLAUDE_BIN、COLLAB_CODEX_BIN 或 CODEX_BIN、COLLAB_GEMINI_BIN 或 GEMINI_BIN

import { readFileSync, readdirSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** claude / codex 要叫哪個名字或路徑（環境變數可以指定完整路徑） */
export function binFor(agent, env = process.env) {
  if (agent === "claude") return env.COLLAB_CLAUDE_BIN || env.CLAUDE_BIN || "claude";
  if (agent === "gemini") return env.COLLAB_GEMINI_BIN || env.GEMINI_BIN || "gemini";
  return env.COLLAB_CODEX_BIN || env.CODEX_BIN || "codex";
}

/** 依照版本號排序資料夾名稱（v22.11.0 排在 v9.0.0 後面），新的在前 */
function newestFirst(names) {
  const key = (n) => (String(n).match(/\d+/g) || []).map(Number);
  return [...names].sort((a, b) => {
    const x = key(a), y = key(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const d = (y[i] ?? -1) - (x[i] ?? -1);
      if (d) return d;
    }
    return 0;
  });
}

/**
 * PATH 上找不到時，再找這些地方（照順序）：
 *   - 正在跑這個程式的 node 旁邊（用 nvm、fnm、volta、官方 Node 安裝程式時，npm -g 裝的東西都在這）
 *   - Mac：Homebrew（/opt/homebrew/bin、/usr/local/bin）
 *   - Claude Code 官方安裝程式：~/.local/bin、~/.claude/local
 *   - npm 自訂的全域資料夾：$NPM_CONFIG_PREFIX/bin、~/.npm-global/bin、~/.npmrc 裡的 prefix
 *   - nvm、fnm、volta、bun、pnpm 的資料夾
 *   - Windows：%APPDATA%\npm、%USERPROFILE%\.local\bin、%LOCALAPPDATA%\Programs 裡的資料夾
 */
export function extraDirs({
  platform = process.platform,
  env = process.env,
  home = os.homedir(),
  nodePath = process.execPath,
  list = (d) => { try { return readdirSync(d); } catch { return []; } },
  read = (f) => { try { return readFileSync(f, "utf8"); } catch { return ""; } },
} = {}) {
  const win = platform === "win32";
  const p = win ? path.win32 : path.posix;
  const out = [];
  const add = (d) => { if (d && !out.includes(d)) out.push(d); };
  add(p.dirname(nodePath));
  const npmPrefix = env.NPM_CONFIG_PREFIX || env.npm_config_prefix || (read(p.join(home, ".npmrc")).match(/^\s*prefix\s*=\s*(.+?)\s*$/m) || [])[1];
  if (win) {
    const appData = env.APPDATA || p.join(home, "AppData", "Roaming");
    const local = env.LOCALAPPDATA || p.join(home, "AppData", "Local");
    add(p.join(appData, "npm"));
    if (npmPrefix) add(npmPrefix.replace(/^~(?=[\\/])/, home));
    add(p.join(home, ".local", "bin"));
    add(p.join(home, ".claude", "local"));
    add(p.join(local, "Programs", "claude"));
    add(p.join(local, "Programs", "codex"));
    add(p.join(local, "Volta", "bin"));
    add(p.join(local, "pnpm"));
    add(p.join(home, ".bun", "bin"));
    if (env.NVM_SYMLINK) add(env.NVM_SYMLINK);
    return out;
  }
  add("/opt/homebrew/bin");
  add("/usr/local/bin");
  add(p.join(home, ".local", "bin"));
  add(p.join(home, ".claude", "local"));
  if (npmPrefix) add(p.join(npmPrefix.replace(/^~(?=\/)/, home), "bin"));
  add(p.join(home, ".npm-global", "bin"));
  add(p.join(home, ".npm", "bin"));
  add(p.join(home, ".volta", "bin"));
  add(p.join(home, ".bun", "bin"));
  add(p.join(home, "Library", "pnpm"));
  add(p.join(home, ".local", "share", "pnpm"));
  const nvmDir = env.NVM_DIR || p.join(home, ".nvm");
  for (const v of newestFirst(list(p.join(nvmDir, "versions", "node")))) add(p.join(nvmDir, "versions", "node", v, "bin"));
  for (const base of [p.join(home, "Library", "Application Support", "fnm"), p.join(home, ".local", "share", "fnm"), p.join(home, ".fnm")]) {
    for (const v of newestFirst(list(p.join(base, "node-versions")))) add(p.join(base, "node-versions", v, "installation", "bin"));
  }
  add("/usr/bin");
  add("/bin");
  return out;
}

/**
 * @returns {{ cmd: string, prefix: string[], shell: boolean, file: string|null, kind: string }}
 *   kind: "exe" | "npm-shim" | "script" | "direct" | "missing"
 */
export function resolveLauncher(bin, {
  platform = process.platform,
  env = process.env,
  nodePath = process.execPath,
  exists = (p) => { try { return statSync(p).isFile(); } catch { return false; } },
  read = (p) => readFileSync(p, "utf8"),
  extra = null,
} = {}) {
  const win = platform === "win32";
  const p = win ? path.win32 : path.posix;
  const more = () => extra ?? extraDirs({ platform, env, nodePath });
  if (!win) {
    // macOS / Linux：找到檔案就用完整路徑直接執行（npm 裝的是可以執行的連結）
    let file = findOnPath(bin, { win, p, env, exists });
    let via = file ? "PATH" : null;
    if (!file && !/[\\/]/.test(bin)) {
      file = findInDirs(bin, more(), { win, p, env, exists });
      via = file ? "常見位置" : null;
    }
    return { cmd: file ?? bin, prefix: [], shell: false, file, via, kind: file ? "direct" : "missing" };
  }

  let file = findOnPath(bin, { win, p, env, exists });
  let via = file ? "PATH" : null;
  if (!file && !/[\\/]/.test(bin)) {
    file = findInDirs(bin, more(), { win, p, env, exists });
    via = file ? "常見位置" : null;
  }
  if (!file) return { cmd: bin, prefix: [], shell: true, file: null, via: null, kind: "missing" };
  const ext = p.extname(file).toLowerCase();
  if (ext === ".exe" || ext === ".com") return { cmd: file, prefix: [], shell: false, file, via, kind: "exe" };
  if (ext === ".cmd" || ext === ".bat") {
    let text = "";
    try {
      text = read(file);
    } catch {}
    const script = npmShimTarget(text, p.dirname(file), p);
    if (script && exists(script)) {
      // npm 捷徑旁邊如果有自己的 node.exe 就用那個，跟捷徑的行為一樣
      const localNode = p.join(p.dirname(file), "node.exe");
      return { cmd: exists(localNode) ? localNode : nodePath, prefix: [script], shell: false, file, via, kind: "npm-shim" };
    }
    return { cmd: file, prefix: [], shell: true, file, via, kind: "script" };
  }
  // .js、.ps1 之類：讓 cmd.exe 照副檔名的設定去開
  return { cmd: file, prefix: [], shell: true, file, via, kind: "script" };
}

/** 照作業系統的規則，沿著 PATH 找檔案（Windows 會試 PATHEXT 裡的副檔名） */
export function findOnPath(bin, { win, p, env, exists }) {
  const hasDir = /[\\/]/.test(bin);
  const exts = win
    ? (env.PATHEXT || env.Pathext || ".COM;.EXE;.BAT;.CMD").split(";").filter(Boolean).map((e) => e.toLowerCase())
    : [""];
  const tryFile = (base) => {
    if (win) {
      // 已經寫了副檔名就先試原樣
      if (p.extname(base) && exists(base)) return base;
      for (const e of exts) if (exists(base + e)) return base + e;
      return null;
    }
    return exists(base) ? base : null;
  };
  if (hasDir) return tryFile(bin);
  const pathVar = win ? (env.Path ?? env.PATH ?? env.path ?? "") : (env.PATH ?? "");
  const dirs = pathVar.split(win ? ";" : ":").map((d) => d.replace(/^"(.*)"$/, "$1")).filter(Boolean);
  // 刻意不找「目前資料夾」：避免有人在資料夾裡放一個假的 claude.cmd
  return findInDirs(bin, dirs.filter((d) => p.isAbsolute(d)), { win, p, env, exists });
}

/** 在指定的幾個資料夾裡找（Windows 會試 PATHEXT 的副檔名） */
export function findInDirs(bin, dirs, { win, p, env, exists }) {
  const exts = win
    ? (env.PATHEXT || env.Pathext || ".COM;.EXE;.BAT;.CMD").split(";").filter(Boolean).map((e) => e.toLowerCase())
    : [""];
  for (const d of dirs) {
    if (!d) continue;
    const base = p.join(d, bin);
    if (win) {
      if (p.extname(base) && exists(base)) return base;
      for (const e of exts) if (exists(base + e)) return base + e;
    } else if (exists(base)) return base;
  }
  return null;
}

/**
 * 給子程序的 PATH 補上「claude / codex 所在的資料夾」和「node 所在的資料夾」。
 * npm 裝的 claude、codex 第一行寫著 #!/usr/bin/env node，PATH 裡沒有 node 就會出現
 * 「env: node: No such file or directory」。補上之後，就算從很短的 PATH 啟動也能跑。
 */
export function envWithPath(env, launcher, { platform = process.platform, nodePath = process.execPath } = {}) {
  const win = platform === "win32";
  const p = win ? path.win32 : path.posix;
  const key = win ? Object.keys(env).find((k) => k.toLowerCase() === "path") ?? "Path" : "PATH";
  const sep = win ? ";" : ":";
  const cur = String(env[key] ?? "").split(sep).filter(Boolean);
  const want = [launcher?.file ? p.dirname(launcher.file) : null, p.dirname(nodePath)].filter((d) => d && !cur.includes(d));
  if (!want.length) return env;
  return { ...env, [key]: [...want, ...cur].join(sep) };
}

/** 從 npm 的 .cmd 捷徑裡，找出它真正要用 node 執行的那個 .js 檔 */
export function npmShimTarget(text, dir, p = path.win32) {
  if (!/%~?dp0%?/i.test(text)) return null;
  const re = /"%~?dp0%?\\([^"%]+\.(?:c|m)?js)"/gi;
  let m;
  let last = null;
  while ((m = re.exec(text))) last = m[1];
  return last ? p.join(dir, last) : null;
}

/** 組出要給 spawn 的參數；需要 cmd.exe 的時候，才幫有空白的參數加引號 */
export function spawnPlan(bin, args, opts) {
  const l = resolveLauncher(bin, opts);
  const all = [...l.prefix, ...args];
  // env(e)：把 e 的 PATH 補上 claude/codex 和 node 的資料夾（見 envWithPath）
  const env = (e = process.env) => envWithPath(e, l, opts);
  if (!l.shell) return { cmd: l.cmd, args: all, shell: false, launcher: l, env };
  const q = (a) => (/[\s"&|<>^()]/.test(a) ? `"${a.replace(/"/g, '""')}"` : a);
  return { cmd: q(l.cmd), args: all.map(q), shell: true, launcher: l, env };
}
