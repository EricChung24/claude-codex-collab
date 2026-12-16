// ── 可以選的模型 ─────────────────────────────────────────────
// Claude Code 沒有列出模型的指令，用 models.json 的清單；
// Codex 會先問 codex 自己（codex debug models），問不到才用 models.json。
// 子代理預設用「比主代理低一階」的模型：models.json 的 families 由強到弱排，往下一族。

import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnPlan } from "./launch.mjs";

export const MODEL_RE = /^[\w.:\-/[\]]{1,80}$/;

const DEFAULTS = {
  claude: {
    families: ["fable", "opus", "sonnet", "haiku"],
    list: [
      { id: "fable", label: "Fable（最新、最強）" },
      { id: "opus", label: "Opus" },
      { id: "sonnet", label: "Sonnet" },
      { id: "haiku", label: "Haiku" },
    ],
    subWhenDefault: "sonnet",
  },
  codex: {
    families: ["astra", "sol", "terra", "luna"],
    list: [
      { id: "gpt-6.3-astra", label: "GPT-6.3-Astra" },
      { id: "gpt-6.2-sol", label: "GPT-6.2-Sol" },
      { id: "gpt-6-luna", label: "GPT-6-Luna" },
    ],
    subWhenDefault: "gpt-6.2-sol",
  },
};

export function loadModelSettings(toolDir) {
  const out = structuredClone(DEFAULTS);
  try {
    const data = JSON.parse(readFileSync(path.join(toolDir, "models.json"), "utf8"));
    for (const agent of ["claude", "codex"]) {
      const d = data?.[agent];
      if (!d) continue;
      if (Array.isArray(d.families) && d.families.every((f) => typeof f === "string")) out[agent].families = d.families.map((f) => f.toLowerCase());
      if (Array.isArray(d.list)) {
        const list = d.list.map((m) => (typeof m === "string" ? { id: m, label: m } : m)).filter((m) => m && MODEL_RE.test(String(m.id)));
        if (list.length) out[agent].list = list.map((m) => ({ id: String(m.id), label: String(m.label || m.id) }));
      }
      if (typeof d.subWhenDefault === "string" && (d.subWhenDefault === "" || MODEL_RE.test(d.subWhenDefault))) out[agent].subWhenDefault = d.subWhenDefault;
    }
  } catch {
    /* 沒有檔案或寫壞了：用內建的 */
  }
  return out;
}

/** 模型屬於哪一族（看名稱裡有沒有那個字） */
export function familyOf(model, families) {
  const m = String(model ?? "").toLowerCase();
  if (!m) return -1;
  return families.findIndex((f) => m.split(/[^a-z0-9]+/).includes(f) || m.includes(f));
}

/**
 * 子代理用哪個模型。
 * sub 有指定就用；沒指定（自動）就往下一族找清單裡的第一個。
 * 回傳 { model, how }：how 是給人看的說明
 */
export function subModelFor({ lead, sub, list, families, subWhenDefault }) {
  if (sub) return { model: sub, how: "你指定的" };
  if (!lead) return subWhenDefault ? { model: subWhenDefault, how: "主代理用預設，子代理用設定裡的" } : { model: "", how: "跟主代理一樣用預設" };
  const i = familyOf(lead, families);
  if (i < 0) return { model: lead, how: "認不出主代理是哪一族，用一樣的" };
  for (let j = i + 1; j < families.length; j++) {
    const hit = list.find((m) => familyOf(m.id, families) === j);
    if (hit) return { model: hit.id, how: "比主代理低一階" };
  }
  return { model: lead, how: "主代理已經是最低一階，用一樣的" };
}

let codexCache = null; // { at, list, from }

/** 問 codex 有哪些模型；問不到用 models.json。回傳 { list, from } */
export function codexModels({ bin = "codex", env = process.env, toolDir, timeoutMs = 15_000, refresh = false } = {}) {
  if (!refresh && codexCache && Date.now() - codexCache.at < 10 * 60_000) return Promise.resolve(codexCache);
  const fallback = { list: loadModelSettings(toolDir).codex.list, from: "models.json" };
  const tryOnce = (extra) =>
    new Promise((resolve) => {
      let plan;
      try {
        plan = spawnPlan(bin, ["debug", "models", ...extra], { env });
      } catch {
        return resolve(null);
      }
      if (!plan || plan.launcher?.kind === "missing") return resolve(null);
      const e = { ...plan.env(env) };
      delete e.OPENAI_API_KEY;
      delete e.CODEX_API_KEY;
      execFile(plan.cmd, plan.args, { env: e, timeout: timeoutMs, maxBuffer: 32 * 1024 * 1024, windowsHide: true, shell: plan.shell }, (err, stdout) => {
        if (err && !stdout) return resolve(null);
        resolve(parseCodexCatalog(stdout));
      });
    });
  return (async () => {
    const live = (await tryOnce([])) ?? (await tryOnce(["--bundled"]));
    codexCache = live?.length ? { at: Date.now(), list: live, from: "codex" } : { at: Date.now(), ...fallback };
    return codexCache;
  })();
}

export function parseCodexCatalog(text) {
  try {
    const j = JSON.parse(String(text).slice(String(text).indexOf("{")));
    const models = Array.isArray(j) ? j : j.models;
    if (!Array.isArray(models)) return null;
    return models
      .filter((m) => m && typeof m.slug === "string" && MODEL_RE.test(m.slug) && (m.visibility ?? "list") === "list")
      .sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99))
      .map((m) => ({ id: m.slug, label: m.display_name && m.display_name !== m.slug ? `${m.display_name}` : m.slug, note: String(m.description ?? "").slice(0, 80) }));
  } catch {
    return null;
  }
}

/** 一個模型名稱是不是「這個模型不能用」的錯誤 */
export function looksModelUnavailable(text) {
  return /(model|模型).{0,80}(not (found|available|supported|exist)|does ?n[o']t exist|unknown|invalid|unsupported|no access|not have access|isn't available|is not available)|(unknown|invalid|unsupported) model|model_not_found/i.test(String(text ?? ""));
}

// ── 每個工作資料夾記住上次選的模型 ──
function prefsFile(env = process.env) {
  const base = env.COLLAB_ACCOUNTS_DIR ? path.dirname(path.resolve(env.COLLAB_ACCOUNTS_DIR)) : path.join(os.homedir(), ".claude-codex-collab");
  return path.join(base, "workspace-prefs.json");
}
const PREF_KEYS = ["claudeModel", "codexModel", "claudeSubModel", "codexSubModel"];
const keyOf = (ws) => (process.platform === "win32" || process.platform === "darwin" ? path.resolve(ws).toLowerCase() : path.resolve(ws));

export function readPrefs(ws) {
  try {
    const all = JSON.parse(readFileSync(prefsFile(), "utf8"));
    const p = all?.[keyOf(ws)];
    if (!p) return {};
    return Object.fromEntries(PREF_KEYS.filter((k) => typeof p[k] === "string" && (p[k] === "" || MODEL_RE.test(p[k]))).map((k) => [k, p[k]]));
  } catch {
    return {};
  }
}

export function savePrefs(ws, prefs) {
  const f = prefsFile();
  let all = {};
  try {
    all = JSON.parse(readFileSync(f, "utf8")) || {};
  } catch {}
  const entry = { at: Date.now() };
  for (const k of PREF_KEYS) entry[k] = typeof prefs[k] === "string" && (prefs[k] === "" || MODEL_RE.test(prefs[k])) ? prefs[k] : "";
  all[keyOf(ws)] = entry;
  const keys = Object.keys(all).sort((a, b) => (all[b].at ?? 0) - (all[a].at ?? 0)).slice(0, 60);
  try {
    if (!existsSync(path.dirname(f))) mkdirSync(path.dirname(f), { recursive: true });
    writeFileSync(f, JSON.stringify(Object.fromEntries(keys.map((k) => [k, all[k]])), null, 2));
  } catch {}
}
