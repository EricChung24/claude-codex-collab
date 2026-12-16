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

import { readFileSync, statSync } from "node:fs";
import path from "node:path";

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
} = {}) {
  const win = platform === "win32";
  const p = win ? path.win32 : path.posix;
  if (!win) {
    // macOS / Linux：直接執行就好（npm 裝的是可以執行的連結）
    return { cmd: bin, prefix: [], shell: false, file: findOnPath(bin, { win, p, env, exists }), kind: "direct" };
  }

  const file = findOnPath(bin, { win, p, env, exists });
  if (!file) return { cmd: bin, prefix: [], shell: true, file: null, kind: "missing" };
  const ext = p.extname(file).toLowerCase();
  if (ext === ".exe" || ext === ".com") return { cmd: file, prefix: [], shell: false, file, kind: "exe" };
  if (ext === ".cmd" || ext === ".bat") {
    let text = "";
    try {
      text = read(file);
    } catch {}
    const script = npmShimTarget(text, p.dirname(file), p);
    if (script && exists(script)) {
      // npm 捷徑旁邊如果有自己的 node.exe 就用那個，跟捷徑的行為一樣
      const localNode = p.join(p.dirname(file), "node.exe");
      return { cmd: exists(localNode) ? localNode : nodePath, prefix: [script], shell: false, file, kind: "npm-shim" };
    }
    return { cmd: file, prefix: [], shell: true, file, kind: "script" };
  }
  // .js、.ps1 之類：讓 cmd.exe 照副檔名的設定去開
  return { cmd: file, prefix: [], shell: true, file, kind: "script" };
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
  for (const d of dirs) {
    if (!d) continue;
    const hit = tryFile(p.join(d, bin));
    if (hit) return hit;
  }
  return null;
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
  if (!l.shell) return { cmd: l.cmd, args: all, shell: false, launcher: l };
  const q = (a) => (/[\s"&|<>^()]/.test(a) ? `"${a.replace(/"/g, '""')}"` : a);
  return { cmd: q(l.cmd), args: all.map(q), shell: true, launcher: l };
}
