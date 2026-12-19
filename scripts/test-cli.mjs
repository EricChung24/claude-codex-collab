#!/usr/bin/env node
// 測試給 AI／腳本用的終端機指令：每個子指令都有 --help 和例子、說明裡寫的旗標真的收、
// 刪東西前可以 --dry-run、列表可以 --json、打錯字不會直接叫 AI 開工。
//   node scripts/test-cli.mjs
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SUBCOMMANDS, closeSubcommand } from "../lib/cli-help.mjs";
import { loadAgents, upsertAgent } from "../lib/custom-agents.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failed = 0;
const ok = (cond, msg, extra = "") => { console.log(`${cond ? "✔" : "✖"} ${msg}${!cond && extra ? "\n  " + extra : ""}`); if (!cond) failed++; };
const tmp = mkdtempSync(path.join(os.tmpdir(), "socollab-cli-"));
const env = { ...process.env, COLLAB_ACCOUNTS_DIR: path.join(tmp, "home", "accounts"), COLLAB_BROWSER_DIR: path.join(tmp, "home", "browser"), NO_COLOR: "1" };

function collab(args, { timeoutMs = 15000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), ...args], { cwd: tmp, env, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    child.stdout.on("data", (b) => (out += b));
    child.stderr.on("data", (b) => (out += b));
    const t = setTimeout(() => { child.kill(); resolve({ code: "timeout", out }); }, timeoutMs);
    child.on("close", (code) => { clearTimeout(t); resolve({ code, out }); });
  });
}

// ── 打錯字的判斷 ──
ok(closeSubcommand("agnet") === "agent" && closeSubcommand("histroy") === "history" && closeSubcommand("doctr") === "doctor" && closeSubcommand("Model") === "models", "打錯一個字母或兩個字母對調，認得出是哪個子指令");
ok(closeSubcommand("hello") === null && closeSubcommand("agent") === null && closeSubcommand("ui") === null && closeSubcommand("做一個網頁") === null && closeSubcommand("fix the agent") === null, "一般的目標不會被當成打錯字");

// ── 每個子指令的 --help：只印說明和例子，不執行 ──
for (const sub of SUBCOMMANDS) {
  const r = await collab([sub, "--help"]);
  ok(r.code === 0 && /例子：|Examples:/.test(r.out) && r.out.includes(`node collab.mjs ${sub}`), `${sub} --help 印說明和例子（結束碼 ${r.code}）`, r.out.slice(0, 300));
}
const uiHelp = await collab(["ui", "--help"]);
ok(!/\?t=[a-f0-9]{8}/.test(uiHelp.out), "ui --help 不會真的開啟動頁");
const enHelp = await collab(["history", "--help", "--lang", "en"]);
ok(enHelp.code === 0 && /Examples:/.test(enHelp.out) && !/[一-龥]/.test(enHelp.out), "英文模式的子指令說明是英文");
const top = await collab(["--help"]);
ok(top.code === 0 && /<子指令> --help|<command> --help/.test(top.out), "總說明會提到每個子指令都有 --help");

// ── 說明裡寫的旗標不會被當成「參數有誤」 ──
for (const [args, name] of [[["browser", "nope", "--yes"], "--yes"], [["agent", "--json"], "--json"], [["agent", "remove", "X", "--dry-run"], "--dry-run"], [["account", "nope", "--device-auth"], "--device-auth"], [["account", "nope", "--console"], "--console"]]) {
  const r = await collab(args);
  ok(!/Unknown option|參數有誤|Invalid options/.test(r.out), `${name} 是認得的旗標`, r.out.slice(0, 200));
}

// ── 自訂 AI：--json、--dry-run、清楚的錯誤 ──
upsertAgent("CliBot=clibot-cmd-xyz run", { env });
const j = await collab(["agent", "--json"]);
let parsed = null;
try { parsed = JSON.parse(j.out); } catch {}
ok(j.code === 0 && parsed && parsed.agents.some((a) => a.name === "CliBot" && a.command === "clibot-cmd-xyz run" && a.found === false), "agent --json 印得出 JSON（名字、指令、找不找得到）");
const dry = await collab(["agent", "remove", "clibot", "--dry-run"]);
ok(dry.code === 0 && /CliBot/.test(dry.out) && loadAgents(env).some((a) => a.name === "CliBot"), "agent remove --dry-run 只說會拿掉誰，沒有真的拿掉");
const noName = await collab(["agent", "remove"]);
ok(noName.code === 2 && /agent remove OpenCode/.test(noName.out), "agent remove 沒寫名字：結束碼 2，附上正確的寫法");
const wrong = await collab(["agent", "remove", "Nobody"]);
ok(wrong.code === 2 && /CliBot/.test(wrong.out), "agent remove 名字打錯：列出登記了哪些");
const rm1 = await collab(["agent", "remove", "CliBot"]);
ok(rm1.code === 0 && !loadAgents(env).some((a) => a.name === "CliBot"), "agent remove 真的拿掉");

// ── 版本點：缺版本號、--json、不認得的字 ──
const ws = path.join(tmp, "ws");
mkdirSync(path.join(ws, ".collab"), { recursive: true });
const hr = await collab(["history", "restore", "-w", ws]);
ok(hr.code === 2 && /history restore 3 -w/.test(hr.out), "history restore 沒寫版本：結束碼 2，附上正確的寫法");
const hu = await collab(["history", "oops", "-w", ws]);
ok(hu.code === 2 && /history --help/.test(hu.out), "history 不認得的字：結束碼 2，指到 --help");
const hj = await collab(["history", "-w", ws, "--json"]);
let hp = null;
try { hp = JSON.parse(hj.out); } catch {}
ok(hj.code === 0 && hp && Array.isArray(hp.versions), "history --json 印得出 JSON", hj.out.slice(0, 200));

// ── 帳號：remove --dry-run 不刪 ──
const ad = await collab(["account", "remove", "claude", "default", "--dry-run"]);
ok(ad.code !== 0 && /default/.test(ad.out), "account remove default --dry-run 一樣會擋");

// ── 打錯子指令不會叫 AI 開工 ──
const typo = await collab(["agnet"]);
ok(typo.code === 2 && /node collab\.mjs agent/.test(typo.out) && !/工作資料夾：|Work folder:|Workspace:/.test(typo.out), "打錯子指令（agnet）：結束碼 2，說要用 agent，沒有開工", typo.out.slice(0, 300));

// ── browser：check 沒寫網址 ──
const bc = await collab(["browser", "check"]);
ok(bc.code === 2 && /browser check http/.test(bc.out), "browser check 沒寫網址：結束碼 2，附上正確的寫法");

rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n✖ ${failed} 項沒通過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
