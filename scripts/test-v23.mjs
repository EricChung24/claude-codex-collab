// v0.23：更新後設定還在（帳號、選項、範本、模型、通行碼），以及 API key 模式
//   node scripts/test-v23.mjs
// 全部用暫存資料夾和假的 AI，不會碰到你真的設定和金鑰。

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tmp = mkdtempSync(path.join(os.tmpdir(), "socollab-v23-"));
const HOME = path.join(tmp, "home", ".claude-codex-collab");
process.env.COLLAB_ACCOUNTS_DIR = path.join(HOME, "accounts");
process.env.COLLAB_KEYSTORE = "file";
const isWin = process.platform === "win32";

let failed = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "✔" : "✖"} ${msg}`);
  if (!cond) failed++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FAKE_KEY = "sk-test-SoCollabFakeKey-0123456789-ZQ9X";

const home = await import("../lib/home.mjs");
const models = await import("../lib/models.mjs");
const ks = await import("../lib/keystore.mjs");
const { Accounts } = await import("../lib/accounts.mjs");
const { BUILTIN_TEMPLATES } = await import("../lib/launcher.mjs");
const { usageOf, runClaude } = await import("../lib/agents.mjs");

// ── 1. 設定資料夾在程式資料夾外面 ──
ok(home.settingsHome() === HOME, "設定資料夾跟著 COLLAB_ACCOUNTS_DIR（測試用）");
const relHome = path.relative(ROOT, path.join(os.homedir(), ".claude-codex-collab"));
ok(relHome.startsWith("..") || path.isAbsolute(relHome), "預設的設定資料夾不在 SoCollab 程式資料夾裡（Windows 上可能在另一個磁碟）");
for (const f of ["lib/custom-agents.mjs", "lib/folders.mjs", "lib/i18n.mjs", "lib/models.mjs"]) {
  ok(!readFileSync(path.join(ROOT, f), "utf8").includes('".claude-codex-collab")'), `${f} 改用同一個 settingsHome（不再各寫一份）`);
}

// ── 2. 模擬「舊版」：範本、模型寫在程式資料夾 → 新版第一次打開自動搬出來 ──
const copyApp = (to) => cpSync(ROOT, to, { recursive: true, filter: (p) => !/[\\/](\.git|docs|node_modules)([\\/]|$)/.test(p.slice(ROOT.length)) });
const appOld = path.join(tmp, "socollab-old");
copyApp(appOld);
const tplOld = JSON.parse(readFileSync(path.join(appOld, "templates.json"), "utf8"));
tplOld.templates.push({ name: "我的週報", goal: "整理這週做了什麼", rounds: 2 });
writeFileSync(path.join(appOld, "templates.json"), JSON.stringify(tplOld, null, 2));
const mOld = JSON.parse(readFileSync(path.join(appOld, "models.json"), "utf8"));
mOld.claude.list.push({ id: "my-private-model", label: "我自己加的" });
writeFileSync(path.join(appOld, "models.json"), JSON.stringify(mOld, null, 2));

const names = BUILTIN_TEMPLATES.map((t) => t.name);
ok(home.migrateAppTemplates(appOld, names).moved === 1, "舊版程式資料夾裡你存的範本：搬 1 個（內建的不搬）");
ok(home.migrateAppTemplates(appOld, names).moved === 0, "再搬一次不會重複");
ok(home.migrateAppModels(appOld, models.BUILTIN_MODELS).moved === 1, "你自己加的模型也搬過去");
ok(home.migrateAppModels(appOld, models.BUILTIN_MODELS).moved === 0, "模型再搬一次不會重複");
const appNew = path.join(tmp, "socollab-new");
copyApp(appNew); // 「git pull / 換 ZIP」之後：全新的程式資料夾
const set = models.loadModelSettings(appNew);
ok(set.claude.list.some((m) => m.id === "my-private-model") && set.claude.list.some((m) => m.id === "opus"), "新版的模型清單 = 內建 + 你加的");
// 使用者檔案寫壞了不影響內建清單
writeFileSync(models.userModelsFile(), "{壞掉");
ok(models.loadModelSettings(appNew).claude.list.length === models.BUILTIN_MODELS.claude.list.length, "你的 models.json 寫壞了：照樣有完整的內建清單");
rmSync(models.userModelsFile());
home.migrateAppModels(appOld, models.BUILTIN_MODELS);

// ── 3. 帳號、模型選擇、啟動頁選項：更新前存好，換資料夾後還在 ──
const acc = new Accounts();
acc.add("claude", "工作");
acc.use("claude", "工作");
mkdirSync(path.join(acc.dir("claude", "工作")), { recursive: true });
writeFileSync(path.join(acc.dir("claude", "工作"), "login-marker"), "x");
models.savePrefs(path.join(tmp, "ws"), { claudeModel: "opus", codexModel: "gpt-6.2-sol" });
home.saveFormPrefs({ lead: "codex", coder: "claude", rounds: "4", perm: "workspace", claudeWorkers: 2, autoSwitch: true, learn: false, claudeAuth: "key", budget: "500000", goal: "不該存" });
const acc2 = new Accounts(); // 新版重新讀
ok(acc2.active().claude === "工作" && existsSync(path.join(acc2.dir("claude", "工作"), "login-marker")), "更新後：Claude 還是用「工作」帳號，它的登入資料夾還在");
ok(models.readPrefs(path.join(tmp, "ws")).claudeModel === "opus", "更新後：這個資料夾選的模型還在");
const fp = home.readFormPrefs();
ok(fp.lead === "codex" && fp.rounds === "4" && fp.claudeWorkers === "2" && fp.autoSwitch === "true" && fp.claudeAuth === "key" && fp.budget === "500000", "更新後：啟動頁上次的選項還在（主代理、輪數、子代理、登入方式…）");
ok(!("goal" in fp), "啟動頁選項不存目標內容");
ok(!readdirSync(appNew).some((f) => /prefs|accounts|auth/.test(f)), "新的程式資料夾裡沒有任何你的設定（所以 git pull 不會卡、換 ZIP 不會丟）");

// ── 4. 通行碼：重開還是同一組，舊分頁不用重來 ──
const t1 = home.launcherToken();
const t2 = home.launcherToken();
const t3 = home.launcherToken({ renew: true });
ok(/^[0-9a-f]{24}$/.test(t1) && t1 === t2, "啟動頁通行碼重開後一樣");
ok(t3 !== t1 && home.launcherToken() === t3, "ui --new-token 可以換一組新的");
if (!isWin) ok((statSync(home.settingsPath("launcher-token.json")).mode & 0o077) === 0, "通行碼檔只有自己讀得到（0600）");

// ── 5. 匯入舊設定（例如舊電腦、另一個資料夾），不覆蓋 ──
const other = path.join(tmp, "backup", ".claude-codex-collab");
mkdirSync(path.join(other, "accounts", "codex", "個人"), { recursive: true });
writeFileSync(path.join(other, "accounts", "codex", "個人", "auth-marker"), "y");
mkdirSync(path.join(other, "accounts", "claude", "工作"), { recursive: true });
writeFileSync(path.join(other, "accounts", "claude", "工作", "login-marker"), "OTHER");
writeFileSync(path.join(other, "agents.json"), JSON.stringify([{ name: "Bot", command: "bot run" }]));
const im = home.importSettings(other, { builtinTemplates: names, builtinModels: models.BUILTIN_MODELS });
ok(im.ok && im.accounts.includes("codex/個人") && im.files.includes("agents.json"), "匯入：新的帳號和設定檔搬過來了");
ok(readFileSync(path.join(acc.dir("claude", "工作"), "login-marker"), "utf8") === "x" && im.skipped.includes("claude/工作"), "匯入：已經有的帳號不覆蓋");
const im2 = home.importSettings(path.join(other, "accounts"), {});
ok(im2.ok && !im2.accounts.length, "給 accounts 子資料夾也可以；第二次沒東西要搬");
const im3 = home.importSettings(appOld, { builtinTemplates: names, builtinModels: models.BUILTIN_MODELS });
ok(im3.ok && im3.templates === 0, "給舊的 SoCollab 程式資料夾也可以（已經搬過就不重複）");
ok(!home.importSettings(path.join(tmp, "沒有這個")).ok, "資料夾不存在：清楚告訴你");

// ── 6. 實際開啟動頁：從「舊版」打開會搬，換成「新版」後範本、通行碼都還在；存範本不會改到程式資料夾 ──
async function launcher(appDir) {
  const child = spawn(process.execPath, [path.join(appDir, "collab.mjs"), "ui", "--no-open", "--port", "0"], { cwd: tmp, env: { ...process.env, NO_COLOR: "1" }, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
  let url = null;
  for (let i = 0; i < 80 && !url; i++) {
    url = /http:\/\/127\.0\.0\.1:\d+\/\?t=[0-9a-f]+/.exec(out)?.[0];
    if (!url) await sleep(150);
  }
  return { child, url, out: () => out };
}
const before = readFileSync(path.join(appNew, "templates.json"), "utf8");
const L1 = await launcher(appNew);
ok(Boolean(L1.url), "新版啟動頁打得開");
if (L1.url) {
  const base = L1.url.split("/?")[0];
  const tok = L1.url.split("t=")[1];
  ok(tok === home.launcherToken(), "啟動頁用的是存好的通行碼");
  const info = await fetch(`${base}/api/info?t=${tok}`).then((r) => r.json());
  ok(info.templates.some((t) => t.name === "我的週報" && t.mine), "舊版存的範本出現在新版的範本清單");
  ok(info.prefs?.lead === "codex" && info.auth?.claude && !JSON.stringify(info).includes(FAKE_KEY), "頁面拿得到上次選項和登入方式（沒有金鑰）");
  const sv = await fetch(`${base}/api/template?t=${tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "新範本", goal: "測試", rounds: 2 }) }).then((r) => r.json());
  ok(sv.ok && sv.templates.some((t) => t.name === "新範本"), "存範本成功");
  ok(readFileSync(path.join(appNew, "templates.json"), "utf8") === before, "存範本沒有改到程式資料夾的 templates.json（git pull 不會卡住）");
  const page = await fetch(`${base}/?t=${tok}`).then((r) => r.text());
  ok(page.includes('id="auth-claude-mode"') && page.includes('type="password" id="auth-claude-key"') && page.includes('id="budget-wrap"'), "啟動頁有登入方式選單、不回顯的金鑰輸入框、用量上限");
  ok(page.includes("function keepOption") && page.includes("（上次用的）"), "上次選的模型不在清單裡時，會加回選單（不會變成要自己打字）");
  ok(page.includes("function applyPrefs"), "啟動頁會把上次的選項放回去");
  const bad = await fetch(`${base}/api/key?t=${tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ agent: "claude", action: "set", key: "短" }) }).then((r) => r.json());
  ok(!bad.ok, "不像金鑰的字串存不進去");
  const good = await fetch(`${base}/api/key?t=${tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ agent: "codex", action: "set", key: FAKE_KEY }) }).then((r) => r.json());
  if (!good.ok) console.log(good);
  ok(good.ok && good.auth.codex.mode === "key" && good.auth.codex.last4 === "ZQ9X" && !JSON.stringify(good).includes(FAKE_KEY), "從啟動頁存金鑰：回應只有末四碼");
  const off = await fetch(`${base}/api/key?t=${tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ agent: "codex", action: "mode", mode: "plan" }) }).then((r) => r.json());
  ok(off.ok && off.auth.codex.mode === "plan" && off.auth.codex.last4 === "ZQ9X", "切回方案帳號：金鑰留著");
  await fetch(`${base}/api/key?t=${tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ agent: "codex", action: "remove" }) });
  ok(!ks.readAuth().codex.last4 && (await ks.getKey("codex")) === null, "刪除金鑰：真的刪掉了");
  const noTok = await fetch(`${base}/api/key`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  ok(noTok.status === 403, "沒有通行碼不能動金鑰");
}
L1.child.kill();
await sleep(200);
const L2 = await launcher(appNew);
ok(L2.url && L1.url && L2.url.split("t=")[1] === L1.url.split("t=")[1], "重開啟動頁：網址裡的通行碼一樣（舊分頁還能用）");
L2.child.kill();

// ── 7. API key：存在保險箱，只記末四碼 ──
const r = await ks.setKey("claude", FAKE_KEY);
ok(r.ok && r.last4 === "ZQ9X", "存 Claude 金鑰");
ok((await ks.getKey("claude")) === FAKE_KEY, "拿得回來（給子程序用）");
const grepHome = (dir) => {
  for (const f of readdirSync(dir, { recursive: true })) {
    const p = path.join(dir, String(f));
    if (statSync(p).isFile() && readFileSync(p).includes(FAKE_KEY)) return p;
  }
  return null;
};
ok(grepHome(HOME) === null, "設定資料夾裡找不到明文金鑰（加密存）");
ok(JSON.parse(readFileSync(home.settingsPath("auth.json"), "utf8")).claude.last4 === "ZQ9X", "auth.json 只記末四碼");
ok(!ks.setMode("gemini", "key").ok, "沒存金鑰不能切成 API key");
ok(ks.backendName({}, "win32") === "dpapi" && ks.backendName({}, "darwin") === "keychain", "Windows 用系統加密、Mac 用鑰匙圈");
ok(!/\bargs?\b.*FAKE_KEY/.test(readFileSync(path.join(ROOT, "lib", "keystore.mjs"), "utf8")) && readFileSync(path.join(ROOT, "lib", "keystore.mjs"), "utf8").includes('["-i"]'), "Mac 存金鑰走標準輸入，不放在指令參數裡");
const gi = readFileSync(path.join(ROOT, ".gitignore"), "utf8");
ok(gi.includes(".claude-codex-collab") && gi.includes("*.dpapi") && gi.includes("*.enc"), ".gitignore 擋住設定資料夾和金鑰檔，不會被推上去");

ks.addSecret(FAKE_KEY);
ok(ks.redact(`x ${FAKE_KEY} y`) === "x [API key …ZQ9X] y", "日誌、畫面會把金鑰換成末四碼");

// ── 8. 用量 ──
ok(JSON.stringify(usageOf({ type: "result", usage: { input_tokens: 10, cache_read_input_tokens: 5, output_tokens: 7 }, total_cost_usd: 0.01 })) === JSON.stringify({ in: 15, out: 7, usd: 0.01 }), "看得懂 Claude 的用量");
ok(usageOf({ type: "turn.completed", usage: { input_tokens: 100, output_tokens: 20 } })?.out === 20, "看得懂 Codex 的用量");
ok(usageOf({ type: "result", stats: { total_tokens: 50, output_tokens: 10 } })?.in === 40, "看得懂 Gemini 的用量");
ok(usageOf({ type: "assistant" }) === null, "其他事件不算用量");

// ── 9. 假的 Claude：金鑰只進子程序環境變數；日誌、回報看不到；沒開時不帶 ──
const fakeDir = path.join(tmp, "fake");
mkdirSync(fakeDir, { recursive: true });
writeFileSync(path.join(fakeDir, "fake-claude.mjs"), `#!/usr/bin/env node
import { createHash } from "node:crypto";
process.stdin.resume(); process.stdin.on("data", () => {});
process.stdin.on("end", () => {
  const k = process.env.ANTHROPIC_API_KEY || "";
  const h = k ? createHash("sha256").update(k).digest("hex").slice(0, 12) : "none";
  console.log(JSON.stringify({ type: "assistant", message: { content: [{ type: "text", text: "key-hash " + h + " echo " + k }] } }));
  console.error("debug " + k);
  console.log(JSON.stringify({ type: "result", subtype: "success", result: "done " + k, usage: { input_tokens: 1200, output_tokens: 300 }, total_cost_usd: 0.02 }));
});
`);
let bin;
if (isWin) {
  bin = path.join(fakeDir, "fake-claude.cmd");
  writeFileSync(bin, '@ECHO off\r\nnode "%~dp0\\fake-claude.mjs" %*\r\n');
} else {
  bin = path.join(fakeDir, "fake-claude.mjs");
  chmodSync(bin, 0o755);
}
const said = [];
const meterGot = [];
const logFile = path.join(tmp, "claude.log");
process.env.ANTHROPIC_API_KEY = "sk-should-not-leak-from-env-000000";
const res = await runClaude({ role: "code", prompt: "hi", cwd: tmp, say: (t) => said.push(t), logFile, opts: { claudeBin: bin, claudeKey: FAKE_KEY, timeoutMs: 30000, perm: "full", meter: (n, u) => meterGot.push([n, u]) } });
const want = createHash("sha256").update(FAKE_KEY).digest("hex").slice(0, 12);
ok(said.join("\n").includes("key-hash " + want), "API key 模式：子程序拿到的是你存的金鑰");
ok(!said.join("\n").includes(FAKE_KEY) && !res.text.includes(FAKE_KEY), "畫面和回報裡看不到金鑰");
ok(!readFileSync(logFile, "utf8").includes(FAKE_KEY) && readFileSync(logFile, "utf8").includes("…ZQ9X"), "日誌裡也只有末四碼");
ok(meterGot.length === 1 && meterGot[0][0] === "Claude" && meterGot[0][1].in === 1200 && meterGot[0][1].out === 300, "這一棒的用量有記下來");
const said2 = [];
await runClaude({ role: "code", prompt: "hi", cwd: tmp, say: (t) => said2.push(t), logFile, opts: { claudeBin: bin, timeoutMs: 30000, perm: "full" } });
ok(said2.join("\n").includes("key-hash none"), "沒開 API key 模式：就算電腦裡有 ANTHROPIC_API_KEY 也不會帶進去（照樣用方案）");
delete process.env.ANTHROPIC_API_KEY;

// ── 10. 指令列 ──
const run = (args, input) => spawnSync(process.execPath, [path.join(ROOT, "collab.mjs"), ...args], { cwd: tmp, env: { ...process.env, NO_COLOR: "1" }, input, encoding: "utf8" });
const w = run(["where"]);
ok(w.status === 0 && w.stdout.includes(HOME) && w.stdout.includes("git pull"), "node collab.mjs where：告訴你設定存在哪");
const ks1 = run(["account", "key", "set", "gemini"], FAKE_KEY + "\n");
ok(ks1.status === 0 && ks1.stdout.includes("ZQ9X") && !ks1.stdout.includes(FAKE_KEY), "account key set：存好了，只顯示末四碼");
const ks2 = run(["account", "key"]);
ok(ks2.status === 0 && /Gemini.*API key …ZQ9X/.test(ks2.stdout), "account key：列出每位 AI 用方案還是 key");
run(["account", "key", "remove", "gemini"]);
const noKey = run(["--api-key", "codex", "-w", path.join(tmp, "w2"), "--no-dashboard", "做事"]);
ok(noKey.status === 2 && /account key set codex/.test(noKey.stderr), "選了 API key 卻沒存金鑰：開工前就擋下來，告訴你怎麼存");
const badKey = run(["--api-key", "openai", "-w", path.join(tmp, "w2"), "--no-dashboard", "做事"]);
ok(badKey.status === 2, "--api-key 寫錯：擋下來");
const badBudget = run(["--budget-tokens", "很多", "-w", path.join(tmp, "w2"), "--no-dashboard", "做事"]);
ok(badBudget.status === 2, "--budget-tokens 不是數字：擋下來");
const imp = run(["account", "import", other]);
ok(imp.status === 0, "account import 指令可以用");

rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n✖ ${failed} 項沒過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
