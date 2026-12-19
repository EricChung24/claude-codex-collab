// ── node collab.mjs account ... ─────────────────────────────
// 在終端機裡管理帳號。登入、登出都直接交給 claude / codex 自己的指令，
// 這裡只負責「用哪個資料夾」。

import { AGENTS, AGENT_LABEL, DEFAULT, accountStatus, checkName, claudeHasAuth, geminiLogout, loginArgs, logoutArgs, normAgent, runInteractive, runQuiet } from "./accounts.mjs";
import { binOverrideHint, geminiPlanNote, installHint, updateHint } from "./hints.mjs";

const USAGE_ZH = () => `
帳號管理：
  node collab.mjs account                       列出所有帳號和登入狀態
  node collab.mjs account add <claude|codex|gemini> <名字>
  node collab.mjs account login <claude|codex|gemini> [名字]     不寫名字＝目前選的那個
  node collab.mjs account use <claude|codex|gemini> <名字>       之後都用它（default＝平常的登入）
  node collab.mjs account logout <claude|codex|gemini> [名字]
  node collab.mjs account remove <claude|codex|gemini> <名字>     加 --dry-run 只說會刪哪個資料夾，不刪
  node collab.mjs account import <舊資料夾>                       從舊電腦、備份或舊的 SoCollab 資料夾匯入（不覆蓋）
  node collab.mjs account key [set|use|plan|remove] <claude|codex|gemini>   API key（set 會要你貼上，不顯示）

例子：
  node collab.mjs account add claude 工作
  node collab.mjs account login claude 工作
  node collab.mjs account use claude 工作
  node collab.mjs account remove codex 個人 --dry-run

小提示：Codex 在沒有瀏覽器的地方登入，可以加 --device-auth：
  node collab.mjs account login codex 個人 --device-auth

Gemini：登入會打開 gemini，選 Sign in with Google，登入後輸入 /quit 回來。
  ${geminiPlanNote()}
`;

const USAGE_EN = () => `
Accounts:
  node collab.mjs account                       list all accounts and sign-in status
  node collab.mjs account add <claude|codex|gemini> <name>
  node collab.mjs account login <claude|codex|gemini> [name]     no name = the one in use
  node collab.mjs account use <claude|codex|gemini> <name>       use it from now on (default = your normal sign-in)
  node collab.mjs account logout <claude|codex|gemini> [name]
  node collab.mjs account remove <claude|codex|gemini> <name>     add --dry-run to only say which folder would be deleted
  node collab.mjs account import <old folder>                     import from an old computer, a backup or an old SoCollab folder (never overwrites)
  node collab.mjs account key [set|use|plan|remove] <claude|codex|gemini>   API key (set asks you to paste it, hidden)

Examples:
  node collab.mjs account add claude work
  node collab.mjs account login claude work
  node collab.mjs account use claude work
  node collab.mjs account remove codex home --dry-run

Tip: to sign in to Codex on a machine with no browser, add --device-auth:
  node collab.mjs account login codex personal --device-auth

Gemini: signing in opens gemini; choose Sign in with Google, then type /quit to come back.
  ${geminiPlanNote()}
`;
const usage = () => (process.env.SOCOLLAB_LANG === "en" ? USAGE_EN() : USAGE_ZH());

export async function runAccountCli(argv, { accounts, bins, color, flags = {} }) {
  const c = color;
  const [cmdRaw = "list", agentRaw, nameRaw, ...rest] = argv;
  const cmd = cmdRaw.toLowerCase();
  const show = (n) => (n === DEFAULT ? "default（平常的登入）" : n);

  if (cmd === "list" || cmd === "ls" || cmd === "status") {
    const active = accounts.active();
    console.log(c("\x1b[1m", "\n帳號"));
    for (const agent of AGENTS) {
      console.log(c("\x1b[1m", `\n${AGENT_LABEL[agent]}`));
      for (const name of accounts.list(agent)) {
        const st = await accountStatus(accounts, agent, name, bins);
        const mark = active[agent] === name ? c("\x1b[32m", "● 使用中") : "　　　　";
        const login = st.loggedIn ? c("\x1b[32m", "已登入") : c("\x1b[33m", st.notFound ? st.text : "還沒登入");
        console.log(`  ${mark}  ${show(name).padEnd(10)}  ${login}${st.loggedIn && st.text !== "已登入" ? c("\x1b[2m", "　" + st.text) : ""}`);
      }
    }
    console.log(c("\x1b[2m", `\n帳號資料夾：${accounts.root}`));
    console.log(c("\x1b[2m", (process.env.SOCOLLAB_LANG === "en" ? "Add: node collab.mjs account add claude work    Help: node collab.mjs account help" : "新增：node collab.mjs account add claude 工作　　說明：node collab.mjs account help")));
    return 0;
  }
  if (cmd === "help" || cmd === "-h" || cmd === "--help") {
    console.log(usage());
    return 0;
  }

  const agent = normAgent(agentRaw);
  if (!agent) {
    console.error(`要寫是哪一個：claude、codex 或 gemini\n${usage()}`);
    return 2;
  }
  const needName = ["add", "use", "remove", "rm"].includes(cmd);
  if (needName && !nameRaw) {
    console.error(`要寫帳號名字，例如：node collab.mjs account ${cmd} ${agent} 工作`);
    return 2;
  }
  const chk = checkName(nameRaw ?? accounts.active()[agent]);
  if (!chk.ok) {
    console.error(chk.error);
    return 2;
  }
  const name = chk.name;

  if (cmd === "add") {
    const r = accounts.add(agent, name);
    if (!r.ok) return fail(r.error);
    console.log(r.existed ? `「${name}」已經有了。` : c("\x1b[32m", `✔ 新增了 ${AGENT_LABEL[agent]} 帳號「${name}」`));
    console.log(`下一步登入：node collab.mjs account login ${agent} ${name}`);
    return 0;
  }
  if (cmd === "use") {
    const r = accounts.use(agent, name);
    if (!r.ok) return fail(r.error);
    console.log(c("\x1b[32m", `✔ 之後 ${AGENT_LABEL[agent]} 都用「${show(name)}」`));
    const st = await accountStatus(accounts, agent, name, bins);
    if (!st.loggedIn) console.log(c("\x1b[33m", `這個帳號還沒登入：node collab.mjs account login ${agent} ${name}`));
    return 0;
  }
  if (cmd === "remove" || cmd === "rm") {
    if (flags.dryRun) {
      if (name === DEFAULT) return fail("default 是平常的登入，不能刪；要登出請用 account logout");
      if (!accounts.exists(agent, name)) return fail(`沒有叫「${name}」的帳號`);
      console.log(`（只預覽）會刪掉 ${AGENT_LABEL[agent]} 帳號「${name}」和它的登入：${accounts.dir(agent, name)}；沒有改任何東西。`);
      return 0;
    }
    const r = accounts.remove(agent, name);
    if (!r.ok) return fail(r.error);
    console.log(c("\x1b[32m", `✔ 刪掉了「${name}」和它的登入`));
    return 0;
  }
  if (cmd === "login") {
    if (name !== DEFAULT && !accounts.exists(agent, name)) accounts.add(agent, name);
    let args = loginArgs(agent, { deviceAuth: rest.includes("--device-auth") || !!flags.deviceAuth, console: rest.includes("--console") || !!flags.console });
    const bin = bins[agent];
    const env = accounts.env(agent, name);
    const record = (o) => accounts.writeLastLogin({ agent, name, ...o });
    const notFound = () => {
      const hint = `${installHint(agent)}。${binOverrideHint(agent)}`;
      record({ ok: false, code: -1, error: `找不到 ${bin} 指令`, hint });
      console.error(c("\x1b[31m", `\n✖ 找不到 ${bin} 指令`));
      console.error(hint);
      return 2;
    };
    console.log(c("\x1b[1m", `\n登入 ${AGENT_LABEL[agent]}：帳號「${show(name)}」`));
    if (agent === "claude") {
      const has = await claudeHasAuth(bin, env);
      if (has.notFound) return notFound();
      if (!has.ok) {
        // 舊版 Claude Code 沒有 claude auth login：改開 claude 本身，在裡面輸入 /login
        console.log(c("\x1b[33m", `這個 Claude Code 沒有 claude auth login 指令（${updateHint("claude")}）。`));
        console.log(c("\x1b[1m", "先改用舊方法：等一下 Claude 開起來後，輸入 /login 照畫面登入，登入完輸入 /exit 回來。\n"));
        args = [];
      }
    }
    if (agent === "gemini") {
      console.log(c("\x1b[1m", "等一下 Gemini 開起來後：選 Sign in with Google，在瀏覽器登入，回到這裡看到對話畫面後輸入 /quit。"));
      console.log(c("\x1b[2m", geminiPlanNote()));
    }
    console.log(c("\x1b[2m", "會打開瀏覽器，請在瀏覽器裡登入你要用的那個帳號。這個程式不會看到你的密碼。\n"));
    const r = await runInteractive(bin, args, env);
    if (r.notFound) return notFound();
    if (r.error) {
      record({ ok: false, code: r.code, error: `開不起來 ${bin}：${r.error}` });
      return fail(`開不起來 ${bin}：${r.error}`);
    }
    const st = await accountStatus(accounts, agent, name, bins);
    if (st.loggedIn) {
      record({ ok: true, code: r.code });
      console.log(c("\x1b[32m", `\n✔ 登入成功${st.text && st.text !== "已登入" ? "：" + st.text : ""}`));
      if (accounts.active()[agent] !== name) console.log(`要讓之後都用它：node collab.mjs account use ${agent} ${name}`);
      return 0;
    }
    if (st.oldCli && r.code === 0) {
      const hint = st.hint || updateHint(agent);
      record({ ok: false, code: r.code, error: "這個版本沒辦法自動確認有沒有登入成功", hint });
      console.log(c("\x1b[33m", "\n這個版本沒辦法自動確認有沒有登入成功。"));
      console.log(hint);
      return 1;
    }
    const lines = String(r.stderr ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
    const error = lines.slice(-3).join("\n") || st.detail || (r.code ? `${bin} 結束代碼 ${r.code}` : st.text);
    const hint = st.hint || (st.oldCli ? updateHint(agent) : "");
    record({ ok: false, code: r.code, error, hint });
    console.log(c("\x1b[33m", "\n看起來還沒登入成功。"));
    if (error) console.log(`訊息：${error}`);
    if (hint) console.log(hint);
    console.log(`可以再試一次：node collab.mjs account login ${agent} ${name}`);
    return 1;
  }
  if (cmd === "logout") {
    if (agent === "gemini") {
      geminiLogout(accounts.env(agent, name));
      console.log(c("\x1b[32m", `✔ ${AGENT_LABEL[agent]}「${show(name)}」已登出`));
      return 0;
    }
    const r = await runQuiet(bins[agent], logoutArgs(agent), accounts.env(agent, name));
    if (r.notFound) return fail(`找不到 ${bins[agent]} 指令`);
    console.log(r.code === 0 ? c("\x1b[32m", `✔ ${AGENT_LABEL[agent]}「${show(name)}」已登出`) : `登出時有訊息：${(r.stderr || r.stdout).split("\n")[0]}`);
    return r.code === 0 ? 0 : 1;
  }
  console.error(`不認得的指令：${cmd}\n${usage()}`);
  return 2;

  function fail(msg) {
    console.error(c("\x1b[31m", msg));
    return 2;
  }
}
