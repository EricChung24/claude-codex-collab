// ── 自訂 AI：填一行指令，就能讓別的終端機 AI 上場 ─────────────
// 比喻：原本辦公室只有三位固定同事（Claude、Codex、Gemini）。
// 現在可以登記一位「約聘同事」：給他一個名字、告訴櫃台怎麼找到他（一行指令），
// 他就能接規劃、審查或實作的棒子。工單照樣交給他，他回報的文字照樣寫進交接簿。
//
// 寫法：名字=指令，例如
//   OpenCode=opencode run
//   Qwen=qwen -p "照 stdin 的工單做"
//   Aider=aider --yes-always --message-file {prompt_file}
// 工單怎麼交給他：
//   - 預設從 stdin 送進去（大部分終端機 AI 都吃這種）
//   - 指令裡寫 {prompt_file}：換成一個暫存檔的路徑，檔案內容就是工單
//   - 指令裡寫 {prompt}：工單本身當成一個參數（工單很長，Windows 上可能太長，盡量用前兩種）
// 不經過 shell，所以 | > & 這些符號不會被當成指令；要用就自己寫一個小腳本再填腳本。

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export const BUILTIN_AI = ["Claude", "Codex", "Gemini"];
const RESERVED = new Set(["claude", "codex", "gemini", "next", "pm", "mock", "all", "default", "none"]);
export const NAME_RE = /^[A-Za-z][A-Za-z0-9 _-]{0,19}$/;
export const MAX_CUSTOM = 6;

/** 把指令切成一段一段（支援 "雙引號" 和 '單引號'，不經過 shell） */
export function splitCommand(cmd) {
  const out = [];
  let cur = "", q = null, has = false;
  for (const ch of String(cmd ?? "")) {
    if (q) {
      if (ch === q) q = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") { q = ch; has = true; }
    else if (/\s/.test(ch)) { if (cur || has) out.push(cur); cur = ""; has = false; }
    else cur += ch;
  }
  if (q) return null; // 引號沒有關起來
  if (cur || has) out.push(cur);
  return out;
}

/** 「名字=指令」→ { name, command, bin, args } 或 { error } */
export function parseAgentSpec(spec, { lang = "zh" } = {}) {
  const L = (zh, en) => (lang === "en" ? en : zh);
  const s = String(spec ?? "").trim();
  const i = s.indexOf("=");
  if (i <= 0) return { error: L("要寫成「名字=指令」，例如 OpenCode=opencode run", 'Write it as "name=command", e.g. OpenCode=opencode run') };
  return checkAgent({ name: s.slice(0, i).trim(), command: s.slice(i + 1).trim() }, { lang });
}

/** 檢查一筆自訂 AI 的設定 */
export function checkAgent(a, { lang = "zh" } = {}) {
  const L = (zh, en) => (lang === "en" ? en : zh);
  const name = String(a?.name ?? "").trim();
  const command = String(a?.command ?? "").trim();
  if (!NAME_RE.test(name)) return { error: L(`名字「${name}」不行：要英文字母開頭，只用英文、數字、空白、- 或 _，最多 20 個字`, `The name "${name}" won't work: start with a letter and use only letters, digits, spaces, - or _ (20 characters max)`) };
  if (RESERVED.has(name.toLowerCase())) return { error: L(`「${name}」是內建的名字，換一個`, `"${name}" is a built-in name; pick another`) };
  if (!command) return { error: L("指令是空的", "The command is empty") };
  if (command.length > 400) return { error: L("指令太長了（最多 400 字）", "The command is too long (400 characters max)") };
  if (/[\r\n\0]/.test(command)) return { error: L("指令只能有一行", "The command must be one line") };
  const parts = splitCommand(command);
  if (!parts || !parts.length || !parts[0]) return { error: L("指令看不懂（引號有沒有關起來？）", "Couldn't read the command (is a quote left open?)") };
  return { name, command, bin: parts[0], args: parts.slice(1) };
}

// ── 存在 ~/.claude-codex-collab/agents.json（只存名字和指令，不存任何金鑰） ──
export function agentsFile(env = process.env) {
  const base = env.COLLAB_ACCOUNTS_DIR ? path.dirname(path.resolve(env.COLLAB_ACCOUNTS_DIR)) : path.join(os.homedir(), ".claude-codex-collab");
  return path.join(base, "agents.json");
}
export function loadAgents(env = process.env) {
  try {
    const list = JSON.parse(readFileSync(agentsFile(env), "utf8"));
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const x of list) {
      const a = checkAgent(x);
      if (a.error || seen.has(a.name.toLowerCase())) continue;
      seen.add(a.name.toLowerCase());
      out.push(a);
      if (out.length >= MAX_CUSTOM) break;
    }
    return out;
  } catch {
    return [];
  }
}
export function saveAgents(list, env = process.env) {
  const f = agentsFile(env);
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, JSON.stringify(list.map((a) => ({ name: a.name, command: a.command })), null, 2) + "\n", "utf8");
}
/** 新增或更新一位（同名就換掉指令） */
export function upsertAgent(spec, { env = process.env, lang = "zh" } = {}) {
  const L = (zh, en) => (lang === "en" ? en : zh);
  const a = typeof spec === "string" ? parseAgentSpec(spec, { lang }) : checkAgent(spec, { lang });
  if (a.error) return { ok: false, error: a.error };
  const list = loadAgents(env);
  const i = list.findIndex((x) => x.name.toLowerCase() === a.name.toLowerCase());
  if (i < 0 && list.length >= MAX_CUSTOM) return { ok: false, error: L(`自訂 AI 最多 ${MAX_CUSTOM} 位`, `${MAX_CUSTOM} custom AIs at most`) };
  if (i >= 0) list[i] = a; else list.push(a);
  saveAgents(list, env);
  return { ok: true, agent: a, list };
}
export function removeAgent(name, { env = process.env } = {}) {
  const list = loadAgents(env);
  const next = list.filter((x) => x.name.toLowerCase() !== String(name ?? "").trim().toLowerCase());
  if (next.length === list.length) return { ok: false };
  saveAgents(next, env);
  return { ok: true, list: next };
}

/** 合併：存好的 + 這次用 --agent 臨時加的（同名以這次的為準） */
export function mergeAgents(saved, extra) {
  // 這次臨時加的排前面，存好的已經滿了也一定用得到
  const map = new Map(extra.map((a) => [a.name.toLowerCase(), a]));
  for (const a of saved) if (!map.has(a.name.toLowerCase())) map.set(a.name.toLowerCase(), a);
  return [...map.values()].slice(0, Math.max(MAX_CUSTOM, extra.length));
}

/** 把工單放進指令：{prompt_file} 換成暫存檔、{prompt} 換成工單本身；都沒有就從 stdin 送 */
export function buildInvocation(agent, prompt, { tmpDir = os.tmpdir(), tag = "turn" } = {}) {
  let file = null;
  let stdin = true;
  const args = agent.args.map((x) => {
    if (x.includes("{prompt_file}")) {
      if (!file) {
        mkdirSync(tmpDir, { recursive: true });
        file = path.join(tmpDir, `socollab-${String(tag).replace(/[^\w-]/g, "")}-${process.pid}-${Date.now()}.md`);
        writeFileSync(file, prompt, "utf8");
      }
      stdin = false;
      return x.split("{prompt_file}").join(file);
    }
    if (x.includes("{prompt}")) {
      stdin = false;
      return x.split("{prompt}").join(prompt);
    }
    return x;
  });
  return { bin: agent.bin, args, stdin: stdin ? prompt : "", file };
}

/** 終端機的顏色碼、游標控制碼拿掉，只留文字 */
export function stripAnsi(s) {
  return String(s ?? "").replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, "").replace(/\x1b\][^\x07]*(\x07|\x1b\\)/g, "").replace(/\r(?!\n)/g, "");
}

/** 自訂 AI 的終端機顏色：照名字固定挑一個（綠色系，和三位內建 AI 分得開） */
export function consoleColor(name) {
  const codes = [42, 48, 79, 84, 115, 121];
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `\x1b[38;5;${codes[h % codes.length]}m`;
}

export const isCustom = (name) => !!name && !BUILTIN_AI.includes(name);

/** 是不是找得到這個指令（給健檢用）；路徑就看檔案在不在，名字就在 PATH 裡找 */
export function findOnPath(bin, env = process.env) {
  if (!bin) return false;
  if (/[\\/]/.test(bin)) return existsSync(bin);
  const exts = process.platform === "win32" ? ["", ...(env.PATHEXT || ".EXE;.CMD;.BAT;.COM").split(";").map((x) => x.toLowerCase())] : [""];
  for (const dir of String(env.PATH || env.Path || "").split(path.delimiter)) {
    if (!dir) continue;
    for (const e of exts) if (existsSync(path.join(dir, bin + e))) return true;
  }
  return false;
}
