// ── node collab.mjs agent ... ─────────────────────────────────
// 在終端機裡登記自訂 AI（名字＋一行指令），存在 ~/.claude-codex-collab/agents.json。

import { MAX_CUSTOM, agentsFile, findOnPath, loadAgents, removeAgent, upsertAgent } from "./custom-agents.mjs";

const USAGE_ZH = `
自訂 AI：
  node collab.mjs agent                          列出登記好的自訂 AI
  node collab.mjs agent add "名字=指令"          登記一位（同名就更新指令），最多 ${MAX_CUSTOM} 位
  node collab.mjs agent remove <名字>            拿掉一位

例子：
  node collab.mjs agent add "OpenCode=opencode run"
  node collab.mjs agent add "Aider=aider --yes-always --message-file {prompt_file}"
  node collab.mjs "做一個待辦清單網頁" --lead claude --coder OpenCode

工單怎麼交給它：預設從 stdin 送；指令裡寫 {prompt_file} 會換成一個存著工單的檔案路徑；寫 {prompt} 會把工單直接當參數。
它要把結果印在終端機上（stdout），SoCollab 才收得到。指令不經過 shell，| > & 不會有作用。
SoCollab 不知道它的權限設定：規劃、審查時沒辦法限制它「只能看」，但每一棒做完照樣會檢查受保護的檔案和金鑰。
`;

const USAGE_EN = `
Custom AIs:
  node collab.mjs agent                          list registered custom AIs
  node collab.mjs agent add "name=command"       register one (same name updates the command), ${MAX_CUSTOM} at most
  node collab.mjs agent remove <name>            remove one

Examples:
  node collab.mjs agent add "OpenCode=opencode run"
  node collab.mjs agent add "Aider=aider --yes-always --message-file {prompt_file}"
  node collab.mjs "build a to-do page" --lead claude --coder OpenCode

How the ticket reaches it: by default through stdin; {prompt_file} in the command becomes the path of a file holding the ticket; {prompt} passes the ticket itself as an argument.
It has to print its result to the terminal (stdout) for SoCollab to get it. The command doesn't go through a shell, so | > & have no effect.
SoCollab doesn't know its permission settings, so it can't keep it read-only while planning or reviewing; protected files and key checks still run after every turn.
`;

export async function runAgentCli(args, { lang = "zh", env = process.env, log = console.log, err = console.error } = {}) {
  const L = (zh, en) => (lang === "en" ? en : zh);
  const [cmd, ...rest] = args;
  if (!cmd || cmd === "list" || cmd === "ls") {
    const list = loadAgents(env);
    if (!list.length) {
      log(L("還沒有登記自訂 AI。", "No custom AIs registered yet."));
      log(lang === "en" ? USAGE_EN : USAGE_ZH);
      return 0;
    }
    log(L(`自訂 AI（${list.length} 位，存在 ${agentsFile(env)}）：`, `Custom AIs (${list.length}, saved in ${agentsFile(env)}):`));
    for (const a of list) log(`  ${a.name}　${a.command}${findOnPath(a.bin, env) ? "" : L("　⚠ 找不到這個指令", "  ⚠ command not found")}`);
    return 0;
  }
  if (cmd === "add") {
    const spec = rest.join(" ");
    const r = upsertAgent(spec, { env, lang });
    if (!r.ok) {
      err(r.error);
      return 2;
    }
    log(L(`好了：${r.agent.name} 會用「${r.agent.command}」上場。`, `Done: ${r.agent.name} will run "${r.agent.command}".`));
    if (!findOnPath(r.agent.bin, env)) log(L(`⚠ 現在找不到「${r.agent.bin}」這個指令，確認它裝好了、終端機叫得出來。`, `⚠ "${r.agent.bin}" can't be found right now; make sure it's installed and runs in a terminal.`));
    log(L(`試試看：node collab.mjs "你的目標" --coder ${r.agent.name.includes(" ") ? `"${r.agent.name}"` : r.agent.name}`, `Try it: node collab.mjs "your goal" --coder ${r.agent.name.includes(" ") ? `"${r.agent.name}"` : r.agent.name}`));
    return 0;
  }
  if (cmd === "remove" || cmd === "rm") {
    const name = rest.join(" ");
    if (!removeAgent(name, { env }).ok) {
      err(L(`沒有叫「${name}」的自訂 AI`, `No custom AI named "${name}"`));
      return 2;
    }
    log(L(`拿掉了：${name}`, `Removed: ${name}`));
    return 0;
  }
  if (cmd === "help" || cmd === "-h") {
    log(lang === "en" ? USAGE_EN : USAGE_ZH);
    return 0;
  }
  err(lang === "en" ? USAGE_EN : USAGE_ZH);
  return 2;
}
