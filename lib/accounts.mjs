// ── 帳號切換 ─────────────────────────────────────────────────
// 比喻：同一台電腦上放好幾個「鑰匙圈」，每個鑰匙圈掛一組 Claude 或 Codex 的登入。
// 要換人就換鑰匙圈，不用每次登出再登入。
//
// 做法（只用兩個工具官方提供的方式）：
//   - Claude Code：環境變數 CLAUDE_CONFIG_DIR 指到哪個資料夾，就用那個資料夾裡的登入
//   - Codex：環境變數 CODEX_HOME 指到哪個資料夾，就用那個資料夾裡的登入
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
import { spawnPlan } from "./launch.mjs";

export const AGENTS = ["claude", "codex"];
export const AGENT_LABEL = { claude: "Claude Code", codex: "Codex" };
const ENV_VAR = { claude: "CLAUDE_CONFIG_DIR", codex: "CODEX_HOME" };
const KEY_VARS = ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "OPENAI_API_KEY", "CODEX_API_KEY"];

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

/** 跑一個指令，收集輸出（不互動） */
function run(bin, args, env, timeoutMs = 20000) {
  return new Promise((resolve) => {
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
      resolve({ code, stdout: stdout.trim(), stderr: stderr.trim(), notFound: /ENOENT|is not recognized|不是內部或外部命令|command not found/i.test(stderr) });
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
    if (r.notFound) return { agent, name, loggedIn: false, text: "找不到 claude 指令", notFound: true };
    let info = null;
    try {
      info = JSON.parse(r.stdout);
    } catch {}
    if (!info) return { agent, name, loggedIn: false, unknown: true, text: (r.stderr || r.stdout).split("\n")[0] || "看不出來" };
    const who = info.email ?? info.account?.email ?? info.emailAddress ?? info.oauthAccount?.emailAddress ?? null;
    const org = info.orgName ?? info.organizationName ?? info.oauthAccount?.organizationName ?? null;
    const plan = info.subscriptionType ?? info.planType ?? null;
    const bits = [who, org, plan, info.authMethod && info.authMethod !== "none" ? `方式：${info.authMethod}` : null].filter(Boolean);
    return { agent, name, loggedIn: Boolean(info.loggedIn), who, text: info.loggedIn ? bits.join("　") || "已登入" : "還沒登入" };
  }
  const r = await run(bins.codex, ["login", "status"], env);
  if (r.notFound) return { agent, name, loggedIn: false, text: "找不到 codex 指令", notFound: true };
  const text = `${r.stdout}\n${r.stderr}`.split("\n").map((l) => l.trim()).filter((l) => l && !/^WARNING/i.test(l)).join(" ");
  const loggedIn = r.code === 0 && !/not logged in/i.test(text);
  return { agent, name, loggedIn, text: loggedIn ? text || "已登入" : "還沒登入" };
}

/** 登入要用的指令（會開瀏覽器，要在看得到的終端機裡跑） */
export function loginArgs(agent, opts = {}) {
  if (agent === "claude") return ["auth", "login", ...(opts.console ? ["--console"] : []), ...(opts.email ? ["--email", opts.email] : [])];
  return ["login", ...(opts.deviceAuth ? ["--device-auth"] : [])];
}
export function logoutArgs(agent) {
  return agent === "claude" ? ["auth", "logout"] : ["logout"];
}

/** 在目前這個終端機裡登入／登出（使用者看得到、可以操作） */
export function runInteractive(bin, args, env) {
  return new Promise((resolve) => {
    const plan = spawnPlan(bin, args);
    let child;
    try {
      child = spawn(plan.cmd, plan.args, { shell: plan.shell, env, stdio: "inherit" });
    } catch (err) {
      return resolve({ code: -1, error: String(err) });
    }
    child.on("error", (err) => resolve({ code: -1, error: String(err) }));
    child.on("close", (code) => resolve({ code }));
  });
}

export { run as runQuiet };
