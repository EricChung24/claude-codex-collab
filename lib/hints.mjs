// ── 給人看的提示：依照作業系統給不同的說法 ─────────────────────
// Windows 叫 PowerShell，Mac 叫「終端機」（Terminal），裝法也有點不一樣。

const PKG = { claude: "@anthropic-ai/claude-code", codex: "@openai/codex", gemini: "@google/gemini-cli" };
const LABEL = { claude: "Claude Code", codex: "Codex", gemini: "Gemini CLI" };
const EN = () => process.env.SOCOLLAB_LANG === "en";

/** 「終端機」在這台電腦叫什麼 */
export function termName(platform = process.platform) {
  if (EN()) return platform === "win32" ? "PowerShell" : "Terminal";
  return platform === "win32" ? "PowerShell" : platform === "darwin" ? "終端機（Terminal）" : "終端機";
}

/** 裝好之後要做的事 */
export function reopenHint(platform = process.platform) {
  if (EN()) return `after installing, close ${termName(platform)} completely, open it again and retry`;
  return `裝完把${termName(platform)}整個關掉再開，再試一次`;
}

/** 怎麼安裝（第一行是最推薦的） */
export function installLines(agent, platform = process.platform) {
  const lines = [`npm i -g ${PKG[agent]}`];
  if (agent === "claude") {
    lines.push(platform === "win32" ? "irm https://claude.ai/install.ps1 | iex" : "curl -fsSL https://claude.ai/install.sh | bash");
  } else if (agent === "codex" && platform === "darwin") {
    lines.push("brew install --cask codex");
  } else if (agent === "gemini" && platform === "darwin") {
    lines.push("brew install gemini-cli");
  }
  return lines;
}

/** 一行說完：怎麼裝 */
export function installHint(agent, platform = process.platform) {
  const [main, alt] = installLines(agent, platform);
  if (EN()) {
    let e = `Install ${LABEL[agent]}: ${main}`;
    if (alt) e += ` (or ${alt})`;
    e += `; ${reopenHint(platform)}`;
    if (platform !== "win32" && alt) e += `. If npm shows an EACCES permission error, use the way in brackets`;
    return e;
  }
  let s = `安裝 ${LABEL[agent]}：${main}`;
  if (alt) s += `（或 ${alt}）`;
  s += `，${reopenHint(platform)}`;
  if (platform !== "win32" && alt) s += `。npm 出現 EACCES 權限錯誤時，改用括號裡的裝法`;
  return s;
}

/** 已經裝了但這個程式找不到時：可以直接指定完整路徑 */
export function binOverrideHint(agent, platform = process.platform) {
  const v = `COLLAB_${String(agent).toUpperCase()}_BIN`;
  const where = platform === "win32" ? `where.exe ${agent}` : `which ${agent}`;
  const full = EN() ? "full path" : "完整路徑";
  const set = platform === "win32" ? `$env:${v}="${full}"` : `export ${v}="${full}"`;
  if (EN()) return `If you're sure it's installed: type ${where} in ${termName(platform)} to find it, then tell this program with ${set}`;
  return `如果你確定已經裝了：在${termName(platform)}打 ${where} 找到它的位置，再用 ${set} 告訴這個程式`;
}

/** 太舊、沒有 auth / login 指令時 */
export function updateHint(agent) {
  if (EN()) return agent === "claude" ? `Your Claude Code is too old; update first: claude update (or npm i -g ${PKG.claude}@latest)` : `Your ${LABEL[agent] ?? agent} is too old; update first: npm i -g ${PKG[agent] ?? agent}@latest`;
  if (agent === "claude") return `你的 Claude Code 版本太舊，先更新：claude update（或 npm i -g ${PKG.claude}@latest）`;
  return `你的 ${LABEL[agent] ?? agent} 版本太舊，先更新：npm i -g ${PKG[agent] ?? agent}@latest`;
}

/** 一般登入方法（不經過帳號功能） */
export function plainLoginHint(agent, platform = process.platform) {
  if (EN()) {
    if (agent === "claude") return `run claude in ${termName(platform)}, type /login to sign in to your Claude account, and type /exit once you see the chat screen`;
    if (agent === "gemini") return `run gemini in ${termName(platform)}, choose Sign in with Google, and type /quit once you see the chat screen`;
    return `run codex login in ${termName(platform)} and choose Sign in with ChatGPT`;
  }
  if (agent === "claude") return `在${termName(platform)}執行 claude，輸入 /login 登入你的 Claude 帳號，看到對話畫面後輸入 /exit`;
  if (agent === "gemini") return `在${termName(platform)}執行 gemini，選 Sign in with Google 登入，看到對話畫面後輸入 /quit`;
  return `在${termName(platform)}執行 codex login，選 Sign in with ChatGPT`;
}

/** Gemini CLI 的帳號提醒（官方 2026-06 起免費版、Google One 改用 Antigravity CLI） */
export function geminiPlanNote() {
  if (EN()) return "Gemini CLI needs Google AI Pro/Ultra, Workspace (Code Assist) or an API key; the free tier and Google One moved to Antigravity CLI on 2026-06-18";
  return "Gemini CLI 需要 Google AI Pro／Ultra、Workspace（Code Assist）或 API 金鑰；免費版和 Google One 從 2026-06-18 起改用 Antigravity CLI";
}

/** 從一段錯誤文字判斷是不是「指令太舊、不認得 auth / login」 */
export function looksOldCli(text) {
  return /unknown (command|option|argument)|unrecognized (subcommand|option|argument)|invalid (command|choice)|no such (command|subcommand)|Usage:.*\[options\] \[prompt\]/i.test(String(text ?? ""));
}

/** 從一段錯誤文字判斷是不是找不到指令 */
export function looksNotFound(text) {
  return /ENOENT|is not recognized|不是內部或外部命令|command not found|No such file or directory/i.test(String(text ?? ""));
}
