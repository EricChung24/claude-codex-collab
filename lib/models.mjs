// ── 可以選的模型 ─────────────────────────────────────────────
// Claude Code 沒有列出模型的指令，用 models.json 的清單；
// Codex 會先問 codex 自己（codex debug models），再把 models.json 多的補上去。
// Gemini CLI 也沒有列出模型的指令，用 models.json 的清單（auto / pro / flash / flash-lite 是 CLI 的別名）。
// 子代理預設用「比主代理低一階」的模型：models.json 的 families 由強到弱排，往下一族。

import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { settingsHome } from "./home.mjs";
import { spawnPlan } from "./launch.mjs";

export const MODEL_RE = /^[\w.:\-/[\]]{1,80}$/;

const DEFAULTS = {
  claude: {
    families: ["fable", "opus", "sonnet", "haiku"],
    list: [
      { id: "fable", label: "Fable（最新版，最強，最難的長任務）" },
      { id: "claude-fable-5-2", label: "Fable 5.2（固定版本）" },
      { id: "opus", label: "Opus（最新版，推薦：規劃、審查、複雜的工作）" },
      { id: "opusplan", label: "Opus Plan（規劃用 Opus，動手用 Sonnet）" },
      { id: "opus[1m]", label: "Opus（100 萬 token 上下文）" },
      { id: "claude-opus-5-5", label: "Opus 5.5（固定版本）" },
      { id: "claude-opus-4-6", label: "Opus 4.6（舊版）" },
      { id: "sonnet", label: "Sonnet（最新版，快，日常寫程式）" },
      { id: "sonnet[1m]", label: "Sonnet（100 萬 token 上下文）" },
      { id: "claude-sonnet-5-5", label: "Sonnet 5.5（固定版本）" },
      { id: "claude-sonnet-5", label: "Sonnet 5（舊版）" },
      { id: "haiku", label: "Haiku（最新版，最快、最省）" },
      { id: "claude-haiku-5-5", label: "Haiku 5.5（固定版本）" },
      { id: "claude-haiku-4-5", label: "Haiku 4.5（舊版）" },
    ],
    subWhenDefault: "sonnet",
  },
  codex: {
    families: ["astra", "sol", "terra", "luna"],
    list: [
      { id: "gpt-6.3-astra", label: "GPT-6.3-Astra（推薦，最強）" },
      { id: "gpt-6.2-astra", label: "GPT-6.2-Astra（舊版）" },
      { id: "gpt-6-astra", label: "GPT-6-Astra（舊版）" },
      { id: "gpt-6.2-sol", label: "GPT-6.2-Sol（推薦，快，日常寫程式）" },
      { id: "gpt-6.1-sol", label: "GPT-6.1-Sol（舊版）" },
      { id: "gpt-6.1-terra", label: "GPT-6.1-Terra（快、省，需要 Codex CLI 0.159.0 以上）" },
      { id: "gpt-6-luna", label: "GPT-6-Luna（最快、最省）" },
    ],
    subWhenDefault: "gpt-6.2-sol",
  },
  gemini: {
    families: ["argon",  "pro",  "flash",  "lite"],
    list: [
      { id: "auto", label: "Auto（讓 Gemini CLI 自己挑）" },
      { id: "gemini-4-argon", label: "Gemini 4 Argon（最新旗艦，最強）" },
      { id: "pro", label: "Pro（CLI 別名，目前的 Pro 模型）" },
      { id: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro（預覽版）" },
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro（舊版）" },
      { id: "flash", label: "Flash（CLI 別名，快，日常寫程式）" },
      { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash（推薦，快又穩）" },
      { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash" },
      { id: "gemini-3-flash-preview", label: "Gemini 3 Flash（預覽版）" },
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash（舊版）" },
      { id: "flash-lite", label: "Flash-Lite（CLI 別名，最快、最省）" },
      { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite" },
      { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash-Lite" },
      { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite（舊版）" },
    ],
    subWhenDefault: "flash",
  },
};

export const BUILTIN_MODELS = DEFAULTS;

/**
 * 模型清單分兩層：
 *   1. 程式資料夾的 models.json：跟著版本更新（不要改它，git pull 才不會卡住）
 *   2. 設定資料夾的 models.json（~/.claude-codex-collab/models.json）：你自己加的模型，更新也不會丟
 */
export function loadModelSettings(toolDir, env = process.env) {
  const out = structuredClone(DEFAULTS);
  const layer = (data, add) => {
    for (const agent of ["claude", "codex", "gemini"]) {
      const d = data?.[agent];
      if (!d) continue;
      if (Array.isArray(d.families) && d.families.length && d.families.every((f) => typeof f === "string")) out[agent].families = d.families.map((f) => f.toLowerCase());
      if (Array.isArray(d.list)) {
        const list = d.list.map((m) => (typeof m === "string" ? { id: m, label: m } : m)).filter((m) => m && MODEL_RE.test(String(m.id))).map((m) => ({ id: String(m.id), label: String(m.label || m.id) }));
        if (add) out[agent].list = [...out[agent].list.filter((m) => !list.some((x) => x.id === m.id)), ...list];
        else if (list.length) out[agent].list = list;
      }
      if (typeof d.subWhenDefault === "string" && (d.subWhenDefault === "" || MODEL_RE.test(d.subWhenDefault))) out[agent].subWhenDefault = d.subWhenDefault;
    }
  };
  for (const [file, add] of [[toolDir && path.join(toolDir, "models.json"), false], [userModelsFile(env), true]]) {
    if (!file) continue;
    try {
      layer(JSON.parse(readFileSync(file, "utf8")), add);
    } catch {
      /* 沒有檔案或寫壞了：用內建的 */
    }
  }
  return out;
}
export const userModelsFile = (env = process.env) => path.join(settingsHome(env), "models.json");

/** 模型屬於哪一族（看名稱裡有沒有那個字）；同時符合好幾族時算最低的那族（flash-lite 算 lite） */
export function familyOf(model, families) {
  const m = String(model ?? "").toLowerCase();
  if (!m) return -1;
  let hit = -1;
  families.forEach((f, i) => {
    if (m.split(/[^a-z0-9]+/).includes(f) || m.includes(f)) hit = i;
  });
  return hit;
}

/**
 * 子代理用哪個模型。
 * sub 有指定就用；沒指定（自動）就往下一族找清單裡的第一個。
 * 回傳 { model, how }：how 是給人看的說明
 */
export function subModelFor({ lead, sub, list, families, subWhenDefault }) {
  if (sub) return { model: sub, how: "你指定的" };
  if (!lead || lead === "auto" || lead === "default") return subWhenDefault ? { model: subWhenDefault, how: process.env.SOCOLLAB_LANG === "en" ? "main agent uses the default, sub-agents use the setting" : "主代理用預設，子代理用設定裡的" } : { model: "", how: process.env.SOCOLLAB_LANG === "en" ? "default, same as the main agent" : "跟主代理一樣用預設" };
  const i = familyOf(lead, families);
  if (i < 0) return { model: lead, how: process.env.SOCOLLAB_LANG === "en" ? "main agent's family not recognized; using the same model" : "認不出主代理是哪一族，用一樣的" };
  for (let j = i + 1; j < families.length; j++) {
    const hit = list.find((m) => familyOf(m.id, families) === j);
    if (hit) return { model: hit.id, how: process.env.SOCOLLAB_LANG === "en" ? "one tier below the main agent" : "比主代理低一階" };
  }
  return { model: lead, how: process.env.SOCOLLAB_LANG === "en" ? "the main agent is already the lowest tier; using the same model" : "主代理已經是最低一階，用一樣的" };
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
    // codex 自己列的排前面，models.json 有、codex 沒列的補在後面（例如舊版、或 codex 版本比較舊時）
    const merged = live?.length ? [...live, ...fallback.list.filter((m) => !live.some((x) => x.id === m.id))] : null;
    codexCache = merged ? { at: Date.now(), list: merged, from: "codex" } : { at: Date.now(), ...fallback };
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
  const base = settingsHome(env);
  return path.join(base, "workspace-prefs.json");
}
const PREF_KEYS = ["claudeModel", "codexModel", "geminiModel", "claudeSubModel", "codexSubModel", "geminiSubModel"];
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
