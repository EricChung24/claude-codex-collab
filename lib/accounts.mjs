// ── 帳號切換 ─────────────────────────────────────────────────
// 比喻：同一台電腦上放好幾個「鑰匙圈」，每個鑰匙圈掛一組 Claude、Codex 或 Gemini 的登入。
// 要換人就換鑰匙圈，不用每次登出再登入。
//
// 做法（只用兩個工具官方提供的方式）：
//   - Claude Code：環境變數 CLAUDE_CONFIG_DIR 指到哪個資料夾，就用那個資料夾裡的登入
//   - Codex：環境變數 CODEX_HOME 指到哪個資料夾，就用那個資料夾裡的登入
//   - Gemini CLI：環境變數 GEMINI_CLI_HOME 指到哪個資料夾，就用那個資料夾裡的 .gemini
// 每個帳號 = 一個資料夾：<家目錄>\.claude-codex-collab\accounts\claude\<名字>\
// 「default」= 不改環境變數，用你平常直接打 claude / codex 時的那個登入。
//
// 安全：這個程式從來不讀、不存、不顯示任何密碼或登入憑證。
//       登入和登出都交給 claude / codex 自己的指令（會開瀏覽器讓你登入）。
//       我們只存「帳號名字」和「目前用哪一個」（active.json）。

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { installHint, looksNotFound, looksOldCli, updateHint } from "./hints.mjs";
import { spawnPlan } from "./launch.mjs";

export const AGENTS = ["claude", "codex", "gemini"];
export const AGENT_LABEL = { claude: "Claude Code", codex: "Codex", gemini: "Gemini CLI" };
const ENV_VAR = { claude: "CLAUDE_CONFIG_DIR", codex: "CODEX_HOME", gemini: "GEMINI_CLI_HOME" };
const KEY_VARS = ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "OPENAI_API_KEY", "CODEX_API_KEY"];
// Gemini 的 API 金鑰預設也拿掉（讓它用 Google 帳號登入的方案）；要用金鑰請設 COLLAB_GEMINI_KEEP_KEYS=1
const GEMINI_KEY_VARS = ["GEMINI_API_KEY", "GOOGLE_API_KEY"];

/** Gemini CLI 的 .gemini 資料夾在哪（看 GEMINI_CLI_HOME，沒有就是家目錄） */
export function geminiDir(env = process.env) {
  return path.join(env.GEMINI_CLI_HOME || os.homedir(), ".gemini");
}

/** 帳號名字：中英文、數字、- 和 _，1～32 字；default 是保留字 */
const NAME_RE = /^[\p{L}\p{N}_-]{1,32}$/u;
export const DEFAULT = "default";

export function accountsRoot(env = process.env) {
  return env.COLLAB_ACCOUNTS_DIR ? path.resolve(env.COLLAB_ACCOUNTS_DIR) : path.join(os.homedir(), ".claude-codex-collab", "accounts");
}

export function normAgent(a) {
  const x = String(a ?? "").toLowerCase();
  if (x === "claude" || x === "claude-code") return "claude";
  if (x === "codex") return "codex";
  if (x === "gemini" || x === "gemini-cli") return "gemini";
  return null;
}

export function checkName(name) {
  const n = String(name ?? "").trim();
  if (!n) return { ok: false, error: "請給帳號一個名字，例如：工作、個人" };
  if (n.toLowerCase() === DEFAULT) return { ok: true, name: DEFAULT };
  if (!NAME_RE.test(n)) return { ok: false, error: "名字只能用中英文、數字、- 和 _，最多 32 個字" };
  return { ok: true, name: n };
}

export class Accounts {
  constructor(root = accountsRoot()) {
    this.root = root;
    this.activeFile = path.join(root, "active.json");
  }

  dir(agent, name) {
    return path.join(this.root, agent, name);
  }

  /** 這個工具有哪些帳號（default 永遠在第一個） */
  list(agent) {
    const base = path.join(this.root, agent);
    let names = [];
    try {
      names = readdirSync(base).filter((n) => NAME_RE.test(n) && n.toLowerCase() !== DEFAULT && statSync(path.join(base, n)).isDirectory());
    } catch {}
    return [DEFAULT, ...names.sort((a, b) => a.localeCompare(b))];
  }

  exists(agent, name) {
    return name === DEFAULT || existsSync(this.dir(agent, name));
  }

  /** 目前選的帳號：{ claude: "default" | 名字, codex: ... } */
  active() {
    let data = {};
    try {
      data = JSON.parse(readFileSync(this.activeFile, "utf8"));
    } catch {}
    const out = {};
    for (const a of AGENTS) out[a] = typeof data[a] === "string" && this.exists(a, data[a]) ? data[a] : DEFAULT;
    return out;
  }

  use(agent, name) {
    const chk = checkName(name);
    if (!chk.ok) return chk;
    if (!this.exists(agent, chk.name)) return { ok: false, error: `沒有叫「${chk.name}」的 ${AGENT_LABEL[agent]} 帳號，先用 account add 新增` };
    const cur = this.active();
    cur[agent] = chk.name;
    mkdirSync(this.root, { recursive: true });
    writeFileSync(this.activeFile, JSON.stringify(cur, null, 2), "utf8");
    return { ok: true, name: chk.name };
  }

  /**
   * 最近一次登入的結果（給啟動頁看登入視窗裡發生什麼事）。
   * 只存成功與否和錯誤訊息的最後幾行；網址的 ? 後面會拿掉，不存任何憑證。
   */
  get lastLoginFile() {
    return path.join(this.root, "_last-login.json");
  }
  writeLastLogin(info) {
    const clean = (s) => String(s ?? "").replace(/(https?:\/\/[^\s?#]+)[?#]\S*/g, "$1?…").slice(-600);
    const rec = { agent: info.agent, name: info.name, ok: Boolean(info.ok), code: info.code ?? null, error: clean(info.error), hint: clean(info.hint), at: Date.now() };
    try {
      mkdirSync(this.root, { recursive: true });
      writeFileSync(this.lastLoginFile, JSON.stringify(rec, null, 2), "utf8");
    } catch {}
    return rec;
  }
  lastLogin() {
    try {
      return JSON.parse(readFileSync(this.lastLoginFile, "utf8"));
    } catch {
      return null;
    }
  }

  /** 新增一個空的帳號資料夾（之後要登入） */
  add(agent, name) {
    const chk = checkName(name);
    if (!chk.ok) return chk;
    if (chk.name === DEFAULT) return { ok: false, error: "default 是平常的登入，不用新增" };
    const d = this.dir(agent, chk.name);
    if (existsSync(d)) return { ok: true, name: chk.name, existed: true };
    mkdirSync(d, { recursive: true });
    return { ok: true, name: chk.name };
  }

  /** 刪掉一個帳號（連同它的登入）。正在用的會先切回 default。 */
  remove(agent, name) {
    const chk = checkName(name);
    if (!chk.ok) return chk;
    if (chk.name === DEFAULT) return { ok: false, error: "default 是平常的登入，不能刪；要登出請用 account logout" };
    const d = this.dir(agent, chk.name);
    if (!existsSync(d)) return { ok: false, error: `沒有叫「${chk.name}」的帳號` };
    // 只刪我們自己建的那一層資料夾，路徑一定在 accounts 底下
    const rel = path.relative(this.root, d);
    if (rel.startsWith("..") || path.isAbsolute(rel) || rel.split(path.sep).length !== 2) return { ok: false, error: "路徑不對，不刪" };
    rmSync(d, { recursive: true, force: true });
    // 刪掉的如果正在用，active() 會自動退回 default；順手把檔案寫乾淨
    if (existsSync(this.activeFile)) writeFileSync(this.activeFile, JSON.stringify(this.active(), null, 2), "utf8");
    return { ok: true, name: chk.name };
  }

  /**
   * 給子程序用的環境變數：拿掉 API key（讓它用方案帳號），
   * 指定帳號時加上 CLAUDE_CONFIG_DIR / CODEX_HOME。
   */
  env(agent, name, base = process.env) {
    const env = { ...base };
    for (const k of KEY_VARS) delete env[k];
    if (agent === "gemini" && base.COLLAB_GEMINI_KEEP_KEYS !== "1") for (const k of GEMINI_KEY_VARS) delete env[k];
    if (name && name !== DEFAULT) {
      const d = this.dir(agent, name);
      mkdirSync(d, { recursive: true });
      env[ENV_VAR[agent]] = d;
    }
    return env;
  }

  /** 只要「指定帳號時要加的那一個環境變數」（給主程式合併用） */
  envPatch(agent, name) {
    if (!name || name === DEFAULT) return {};
    const d = this.dir(agent, name);
    mkdirSync(d, { recursive: true });
    return { [ENV_VAR[agent]]: d };
  }
}

/** 跑一個指令，收集輸出（不互動）。健檢（doctor.mjs）也用這一個 */
export function run(bin, args, env, timeoutMs = 20000) {
  return new Promise((resolve) => {
    const plan = spawnPlan(bin, args);
    let child;
    try {
      child = spawn(plan.cmd, plan.args, { shell: plan.shell, env: plan.env(env), windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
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
      resolve({ code, stdout: stdout.trim(), stderr: stderr.trim(), notFound: looksNotFound(stderr) || (process.platform === "win32" ? code === 9009 : code === 127) });
    });
  });
}

/**
 * 查某個帳號的登入狀態。只看工具自己印出來的狀態（有沒有登入、用什麼方式、
 * Claude 會附上 email），不碰任何憑證檔。
 */
export async function accountStatus(accounts, agent, name, bins) {
  const env = accounts.env(agent, name);
  if (agent === "claude") {
    const r = await run(bins.claude, ["auth", "status", "--json"], env);
    if (r.notFound) return { agent, name, loggedIn: false, text: "找不到 claude 指令", notFound: true, detail: firstLine(r.stderr), hint: installHint("claude") };
    let info = null;
    try {
      info = JSON.parse(r.stdout);
    } catch {}
    if (!info) {
      const detail = firstLine(`${r.stderr}\n${r.stdout}`);
      if (looksOldCli(`${r.stderr}\n${r.stdout}`)) return { agent, name, loggedIn: false, oldCli: true, unknown: true, text: "claude 版本太舊", detail, hint: updateHint("claude") };
      return { agent, name, loggedIn: false, unknown: true, text: detail || "看不出來", detail };
    }
    const who = info.email ?? info.account?.email ?? info.emailAddress ?? info.oauthAccount?.emailAddress ?? null;
    const org = info.orgName ?? info.organizationName ?? info.oauthAccount?.organizationName ?? null;
    const plan = info.subscriptionType ?? info.planType ?? null;
    const bits = [who, org, plan, info.authMethod && info.authMethod !== "none" ? `方式：${info.authMethod}` : null].filter(Boolean);
    return { agent, name, loggedIn: Boolean(info.loggedIn), who, text: info.loggedIn ? bits.join("　") || "已登入" : "還沒登入" };
  }
  if (agent === "gemini") {
    const r = await run(bins.gemini, ["--version"], env);
    if (r.notFound) return { agent, name, loggedIn: false, text: "找不到 gemini 指令", notFound: true, detail: firstLine(r.stderr), hint: installHint("gemini") };
    // 只看「登入檔存不存在」，不打開它；email 來自 google_accounts.json（不是憑證）
    const dir = geminiDir(env);
    const hasOauth = existsSync(path.join(dir, "oauth_creds.json"));
    const hasKey = Boolean(env.GEMINI_API_KEY || env.GOOGLE_API_KEY || env.GOOGLE_GENAI_USE_VERTEXAI);
    let who = null;
    try {
      const acc = JSON.parse(readFileSync(path.join(dir, "google_accounts.json"), "utf8"));
      if (typeof acc?.active === "string" && /@/.test(acc.active)) who = acc.active;
    } catch {}
    const ver = firstLine(r.stdout);
    if (hasOauth) return { agent, name, loggedIn: true, who, text: [who, "Google 帳號", ver && `v${ver.replace(/^v/i, "")}`].filter(Boolean).join("　") };
    if (hasKey) return { agent, name, loggedIn: true, text: "用 API 金鑰" };
    return { agent, name, loggedIn: false, text: "還沒登入" };
  }
  const r = await run(bins.codex, ["login", "status"], env);
  if (r.notFound) return { agent, name, loggedIn: false, text: "找不到 codex 指令", notFound: true, detail: firstLine(r.stderr), hint: installHint("codex") };
  if (r.code !== 0 && looksOldCli(`${r.stderr}\n${r.stdout}`)) return { agent, name, loggedIn: false, oldCli: true, unknown: true, text: "codex 版本太舊", detail: firstLine(`${r.stderr}\n${r.stdout}`), hint: updateHint("codex") };
  const text = `${r.stdout}\n${r.stderr}`.split("\n").map((l) => l.trim()).filter((l) => l && !/^WARNING/i.test(l)).join(" ");
  const loggedIn = r.code === 0 && !/not logged in/i.test(text);
  return { agent, name, loggedIn, text: loggedIn ? text || "已登入" : "還沒登入" };
}

/** 登入要用的指令（會開瀏覽器，要在看得到的終端機裡跑） */
export function loginArgs(agent, opts = {}) {
  if (agent === "gemini") return []; // Gemini CLI 沒有 login 子指令：開 gemini、選 Sign in with Google、再 /quit
  if (agent === "claude") return ["auth", "login", ...(opts.console ? ["--console"] : []), ...(opts.email ? ["--email", opts.email] : [])];
  return ["login", ...(opts.deviceAuth ? ["--device-auth"] : [])];
}
export function logoutArgs(agent) {
  return agent === "claude" ? ["auth", "logout"] : ["logout"];
}

/** Gemini 登出：刪掉這個帳號資料夾裡的 Google 登入檔（不讀內容） */
export function geminiLogout(env) {
  const dir = geminiDir(env);
  let removed = 0;
  for (const f of ["oauth_creds.json", "google_accounts.json"]) {
    const p = path.join(dir, f);
    if (existsSync(p)) {
      rmSync(p, { force: true });
      removed++;
    }
  }
  return { ok: true, removed };
}

function firstLine(text) {
  return String(text ?? "").split("\n").map((l) => l.trim()).filter((l) => l && !/^WARNING/i.test(l))[0] ?? "";
}

/** 這個 claude 有沒有 `claude auth login`（舊版沒有，要改用 claude 裡的 /login） */
export async function claudeHasAuth(bin, env) {
  const r = await run(bin, ["auth", "--help"], env, 15000);
  if (r.notFound) return { ok: false, notFound: true, detail: firstLine(r.stderr) };
  const text = `${r.stdout}\n${r.stderr}`;
  return { ok: /\blogin\b/i.test(text) && !looksOldCli(text), detail: firstLine(text) };
}

/**
 * 在目前這個終端機裡登入／登出（使用者看得到、可以操作）。
 * 錯誤訊息（stderr）一邊照常顯示，一邊留最後一段，登入失敗時可以給啟動頁看。
 */
export function runInteractive(bin, args, env) {
  return new Promise((resolve) => {
    const plan = spawnPlan(bin, args);
    if (!plan.launcher.file && process.platform !== "win32") return resolve({ code: -1, notFound: true, error: `找不到 ${bin} 指令` });
    let child;
    let tail = "";
    try {
      // no-timeout: 互動登入，畫面在你的終端機，等你自己操作完
      child = spawn(plan.cmd, plan.args, { shell: plan.shell, env: plan.env(env), stdio: ["inherit", "inherit", "pipe"] });
    } catch (err) {
      return resolve({ code: -1, error: String(err), notFound: looksNotFound(String(err)) });
    }
    child.stderr.on("data", (d) => {
      process.stderr.write(d);
      tail = (tail + d.toString("utf8")).slice(-2000);
    });
    child.on("error", (err) => resolve({ code: -1, error: String(err), notFound: looksNotFound(String(err)) }));
    child.on("close", (code) => resolve({ code, stderr: tail.trim(), notFound: process.platform === "win32" ? code === 9009 : code === 127 }));
  });
}

export { run as runQuiet };
