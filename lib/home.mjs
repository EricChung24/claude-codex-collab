// ── SoCollab 自己的設定放哪 ──────────────────────────────────
// 比喻：SoCollab 的程式資料夾像「借來的工具箱」，更新時整箱換新；
//       你的設定放在家裡另一個抽屜（家目錄的 .claude-codex-collab），換工具箱不會動到抽屜。
//
//   Windows：C:\Users\你\.claude-codex-collab
//   Mac / Linux：~/.claude-codex-collab
//
// 為什麼不搬到 %APPDATA% 或 ~/.config：從第一版起就放這裡，而且 Claude / Codex 的登入
// 是用「帳號資料夾的完整路徑」記的，搬家反而會讓人要重新登入。
// 這裡只放：帳號名字、選的模型和選項、範本、最近的資料夾；不放任何密碼。
// API 金鑰另外交給系統的保險箱（見 keystore.mjs），這裡只記末四碼。

import { randomBytes } from "node:crypto";
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** 設定資料夾（測試或特殊需求可以用 COLLAB_ACCOUNTS_DIR 指到 <別處>/accounts） */
export function settingsHome(env = process.env) {
  return env.COLLAB_ACCOUNTS_DIR ? path.dirname(path.resolve(env.COLLAB_ACCOUNTS_DIR)) : path.join(os.homedir(), ".claude-codex-collab");
}
export const settingsPath = (name, env = process.env) => path.join(settingsHome(env), name);

export function readJson(name, fallback = null, env = process.env) {
  try {
    const v = JSON.parse(readFileSync(settingsPath(name, env), "utf8"));
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
/** 寫一個設定檔；private 的話只有你自己讀得到（Mac/Linux 0600） */
export function writeJson(name, data, { env = process.env, private: priv = false } = {}) {
  const f = settingsPath(name, env);
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, JSON.stringify(data, null, 2) + "\n", { encoding: "utf8", mode: priv ? 0o600 : 0o644 });
  if (priv) try { chmodSync(f, 0o600); } catch {}
  return f;
}

/**
 * 啟動頁的通行碼：存在設定資料夾，重開或更新後舊的網頁分頁還能用。
 * 要換一組：node collab.mjs ui --new-token
 */
export function launcherToken({ renew = false, env = process.env } = {}) {
  const cur = readJson("launcher-token.json", null, env);
  if (!renew && typeof cur?.token === "string" && /^[0-9a-f]{24}$/.test(cur.token)) return cur.token;
  const token = randomBytes(12).toString("hex");
  try { writeJson("launcher-token.json", { token, at: new Date().toISOString() }, { env, private: true }); } catch {}
  return token;
}

/** 啟動頁上次的選項（不含目標、PRD 這些內容，只有開關和選單） */
const FORM_KEYS = {
  lead: /^[\w-]{1,32}$/, coder: /^[\w-]{1,32}$/, rounds: /^\d{1,2}$/, perm: /^(full|workspace|edits)$/,
  claudeWorkers: /^\d$/, codexWorkers: /^\d$/, geminiWorkers: /^\d$/,
  autoSwitch: /^(true|false)$/, spec: /^(true|false)$/, autoClose: /^(true|false)$/, learn: /^(true|false)$/, skills: /^(true|false)$/, guard: /^(true|false)$/, pipeline: /^(true|false)$/, swarm: /^(true|false)$/, secure: /^(true|false)$/,
  claudeAuth: /^(plan|key)$/, codexAuth: /^(plan|key)$/, geminiAuth: /^(plan|key)$/, budget: /^\d{0,9}$/,
};
export function readFormPrefs(env = process.env) {
  const p = readJson("launcher-prefs.json", {}, env);
  const out = {};
  for (const [k, re] of Object.entries(FORM_KEYS)) if (p && p[k] !== undefined && re.test(String(p[k]))) out[k] = String(p[k]);
  return out;
}
export function saveFormPrefs(form, env = process.env) {
  const out = {};
  for (const [k, re] of Object.entries(FORM_KEYS)) if (form?.[k] !== undefined && re.test(String(form[k]))) out[k] = String(form[k]);
  try { writeJson("launcher-prefs.json", out, { env }); } catch {}
  return out;
}

// ── 從舊位置搬過來（只補沒有的，絕不覆蓋） ──

/** 舊版把「你存的範本」直接寫進程式資料夾的 templates.json（git pull 會卡住）：把你自己加的搬出來 */
export function migrateAppTemplates(appDir, builtinNames, env = process.env) {
  const src = path.join(appDir, "templates.json");
  let list;
  try {
    const d = JSON.parse(readFileSync(src, "utf8"));
    list = Array.isArray(d) ? d : d?.templates;
  } catch {
    return { moved: 0 };
  }
  if (!Array.isArray(list)) return { moved: 0 };
  const builtin = new Set(builtinNames);
  const mine = list.filter((t) => t && typeof t.name === "string" && typeof t.goal === "string" && !builtin.has(t.name));
  if (!mine.length) return { moved: 0 };
  const cur = readJson("templates.json", { templates: [] }, env);
  const have = Array.isArray(cur?.templates) ? cur.templates : [];
  const add = mine.filter((t) => !have.some((h) => h.name === t.name));
  if (!add.length) return { moved: 0 };
  writeJson("templates.json", { templates: [...have, ...add].slice(0, 50) }, { env });
  return { moved: add.length };
}

/** 舊版請你直接改程式資料夾的 models.json：把你加的模型搬到設定資料夾的 models.json */
export function migrateAppModels(appDir, builtin, env = process.env) {
  let d;
  try {
    d = JSON.parse(readFileSync(path.join(appDir, "models.json"), "utf8"));
  } catch {
    return { moved: 0 };
  }
  const cur = readJson("models.json", {}, env) || {};
  let moved = 0;
  for (const agent of ["claude", "codex", "gemini"]) {
    const list = Array.isArray(d?.[agent]?.list) ? d[agent].list : [];
    const known = new Set([...(builtin[agent]?.list ?? []).map((m) => m.id), ...((cur[agent]?.list ?? []).map((m) => (typeof m === "string" ? m : m?.id)))]);
    const extra = list.map((m) => (typeof m === "string" ? { id: m, label: m } : m)).filter((m) => m && typeof m.id === "string" && !known.has(m.id));
    if (!extra.length) continue;
    cur[agent] = { ...(cur[agent] ?? {}), list: [...(cur[agent]?.list ?? []), ...extra] };
    moved += extra.length;
  }
  if (moved) writeJson("models.json", cur, { env });
  return { moved };
}

/**
 * 匯入另一個設定資料夾（例如舊電腦、備份、另一個使用者的 .claude-codex-collab）。
 * from 可以是 .claude-codex-collab 本身、它的 accounts 子資料夾，或舊的 SoCollab 程式資料夾。
 * 只複製這裡還沒有的東西；已經有的帳號、檔案一律不動。
 */
export function importSettings(from, { env = process.env, builtinTemplates = [], builtinModels = {} } = {}) {
  const src = path.resolve(String(from ?? ""));
  if (!existsSync(src) || !statSync(src).isDirectory()) return { ok: false, error: "nofolder", src };
  const home = settingsHome(env);
  if (path.resolve(src) === path.resolve(home)) return { ok: false, error: "same", src };
  const out = { ok: true, src, accounts: [], files: [], templates: 0, models: 0, skipped: [] };
  // 1) 舊的程式資料夾：有 collab.mjs
  if (existsSync(path.join(src, "collab.mjs"))) {
    out.templates = migrateAppTemplates(src, builtinTemplates, env).moved;
    out.models = migrateAppModels(src, builtinModels, env).moved;
    const inner = path.join(src, ".claude-codex-collab");
    if (!existsSync(inner)) return out;
    return mergeHome(inner, home, out);
  }
  // 2) accounts 子資料夾
  if (path.basename(src) === "accounts" && !existsSync(path.join(src, "accounts"))) return mergeHome(path.dirname(src), home, out, src);
  return mergeHome(src, home, out);
}

const HOME_FILES = ["settings.json", "agents.json", "recent.json", "workspace-prefs.json", "launcher-prefs.json", "templates.json", "models.json", "auth.json"];
function mergeHome(srcHome, home, out, accountsDir = path.join(srcHome, "accounts")) {
  mkdirSync(home, { recursive: true });
  for (const f of HOME_FILES) {
    const a = path.join(srcHome, f);
    const b = path.join(home, f);
    if (!existsSync(a)) continue;
    if (existsSync(b)) out.skipped.push(f);
    else {
      copyFileSync(a, b);
      out.files.push(f);
    }
  }
  const dstAcc = path.join(home, "accounts");
  for (const agent of ["claude", "codex", "gemini"]) {
    const base = path.join(accountsDir, agent);
    let names = [];
    try {
      names = readdirSync(base).filter((n) => /^[\p{L}\p{N}_-]{1,32}$/u.test(n) && n.toLowerCase() !== "default" && statSync(path.join(base, n)).isDirectory());
    } catch {}
    for (const n of names) {
      const to = path.join(dstAcc, agent, n);
      if (existsSync(to)) {
        out.skipped.push(`${agent}/${n}`);
        continue;
      }
      mkdirSync(path.dirname(to), { recursive: true });
      cpSync(path.join(base, n), to, { recursive: true, errorOnExist: true, force: false });
      out.accounts.push(`${agent}/${n}`);
    }
  }
  const act = path.join(accountsDir, "active.json");
  if (existsSync(act) && !existsSync(path.join(dstAcc, "active.json"))) {
    mkdirSync(dstAcc, { recursive: true });
    copyFileSync(act, path.join(dstAcc, "active.json"));
    out.files.push("accounts/active.json");
  }
  return out;
}

/** `node collab.mjs where` 用：每一樣東西放在哪、有沒有 */
export function whereInfo(env = process.env) {
  const home = settingsHome(env);
  const item = (k, rel) => ({ k, path: path.join(home, rel), has: existsSync(path.join(home, rel)) });
  return {
    home,
    items: [
      item("accounts", "accounts"),
      item("active", path.join("accounts", "active.json")),
      item("prefs", "launcher-prefs.json"),
      item("models", "workspace-prefs.json"),
      item("modelList", "models.json"),
      item("templates", "templates.json"),
      item("agents", "agents.json"),
      item("auth", "auth.json"),
      item("settings", "settings.json"),
    ],
  };
}
