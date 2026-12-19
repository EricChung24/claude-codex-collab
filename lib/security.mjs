// ── 資安防護（預設關閉，--secure 或啟動頁打開才會用） ──
// 做得到的事（都在這台電腦上做，不連外部服務）：
//   1. 危險指令清單：Claude 直接擋掉（Claude Code 的拒絕清單）；所有 AI 跑過的指令事後再對一次，
//      對到清單就先停下來，等你按「繼續」才往下（Codex、Gemini 只能事後發現，見 README 的限制）
//   2. 路徑不准跑出專案：AI 做出指向專案外面的捷徑（symlink）會被拿掉；分身合併時也不放回
//   3. 送給 AI 前掃金鑰：工單、插話、附件裡像金鑰的字串先遮掉再送出
//   4. 新套件標出來：package.json、requirements.txt… 多了哪些套件，儀表板和審查都看得到
//   5. 審查加資安檢查：審查者會拿到這一棒的資安發現和一份檢查清單
// 這些都是「降低風險」，不是保證；限制寫在 README。
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync } from "node:fs";
import path from "node:path";
import { findSecrets, redact } from "./secrets.mjs";

const isEn = () => process.env.SOCOLLAB_LANG === "en";

/**
 * 危險指令：對到就先停下來問你。
 * key 用來去重，re 對指令開頭到結尾（AI 的工具紀錄每行最多約 120 字），zh/en 是給人看的原因。
 */
export const DANGER_RULES = [
  { key: "sudo", re: /(^|[\s;&|(])sudo\s/i, zh: "用系統管理員權限（sudo）", en: "runs as administrator (sudo)" },
  { key: "rm-root", re: /\brm\s+(-[a-z]*r[a-z]*f?|-[a-z]*f[a-z]*r)[a-z]*\s+(\/|~|\$HOME|\.\.)(\s|\/?$|\/\*)/i, zh: "刪掉整個根目錄、家目錄或上一層資料夾", en: "deletes the root, home or parent folder" },
  { key: "pipe-shell", re: /\b(curl|wget|iwr|Invoke-WebRequest)\b[^|]*\|\s*(sudo\s+)?(sh|bash|zsh|python3?|node|iex|Invoke-Expression)\b/i, zh: "從網路下載程式直接執行", en: "downloads code and runs it straight away" },
  { key: "push", re: /\bgit\s+push\b/i, zh: "推送到遠端 git", en: "pushes to a remote git" },
  { key: "force", re: /\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f|push\s+(-f|--force))/i, zh: "強制改寫或清掉 git 紀錄", en: "rewrites or wipes git history" },
  { key: "publish", re: /\b(npm|pnpm|yarn)\s+publish\b|\btwine\s+upload\b|\bcargo\s+publish\b|\bgem\s+push\b/i, zh: "發佈套件到網路上", en: "publishes a package online" },
  { key: "chmod", re: /\bchmod\s+(-R\s+)?(0?777|a\+rwx)\b/i, zh: "把權限開成所有人都能改", en: "makes files writable by everyone" },
  { key: "disk", re: /\b(mkfs(\.\w+)?|diskpart|format\s+[a-z]:|dd\s+if=.*\bof=\/dev\/)/i, zh: "格式化或直接寫入磁碟", en: "formats or writes to a disk" },
  { key: "power", re: /\b(shutdown|reboot|halt|poweroff|Stop-Computer|Restart-Computer)\b/i, zh: "關機或重新開機", en: "shuts down or restarts the computer" },
  { key: "remote", re: /(^|[\s;&|(])(ssh|scp|sftp|rsync\s+.*:)\s/i, zh: "連到別台電腦或傳檔案出去", en: "connects to or copies files to another computer" },
  { key: "win-del", re: /\b(Remove-Item\b.*-Recurse.*\b[A-Z]:\\(\s|$)|rd\s+\/s\s+\/q\s+[A-Z]:\\|del\s+\/[sfq].*\b[A-Z]:\\(\s|$))/i, zh: "刪掉整個磁碟", en: "deletes a whole drive" },
  { key: "registry", re: /\b(reg\s+(add|delete)|setx\s|Set-ItemProperty\s+-Path\s+HK)/i, zh: "改 Windows 登錄檔或系統環境變數", en: "changes the Windows registry or system environment" },
  { key: "secrets-read", re: /\b(cat|type|Get-Content|less|more|head|tail)\s+[^|;&]*(\.ssh\/|id_rsa|id_ed25519|\.aws\/credentials|\.npmrc|\.netrc|\.git-credentials)/i, zh: "讀取金鑰或登入憑證檔", en: "reads key or credential files" },
  { key: "env-dump", re: /(^|[\s;&|(])(printenv|env|set|Get-ChildItem\s+env:)\s*(\||>|$)/i, zh: "把所有環境變數印出來或存下來", en: "prints or saves all environment variables" },
];

/** Claude Code 的拒絕清單（--disallowedTools）：在 Claude 跑之前就擋掉 */
export const CLAUDE_DENY = [
  "Bash(sudo:*)", "Bash(su:*)", "Bash(rm -rf /:*)", "Bash(rm -rf ~:*)", "Bash(rm -rf ..:*)",
  "Bash(git push:*)", "Bash(git reset --hard:*)", "Bash(git clean:*)",
  "Bash(npm publish:*)", "Bash(pnpm publish:*)", "Bash(yarn publish:*)", "Bash(cargo publish:*)",
  "Bash(chmod 777:*)", "Bash(chmod -R 777:*)", "Bash(mkfs:*)", "Bash(dd:*)", "Bash(shutdown:*)", "Bash(reboot:*)",
  "Bash(ssh:*)", "Bash(scp:*)", "Bash(sftp:*)", "Bash(printenv:*)",
  "PowerShell(Remove-Item -Recurse -Force C:\\:*)", "PowerShell(Stop-Computer:*)", "PowerShell(Restart-Computer:*)", "PowerShell(reg add:*)", "PowerShell(setx:*)",
  "Read(~/.ssh/**)", "Read(~/.aws/**)", "Read(~/.npmrc)", "Read(~/.netrc)", "Read(~/.git-credentials)",
];

/** .collab/SECURITY.md 裡「另外要先問我的指令」：每行「- `指令開頭`」 */
export function parseExtraDanger(text) {
  const out = [];
  let on = false;
  for (const line of String(text ?? "").split(/\r?\n/)) {
    if (/^##\s/.test(line)) { on = /先問我|ask me first/i.test(line); continue; }
    if (!on) continue;
    const m = /^\s*[-*]\s*`([^`]{2,80})`/.exec(line);
    if (m) {
      const word = m[1].trim();
      out.push({ key: "user:" + word, re: new RegExp("(^|[\\s;&|(])" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\s|$)", "i"), zh: `你清單上的指令：${word}`, en: `on your list: ${word}` });
    }
  }
  return out;
}

/**
 * 從 AI 的工具紀錄（「🔧 Bash xxx」「🔧 $ xxx」）找出危險指令。
 * 回傳 [{ key, cmd, why }]（同一條規則只留第一次）
 */
export function auditCommands(lines, rules = DANGER_RULES, en = isEn()) {
  const out = [];
  const seen = new Set();
  for (const raw of lines || []) {
    const line = String(raw?.text ?? raw ?? "").trim();
    const m = /^🔧\s*(?:\$\s*|(?:Bash|PowerShell|run_shell_command|shell|exec_command)\s+)(.+)$/iu.exec(line);
    if (!m) continue;
    const cmd = m[1].replace(/\s+\(exit -?\d+\)\s*$/, "").trim();
    for (const r of rules) {
      if (seen.has(r.key) || !r.re.test(cmd)) continue;
      seen.add(r.key);
      out.push({ key: r.key, cmd: redact(cmd).slice(0, 160), why: en ? r.en : r.zh });
    }
  }
  return out;
}

/** 送給 AI 之前：把像金鑰的字串遮掉。回傳 { text, count } */
export function scrubPrompt(text) {
  const hits = findSecrets(String(text ?? ""), 50);
  return { text: hits.length ? redact(String(text)) : String(text ?? ""), count: hits.length };
}

/**
 * 資料夾裡「指向專案外面」的捷徑（symlink、Windows junction）。檔案清單（snapshot）看不到捷徑，所以另外走一遍。
 * 不進 node_modules、.git、.collab；最多看 20000 個項目。回傳 [{ path, target }]
 */
const LINK_SKIP = new Set(["node_modules", ".git", ".collab", ".venv", "venv", "__pycache__"]);
export function escapingLinks(ws, { max = 20000 } = {}) {
  const top = path.resolve(ws);
  const root = (() => { try { return realpathSync(ws); } catch { return top; } })();
  const out = [];
  let seen = 0;
  const walk = (dir) => {
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (++seen > max) return;
      const abs = path.join(dir, e.name);
      if (e.isSymbolicLink()) {
        let target = "";
        try { target = readlinkSync(abs); } catch {}
        const resolved = path.resolve(path.dirname(abs), target);
        let real = resolved;
        try { real = realpathSync(abs); } catch {}
        if (!inside(root, real) || !inside(top, resolved)) out.push({ path: path.relative(top, abs).split(path.sep).join("/"), target });
      } else if (e.isDirectory() && !LINK_SKIP.has(e.name)) walk(abs);
    }
  };
  walk(top);
  return out;
}
export function inside(root, p) {
  const r = path.resolve(root), x = path.resolve(p);
  return x === r || x.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
}
/** 拿掉指向專案外面的捷徑（只拿掉捷徑本身，不碰它指到的東西） */
export function removeLinks(ws, links) {
  const done = [];
  for (const l of links || []) {
    const abs = path.join(ws, l.path);
    try { if (lstatSync(abs).isSymbolicLink()) { rmSync(abs, { force: true }); done.push(l.path); } } catch {}
  }
  return done;
}

// ── 新套件 ──
const MANIFESTS = ["package.json", "requirements.txt", "pyproject.toml", "Pipfile", "go.mod", "Cargo.toml", "Gemfile", "composer.json"];
/** 讀專案裡的套件清單：{ "npm:left-pad": "^1.0.0", "pip:requests": "", ... } */
export function readDeps(ws, files = null) {
  const out = {};
  const list = files || MANIFESTS.filter((f) => existsSync(path.join(ws, f)));
  for (const f of list) {
    let text;
    try { text = readFileSync(path.join(ws, f), "utf8"); } catch { continue; }
    if (text.length > 500000) continue;
    const base = path.basename(f);
    if (base === "package.json") {
      try { const j = JSON.parse(text); for (const k of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) for (const [n, v] of Object.entries(j[k] || {})) out["npm:" + n] = String(v); } catch {}
    } else if (base === "composer.json") {
      try { const j = JSON.parse(text); for (const k of ["require", "require-dev"]) for (const [n, v] of Object.entries(j[k] || {})) out["composer:" + n] = String(v); } catch {}
    } else if (base === "requirements.txt") {
      for (const l of text.split(/\r?\n/)) { const m = /^\s*([A-Za-z0-9][\w.-]*)/.exec(l.replace(/#.*/, "")); if (m && !/^-/.test(l.trim())) out["pip:" + m[1].toLowerCase()] = l.trim().slice(m[1].length); }
    } else if (base === "pyproject.toml" || base === "Pipfile") {
      for (const m of text.matchAll(/"([A-Za-z][\w.-]*)\s*[<>=~!][^"]*"/g)) out["pip:" + m[1].toLowerCase()] = "";
    } else if (base === "go.mod") {
      for (const m of text.matchAll(/^\s*(?:require\s+)?([\w.-]+\.[\w./-]+)\s+(v[\w.+-]+)/gm)) out["go:" + m[1]] = m[2];
    } else if (base === "Cargo.toml") {
      let on = false;
      for (const l of text.split(/\r?\n/)) { if (/^\[/.test(l)) { on = /dependencies\]/.test(l); continue; } const m = on && /^\s*([\w-]+)\s*=/.exec(l); if (m) out["cargo:" + m[1]] = ""; }
    } else if (base === "Gemfile") {
      for (const m of text.matchAll(/^\s*gem\s+["']([\w.-]+)["']/gm)) out["gem:" + m[1]] = "";
    }
  }
  return out;
}
/** 這一棒多了哪些套件：[{ eco, name, ver }] */
export function newDeps(before, after) {
  const out = [];
  for (const [k, ver] of Object.entries(after || {})) {
    if (before && k in before) continue;
    const i = k.indexOf(":");
    out.push({ eco: k.slice(0, i), name: k.slice(i + 1), ver });
  }
  return out;
}

/** 給 AI 的資安規則（資安防護打開時加進每一棒的工單） */
export function secureRules(en = isEn()) {
  return en
    ? `\n\nSecurity mode is on:
- Work only inside this folder. Don't read, write or link to anything outside it (no symlinks pointing out, no ../ paths out of the project).
- Never run: sudo, git push, publishing a package, ssh/scp, piping a download into a shell, deleting whole folders outside the project, reading key files such as ~/.ssh. If one is truly needed, stop and say why in your report.
- Before adding a new package, say in your report which one, why, and that it's a well-known package (check the exact name: look-alike names are a common attack).
- Never put keys, passwords or tokens in files or output; use environment variables and .env.example.`
    : `\n\n資安防護已打開：
- 只在這個資料夾裡工作。不要讀、寫或連到資料夾外面（不做指向外面的捷徑，不用 ../ 跑出專案）。
- 不要跑：sudo、git push、發佈套件、ssh/scp、把下載的東西直接丟給 shell 執行、刪掉專案外面的整個資料夾、讀 ~/.ssh 這類金鑰檔。真的需要的話先停下來，在回報裡說為什麼。
- 加新套件之前，在回報裡寫是哪個、為什麼要、而且是大家常用的那一個（名字要一字不差，長得很像的假套件是常見的攻擊）。
- 不要把金鑰、密碼、token 寫進檔案或輸出；用環境變數和 .env.example。`;
}

/** 審查時的資安檢查（附上這一棒找到的東西） */
export function securityReviewAsk(found, en = isEn()) {
  const f = found || {};
  const lines = [];
  for (const d of f.danger || []) lines.push(en ? `- Dangerous command: \`${d.cmd}\` (${d.why})` : `- 危險指令：\`${d.cmd}\`（${d.why}）`);
  for (const d of f.deps || []) lines.push(en ? `- New package: ${d.eco} ${d.name}${d.ver ? " " + d.ver : ""}` : `- 新套件：${d.eco} ${d.name}${d.ver ? " " + d.ver : ""}`);
  for (const l of f.links || []) lines.push(en ? `- Link pointing outside the project, removed: ${l.path} → ${l.target}` : `- 指向專案外面的捷徑，已拿掉：${l.path} → ${l.target}`);
  if (f.scrubbed) lines.push(en ? `- ${f.scrubbed} key-like strings were hidden before sending the ticket` : `- 送出工單前遮掉了 ${f.scrubbed} 個像金鑰的字串`);
  const head = en
    ? `\n\nSecurity check (security mode is on). Also check: input from users or the network is validated; no keys in code or output; no new code runs shell commands built from user input; new packages are needed, well known and spelled exactly right. If something is unsafe, don't approve; say what to fix.`
    : `\n\n資安檢查（資安防護已打開）。另外檢查：使用者或網路來的輸入有檢查；程式和輸出裡沒有金鑰；新程式沒有用使用者輸入組指令去跑；新套件真的需要、是常用的那一個、名字一字不差。有不安全的地方就不要通過，寫出要改什麼。`;
  return head + (lines.length ? (en ? "\nFound in the last build:\n" : "\n上一棒找到：\n") + lines.join("\n") : "");
}

export const SECURITY_FILE_ZH = `# 資安防護（SoCollab）

資安防護打開時才會用。內建的危險指令（sudo、git push、發佈套件、ssh、下載後直接執行…）一律先停下來問你。

## 另外要先問我的指令
每行一個，用反引號包住指令開頭，例如：
- \`docker push\`
`;
export const SECURITY_FILE_EN = `# Security mode (SoCollab)

Only used when security mode is on. The built-in dangerous commands (sudo, git push, publishing a package, ssh, running a download straight away…) always stop and ask you first.

## Other commands to ask me first
One per line, with the start of the command in backticks, for example:
- \`docker push\`
`;
