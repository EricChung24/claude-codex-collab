// ── API 金鑰：交給系統的保險箱 ───────────────────────────────
// 比喻：金鑰不放在 SoCollab 的抽屜裡，而是鎖進電腦自己的保險箱，只有你的登入帳號打得開。
//
//   Windows：Windows 自己的加密（DPAPI，和「認證管理員」同一套保護；只有你的 Windows 帳號解得開）
//   Mac：鑰匙圈（Keychain）
//   Linux：有 secret-tool 就用系統的金鑰圈；沒有就用本機加密檔（防不了能登入你帳號的人，只是不會是明文）
//
// 規則：
//   - 金鑰只會出現在「啟動 AI 的那個子程序的環境變數」裡；不寫進專案、.collab、日誌、報告、PDF，也不放進給 AI 的工單
//   - 畫面和設定檔只看得到末四碼
//   - 傳金鑰給系統工具時走標準輸入，不放在指令參數裡（別的程式看得到參數）

import { spawn } from "node:child_process";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readJson, settingsHome, writeJson } from "./home.mjs";

export const KEY_AGENTS = ["claude", "codex", "gemini"];
/** 開啟 API key 模式時，子程序拿到哪些環境變數 */
export const KEY_ENV = {
  claude: ["ANTHROPIC_API_KEY"],
  codex: ["CODEX_API_KEY", "OPENAI_API_KEY"],
  gemini: ["GEMINI_API_KEY"],
};
export const KEY_RE = /^[A-Za-z0-9_\-.:]{16,300}$/;
export const last4 = (k) => String(k ?? "").slice(-4);
export const maskKey = (k) => (k ? `…${last4(k)}` : "");

const SERVICE = "socollab";

/** 用哪一種保險箱（測試可以用 COLLAB_KEYSTORE=file 強制用加密檔） */
export function backendName(env = process.env, platform = process.platform) {
  if (env.COLLAB_KEYSTORE === "file") return "file";
  if (platform === "win32") return "dpapi";
  if (platform === "darwin") return "keychain";
  return env.COLLAB_KEYSTORE === "secret-tool" || hasSecretTool(env) ? "secret-tool" : "file";
}
let secretToolCache;
function hasSecretTool(env) {
  if (secretToolCache !== undefined) return secretToolCache;
  const dirs = String(env.PATH ?? "").split(path.delimiter);
  secretToolCache = dirs.some((d) => d && existsSync(path.join(d, "secret-tool")));
  return secretToolCache;
}

function run(cmd, args, input, env = process.env) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(cmd, args, { env, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
    } catch (e) {
      return resolve({ code: -1, out: "", err: String(e) });
    }
    let out = "";
    let err = "";
    // 鑰匙圈可能跳出要你確認的視窗：最多等 30 秒，不能讓整個程式無聲卡住
    const timer = setTimeout(() => { err += "timed out after 30s"; try { child.kill(); } catch {} }, Number(env.COLLAB_KEYSTORE_TIMEOUT_MS ?? 30000));
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => { clearTimeout(timer); resolve({ code: -1, out, err: err + String(e) }); });
    child.on("close", (code) => { clearTimeout(timer); resolve({ code, out, err }); });
    child.stdin.end(input ?? "");
  });
}

const keyDir = (env) => path.join(settingsHome(env), "keys");
const psEncode = (script) => Buffer.from(script, "utf16le").toString("base64");
const ps = (script, input, env) => run("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", psEncode(script)], input, env);

// ── 本機加密檔（Linux 沒有 secret-tool 時、或測試）：AES-256-GCM，鑰匙另外一個檔，兩個都只有你讀得到 ──
function masterKey(env) {
  const f = path.join(keyDir(env), ".master");
  if (existsSync(f)) return readFileSync(f);
  mkdirSync(keyDir(env), { recursive: true, mode: 0o700 });
  const k = randomBytes(32);
  writeFileSync(f, k, { mode: 0o600 });
  try { chmodSync(f, 0o600); } catch {}
  return k;
}
const fileOf = (agent, env, ext) => path.join(keyDir(env), `${agent}.${ext}`);

const BACKENDS = {
  file: {
    async set(agent, key, env) {
      const iv = randomBytes(12);
      const c = createCipheriv("aes-256-gcm", masterKey(env), iv);
      const data = Buffer.concat([c.update(key, "utf8"), c.final()]);
      const f = fileOf(agent, env, "enc");
      writeFileSync(f, JSON.stringify({ v: 1, iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") }), { mode: 0o600 });
      try { chmodSync(f, 0o600); } catch {}
      return { ok: true };
    },
    async get(agent, env) {
      try {
        const j = JSON.parse(readFileSync(fileOf(agent, env, "enc"), "utf8"));
        const d = createDecipheriv("aes-256-gcm", masterKey(env), Buffer.from(j.iv, "base64"));
        d.setAuthTag(Buffer.from(j.tag, "base64"));
        return Buffer.concat([d.update(Buffer.from(j.data, "base64")), d.final()]).toString("utf8");
      } catch {
        return null;
      }
    },
    async remove(agent, env) {
      rmSync(fileOf(agent, env, "enc"), { force: true });
      return { ok: true };
    },
  },
  dpapi: {
    async set(agent, key, env) {
      mkdirSync(keyDir(env), { recursive: true });
      const r = await ps(
        "$s=[Console]::In.ReadToEnd().Trim();$ss=ConvertTo-SecureString $s -AsPlainText -Force;ConvertFrom-SecureString $ss | Set-Content -LiteralPath $env:SOKEY_FILE -Encoding ascii",
        key, { ...env, SOKEY_FILE: fileOf(agent, env, "dpapi") });
      return r.code === 0 ? { ok: true } : { ok: false, error: r.err.trim().split("\n")[0] || `powershell exit ${r.code}` };
    },
    async get(agent, env) {
      const f = fileOf(agent, env, "dpapi");
      if (!existsSync(f)) return null;
      const r = await ps(
        "$e=(Get-Content -Raw -LiteralPath $env:SOKEY_FILE).Trim();$ss=ConvertTo-SecureString $e;$b=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($ss);try{[Console]::Out.Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($b))}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b)}",
        "", { ...env, SOKEY_FILE: f });
      return r.code === 0 && KEY_RE.test(r.out.trim()) ? r.out.trim() : null;
    },
    async remove(agent, env) {
      rmSync(fileOf(agent, env, "dpapi"), { force: true });
      return { ok: true };
    },
  },
  keychain: {
    // 用 security -i 從標準輸入讀指令，金鑰不會出現在指令參數裡（KEY_RE 保證沒有引號、空白）
    async set(agent, key, env) {
      const r = await run("/usr/bin/security", ["-i"], `add-generic-password -U -s ${SERVICE} -a ${agent} -l SoCollab-${agent} -w ${key}\n`, env);
      return r.code === 0 && !/error|fail/i.test(r.err) ? { ok: true } : { ok: false, error: r.err.trim().split("\n")[0] || `security exit ${r.code}` };
    },
    async get(agent, env) {
      const r = await run("/usr/bin/security", ["find-generic-password", "-s", SERVICE, "-a", agent, "-w"], "", env);
      return r.code === 0 && KEY_RE.test(r.out.trim()) ? r.out.trim() : null;
    },
    async remove(agent, env) {
      await run("/usr/bin/security", ["delete-generic-password", "-s", SERVICE, "-a", agent], "", env);
      return { ok: true };
    },
  },
  "secret-tool": {
    async set(agent, key, env) {
      const r = await run("secret-tool", ["store", `--label=SoCollab ${agent}`, "service", SERVICE, "account", agent], key, env);
      return r.code === 0 ? { ok: true } : { ok: false, error: r.err.trim().split("\n")[0] || `secret-tool exit ${r.code}` };
    },
    async get(agent, env) {
      const r = await run("secret-tool", ["lookup", "service", SERVICE, "account", agent], "", env);
      return r.code === 0 && KEY_RE.test(r.out.trim()) ? r.out.trim() : null;
    },
    async remove(agent, env) {
      await run("secret-tool", ["clear", "service", SERVICE, "account", agent], "", env);
      return { ok: true };
    },
  },
};

// ── 每個 AI 用方案帳號還是 API key（auth.json 只記模式和末四碼） ──
export function readAuth(env = process.env) {
  const a = readJson("auth.json", {}, env) || {};
  const out = {};
  for (const ag of KEY_AGENTS) {
    const x = a[ag] ?? {};
    out[ag] = { mode: x.mode === "key" ? "key" : "plan", last4: typeof x.last4 === "string" ? x.last4.slice(-4) : "", backend: typeof x.backend === "string" ? x.backend : "" };
  }
  return out;
}
function writeAuth(all, env) {
  writeJson("auth.json", all, { env, private: true });
}

export async function setKey(agent, key, env = process.env) {
  if (!KEY_AGENTS.includes(agent)) return { ok: false, error: "agent" };
  const k = String(key ?? "").trim();
  if (!KEY_RE.test(k)) return { ok: false, error: "format" };
  const be = backendName(env);
  const r = await BACKENDS[be].set(agent, k, env);
  if (!r.ok) return { ok: false, error: r.error, backend: be };
  const all = readAuth(env);
  all[agent] = { mode: "key", last4: last4(k), backend: be };
  writeAuth(all, env);
  return { ok: true, last4: last4(k), backend: be };
}
export async function getKey(agent, env = process.env) {
  const a = readAuth(env)[agent];
  const be = a?.backend && BACKENDS[a.backend] ? a.backend : backendName(env);
  return BACKENDS[be].get(agent, env);
}
export async function removeKey(agent, env = process.env) {
  if (!KEY_AGENTS.includes(agent)) return { ok: false, error: "agent" };
  const a = readAuth(env);
  const be = a[agent].backend && BACKENDS[a[agent].backend] ? a[agent].backend : backendName(env);
  await BACKENDS[be].remove(agent, env);
  a[agent] = { mode: "plan", last4: "", backend: "" };
  writeAuth(a, env);
  return { ok: true };
}
/** 只切換模式（金鑰留著） */
export function setMode(agent, mode, env = process.env) {
  if (!KEY_AGENTS.includes(agent) || !["plan", "key"].includes(mode)) return { ok: false, error: "agent" };
  const a = readAuth(env);
  if (mode === "key" && !a[agent].last4) return { ok: false, error: "nokey" };
  a[agent].mode = mode;
  writeAuth(a, env);
  return { ok: true };
}

// ── 不讓金鑰跑進日誌、畫面、報告 ──
const SECRETS = new Set();
export function addSecret(k) {
  if (typeof k === "string" && k.length >= 16) SECRETS.add(k);
}
export function redact(s) {
  if (!SECRETS.size || typeof s !== "string") return s;
  let out = s;
  for (const k of SECRETS) if (out.includes(k)) out = out.split(k).join(`[API key …${last4(k)}]`);
  return out;
}
