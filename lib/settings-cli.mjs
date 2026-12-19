// ── 設定放哪、匯入舊設定、API 金鑰 ─────────────────────────
//   node collab.mjs where                       看你的設定存在哪（更新 SoCollab 不會動到）
//   node collab.mjs account import <資料夾>     從別的地方（舊電腦、備份、舊的 SoCollab 資料夾）匯入，不覆蓋
//   node collab.mjs account key                 每個 AI 用方案帳號還是 API key
//   node collab.mjs account key set <AI>        存 API key（輸入時不會顯示在畫面上）
//   node collab.mjs account key use <AI>        改用 API key（按用量計費）
//   node collab.mjs account key plan <AI>       改回方案帳號（金鑰留著）
//   node collab.mjs account key remove <AI>     刪掉金鑰，改回方案帳號

import { BUILTIN_MODELS } from "./models.mjs";
import { importSettings, whereInfo } from "./home.mjs";
import { KEY_AGENTS, backendName, readAuth, removeKey, setKey, setMode } from "./keystore.mjs";

const en = () => process.env.SOCOLLAB_LANG === "en";
const L = (zh, e) => (en() ? e : zh);
const BACKEND = {
  dpapi: () => L("Windows 加密（只有你的 Windows 帳號解得開）", "Windows encryption (only your Windows account can open it)"),
  keychain: () => L("Mac 鑰匙圈", "Mac Keychain"),
  "secret-tool": () => L("系統金鑰圈（secret-tool）", "system keyring (secret-tool)"),
  file: () => L("本機加密檔（只有你的帳號讀得到）", "local encrypted file (readable only by your account)"),
};
const NAMES = { claude: "Claude", codex: "Codex", gemini: "Gemini" };
const WHAT = {
  accounts: ["帳號資料夾（每個帳號自己的登入）", "Account folders (each account's own sign-in)"],
  active: ["每個 AI 目前用哪個帳號", "Which account each AI uses"],
  prefs: ["啟動頁上次的選項", "Launcher's last choices"],
  models: ["每個工作資料夾選的模型", "Models picked per workspace"],
  modelList: ["你自己加的模型", "Models you added"],
  templates: ["你存的範本", "Templates you saved"],
  agents: ["自訂 AI", "Custom AIs"],
  auth: ["方案或 API key（只記末四碼）", "Plan or API key (last 4 only)"],
  settings: ["語言、音效", "Language, sound"],
};

export function runWhereCli({ color = (_, t) => t } = {}) {
  const w = whereInfo();
  console.log(color("\x1b[1m", L("\nSoCollab 的設定存在這裡（更新、git pull、換 ZIP 都不會動到）：", "\nSoCollab keeps your settings here (updates, git pull and swapping the ZIP don't touch it):")));
  console.log("  " + w.home);
  for (const it of w.items) console.log(`  ${it.has ? color("\x1b[32m", "✓") : color("\x1b[2m", "·")} ${L(WHAT[it.k][0], WHAT[it.k][1])}${it.has ? "" : color("\x1b[2m", L("（還沒有）", " (none yet)"))}\n      ${color("\x1b[2m", it.path)}`);
  const a = readAuth();
  console.log(color("\x1b[1m", L("\n登入方式", "\nSign-in")));
  for (const ag of KEY_AGENTS) console.log(`  ${NAMES[ag].padEnd(7)} ${a[ag].mode === "key" ? L(`API key …${a[ag].last4}（按用量計費）`, `API key …${a[ag].last4} (billed by usage)`) : L("方案帳號", "plan account")}${a[ag].mode !== "key" && a[ag].last4 ? color("\x1b[2m", L(`　（有存金鑰 …${a[ag].last4}，沒在用）`, `  (key …${a[ag].last4} saved, not in use)`)) : ""}`);
  console.log(color("\x1b[2m", L("\nClaude / Codex / Gemini 平常的登入由它們自己保管（例如 ~/.claude、~/.codex、~/.gemini），也不在 SoCollab 資料夾裡。", "\nClaude / Codex / Gemini keep their usual sign-ins themselves (e.g. ~/.claude, ~/.codex, ~/.gemini), also outside the SoCollab folder.")));
  return 0;
}

export function runImportCli(from, { color = (_, t) => t, builtinTemplates = [] } = {}) {
  if (!from) {
    console.error(L("要告訴我從哪個資料夾匯入，例如：node collab.mjs account import D:\\舊的\\socollab", "Tell me which folder to import from, e.g. node collab.mjs account import D:\\old\\socollab"));
    return 2;
  }
  const r = importSettings(from, { builtinTemplates, builtinModels: BUILTIN_MODELS });
  if (!r.ok) {
    console.error(r.error === "same" ? L("那就是現在的設定資料夾，不用匯入", "That is already your settings folder") : L(`找不到資料夾：${r.src}`, `Folder not found: ${r.src}`));
    return 2;
  }
  const bits = [];
  if (r.accounts.length) bits.push(L(`帳號 ${r.accounts.join("、")}`, `accounts ${r.accounts.join(", ")}`));
  if (r.files.length) bits.push(L(`設定檔 ${r.files.join("、")}`, `files ${r.files.join(", ")}`));
  if (r.templates) bits.push(L(`範本 ${r.templates} 個`, `${r.templates} templates`));
  if (r.models) bits.push(L(`模型 ${r.models} 個`, `${r.models} models`));
  console.log(bits.length ? color("\x1b[32m", L(`✓ 匯入了：${bits.join("；")}`, `✓ Imported: ${bits.join("; ")}`)) : L("沒有要匯入的東西（可能都已經有了）", "Nothing to import (you may already have it all)"));
  if (r.skipped.length) console.log(color("\x1b[2m", L(`已經有、沒動的：${r.skipped.join("、")}`, `Already here, left alone: ${r.skipped.join(", ")}`)));
  if (r.accounts.length) console.log(color("\x1b[2m", L("提醒：從別台電腦搬來的帳號，Mac 上可能還是要重登一次（Mac 把登入放在鑰匙圈）。用 node collab.mjs account 看狀態。", "Note: accounts moved from another computer may still need one sign-in on a Mac (Mac keeps sign-ins in the Keychain). Check with node collab.mjs account.")));
  return 0;
}

/** 讀一行不顯示在畫面上的輸入（沒有終端機時就讀標準輸入，方便 echo key | ... 或測試） */
function readHidden(prompt) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      let data = "";
      stdin.setEncoding("utf8");
      stdin.on("data", (d) => (data += d));
      stdin.on("end", () => resolve(data.split(/\r?\n/)[0].trim()));
      return;
    }
    process.stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let s = "";
    const done = (v) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", on);
      process.stdout.write("\n");
      resolve(v);
    };
    const on = (ch) => {
      for (const c of ch) {
        if (c === "\r" || c === "\n") return done(s.trim());
        if (c === "\u0003") return done("");
        if (c === "\u007f" || c === "\b") s = s.slice(0, -1);
        else if (c >= " ") s += c;
      }
    };
    stdin.on("data", on);
  });
}

export async function runKeyCli(argv, { color = (_, t) => t } = {}) {
  const [subRaw = "list", agentRaw] = argv;
  const sub = subRaw.toLowerCase();
  const agent = String(agentRaw ?? "").toLowerCase().replace(/-cli$|-code$/, "");
  if (sub === "list" || sub === "ls") {
    const a = readAuth();
    for (const ag of KEY_AGENTS) console.log(`  ${NAMES[ag].padEnd(7)} ${a[ag].mode === "key" ? color("\x1b[33m", L(`API key …${a[ag].last4}（按用量計費）`, `API key …${a[ag].last4} (billed by usage)`)) : L("方案帳號", "plan account")}${a[ag].mode !== "key" && a[ag].last4 ? color("\x1b[2m", L(`　有存金鑰 …${a[ag].last4}`, `  key …${a[ag].last4} saved`)) : ""}`);
    console.log(color("\x1b[2m", L(`\n金鑰存在：${BACKEND[backendName()]()}`, `\nKeys are kept in: ${BACKEND[backendName()]()}`)));
    return 0;
  }
  if (!KEY_AGENTS.includes(agent)) {
    console.error(L("要寫是哪位 AI：claude、codex 或 gemini。例如：node collab.mjs account key set claude", "Say which AI: claude, codex or gemini. e.g. node collab.mjs account key set claude"));
    return 2;
  }
  if (sub === "set") {
    const k = await readHidden(L(`貼上 ${NAMES[agent]} 的 API key（不會顯示），按 Enter：`, `Paste the ${NAMES[agent]} API key (hidden), then Enter: `));
    if (!k) {
      console.log(L("沒有輸入，什麼都沒改", "Nothing entered, nothing changed"));
      return 1;
    }
    const r = await setKey(agent, k);
    if (!r.ok) {
      console.error(r.error === "format" ? L("看起來不像 API key（只能是英數字和 - _ . :，16 個字以上）", "That doesn't look like an API key (letters, digits, - _ . : only, 16+ characters)") : L(`存不進去：${r.error}`, `Couldn't save it: ${r.error}`));
      return 1;
    }
    console.log(color("\x1b[32m", L(`✓ 存好了（…${r.last4}，放在${BACKEND[r.backend]()}）。${NAMES[agent]} 之後改用 API key，按用量計費。`, `✓ Saved (…${r.last4}, in the ${BACKEND[r.backend]()}). ${NAMES[agent]} now uses the API key, billed by usage.`)));
    console.log(color("\x1b[2m", L(`改回方案帳號：node collab.mjs account key plan ${agent}`, `Back to your plan: node collab.mjs account key plan ${agent}`)));
    return 0;
  }
  if (sub === "use" || sub === "plan") {
    const r = setMode(agent, sub === "use" ? "key" : "plan");
    if (!r.ok) {
      console.error(L(`還沒存 ${NAMES[agent]} 的金鑰：先 node collab.mjs account key set ${agent}`, `No ${NAMES[agent]} key saved yet: run node collab.mjs account key set ${agent} first`));
      return 1;
    }
    console.log(sub === "use" ? L(`${NAMES[agent]} 改用 API key（按用量計費）`, `${NAMES[agent]} now uses the API key (billed by usage)`) : L(`${NAMES[agent]} 改回方案帳號`, `${NAMES[agent]} is back on your plan account`));
    return 0;
  }
  if (sub === "remove" || sub === "rm" || sub === "delete") {
    await removeKey(agent);
    console.log(L(`刪掉了 ${NAMES[agent]} 的金鑰，改回方案帳號`, `Removed the ${NAMES[agent]} key; back on your plan account`));
    return 0;
  }
  console.error(L("看不懂：可以用 set、use、plan、remove", "Unknown: use set, use, plan or remove"));
  return 2;
}
