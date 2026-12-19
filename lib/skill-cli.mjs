// ── node collab.mjs skill … ─────────────────────────────────
//   skill                     看這個專案和你電腦上有哪些 skill
//   skill search <關鍵字>      在可信來源裡找（只找、只掃描，不裝）
//   skill install <名字>       找到後先給你看來源、說明、掃描結果，你打 y 才裝到這個專案
//   skill remove <名字>        移除 SoCollab 幫你裝的
// 可信來源：預設只有 GitHub 上官方的 anthropics/skills；要加自己信任的，寫在 ~/.claude-codex-collab/skill-sources.json

import { createInterface } from "node:readline";
import { installSkill, listSkills, removeSkill, searchSkills, skillSources } from "./skills.mjs";

const en = () => process.env.SOCOLLAB_LANG === "en";
const L = (zh, e) => (en() ? e : zh);
const FLAG = {
  scripts: ["附了腳本或程式檔", "ships scripts or program files"],
  network: ["提到連網下載", "mentions going online"],
  delete: ["有刪除檔案的指令", "has commands that delete files"],
  secrets: ["提到金鑰、密碼或 .env", "mentions keys, passwords or .env"],
  exec: ["會執行其他程式", "runs other programs"],
};
const LEVEL = { ok: ["看起來安全", "looks safe"], warn: ["要留意", "take a look"], risk: ["有風險", "risky"] };

function show(c, color) {
  const lv = c.scan.level;
  const col = lv === "ok" ? "\x1b[32m" : lv === "warn" ? "\x1b[33m" : "\x1b[31m";
  console.log(`\n${color("\x1b[1m", c.name)}  ${color(col, L(LEVEL[lv][0], LEVEL[lv][1]))}`);
  console.log(color("\x1b[2m", `  ${L("來源", "Source")}: ${c.source}/${c.path}${c.commit ? " @" + c.commit : ""}`));
  if (c.description) console.log(`  ${c.description}`);
  console.log(color("\x1b[2m", `  ${L("授權", "License")}: ${c.license || L("沒寫（裝之前請自己確認能不能用）", "not stated (check that you may use it before installing)")}`));
  console.log(color("\x1b[2m", `  ${L("檔案", "Files")}: ${c.scan.count}${c.scan.flags.length ? "  " + L("掃描發現：", "Scan found: ") + c.scan.flags.map((f) => L(FLAG[f][0], FLAG[f][1])).join(L("、", ", ")) : ""}`));
}

export async function runSkillCli(argv, { workspace, color = (_, t) => t }) {
  const [subRaw = "list", ...rest] = argv;
  const sub = subRaw.toLowerCase();
  const arg = rest.join(" ").trim();
  if (sub === "list" || sub === "ls") {
    const list = listSkills({ ws: workspace });
    if (!list.length) console.log(L("還沒有任何 skill（看過這個專案的 .claude/skills、~/.claude/skills、~/.codex/skills）。", "No skills yet (looked in this project's .claude/skills, ~/.claude/skills and ~/.codex/skills)."));
    for (const s of list) console.log(`  ${color("\x1b[1m", s.name)}  ${color("\x1b[2m", s.scope === "project" ? L("這個專案", "this project") : L("你的", "yours"))}\n    ${s.description}`);
    console.log(color("\x1b[2m", L(`\n可信來源：${skillSources().map((s) => s.url).join("、")}`, `\nTrusted sources: ${skillSources().map((s) => s.url).join(", ")}`)));
    return 0;
  }
  if (sub === "search" || sub === "install") {
    if (!arg) {
      console.error(L(`要寫${sub === "search" ? "關鍵字" : "名字"}，例如：node collab.mjs skill ${sub} pdf`, `Give a ${sub === "search" ? "keyword" : "name"}, e.g. node collab.mjs skill ${sub} pdf`));
      return 2;
    }
    console.log(color("\x1b[2m", L("到可信來源找（第一次要下載一下）…", "Looking in trusted sources (the first time takes a moment)…")));
    const r = searchSkills(arg);
    for (const e of r.errors) console.log(color("\x1b[33m", L(`連不到 ${e.source}：${e.error}`, `Couldn't reach ${e.source}: ${e.error}`)));
    const list = sub === "install" ? r.candidates.filter((c) => c.name.toLowerCase() === arg.toLowerCase()) : r.candidates;
    if (!list.length) {
      console.log(L("沒有找到。", "Nothing found."));
      return 1;
    }
    for (const c of list) show(c, color);
    if (sub === "search") {
      console.log(color("\x1b[2m", L("\n要裝的話：node collab.mjs skill install <名字> -w <工作資料夾>（會先問你）", "\nTo install: node collab.mjs skill install <name> -w <workspace> (it asks you first)")));
      return 0;
    }
    if (!process.stdin.isTTY) {
      console.error(L("安裝要你在終端機親自確認，請直接在終端機執行這行。", "Installing needs you to confirm in a terminal; run this line in one directly."));
      return 2;
    }
    const c = list[0];
    const q = c.scan.level === "risk" ? L("這個 skill 有風險標記。看過上面的說明、還是要裝，請打 install：", "This skill has risk flags. If you've read the above and still want it, type install: ") : L(`要把 ${c.name} 裝到 ${workspace} 嗎？(y/N) `, `Install ${c.name} into ${workspace}? (y/N) `);
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const ans = await new Promise((res) => rl.question(q, (a) => { rl.close(); res(a.trim().toLowerCase()); }));
    if (c.scan.level === "risk" ? ans !== "install" : ans !== "y" && ans !== "yes") {
      console.log(L("沒有安裝。", "Not installed."));
      return 0;
    }
    const ir = installSkill(c, workspace);
    if (!ir.ok) {
      console.error(ir.error === "exists" ? L("這個專案已經有同名的 skill。", "This project already has a skill with that name.") : L("裝不起來。", "Couldn't install it."));
      return 1;
    }
    console.log(color("\x1b[32m", L(`✓ 裝好了：${ir.path}（記在 .collab/skills.json，可以用 skill remove ${c.name} 移除）`, `✓ Installed: ${ir.path} (recorded in .collab/skills.json; remove with skill remove ${c.name})`)));
    return 0;
  }
  if (sub === "remove" || sub === "rm") {
    const r = removeSkill(arg, workspace);
    console.log(r.ok ? L(`移除了 ${arg}`, `Removed ${arg}`) : L("只能移除 SoCollab 幫你裝的 skill（記在 .collab/skills.json 的）。", "Only skills SoCollab installed (listed in .collab/skills.json) can be removed."));
    return r.ok ? 0 : 1;
  }
  console.error(L("看不懂：可以用 list、search、install、remove", "Unknown: use list, search, install or remove"));
  return 2;
}
