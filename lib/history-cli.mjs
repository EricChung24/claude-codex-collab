// ── node collab.mjs history ... ─────────────────────────────────
// 在終端機看某個專案存了哪些版本點，或退回到某一版（儀表板上也做得到）。
//   node collab.mjs history -w 資料夾               列出版本點（#1 是最早的）
//   node collab.mjs history restore 3 -w 資料夾     退回到 #3（也可以寫版本碼前幾碼，例如 a1b2c3d）

import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gitAvailable, hasVersions, listVersions, resolveVersion, restoreVersion } from "./versions.mjs";

function labelsFrom(ws) {
  const map = new Map();
  try {
    for (const line of readFileSync(path.join(ws, ".collab", "journal.jsonl"), "utf8").split("\n")) {
      if (!line.includes('"type":"version"')) continue;
      try {
        const e = JSON.parse(line);
        if (e.sha) map.set(e.sha, e);
      } catch {}
    }
  } catch {}
  return map;
}

export function runHistoryCli(args, { workspace, lang = "zh", log = console.log, json = false, dryRun = false } = {}) {
  const en = lang === "en";
  const L = (zh, e) => (en ? e : zh);
  if (args[0] === "restore" && !String(args[1] ?? "").trim()) {
    log(L("要寫退回到哪一版，例如：node collab.mjs history restore 3 -w 資料夾（先打 node collab.mjs history -w 資料夾 看編號）", "Say which version to roll back to, for example: node collab.mjs history restore 3 -w <folder> (run node collab.mjs history -w <folder> to see the numbers)"));
    return 2;
  }
  if (args[0] && args[0] !== "restore" && args[0] !== "list") {
    log(L(`不認得「${args[0]}」。用法：node collab.mjs history -w 資料夾、node collab.mjs history restore <編號> -w 資料夾（說明：node collab.mjs history --help）`, `Unknown command "${args[0]}". Usage: node collab.mjs history -w <folder>, node collab.mjs history restore <number> -w <folder> (help: node collab.mjs history --help)`));
    return 2;
  }
  if (!existsSync(path.join(workspace, ".collab"))) {
    log(L(`在 ${workspace} 找不到 SoCollab 的紀錄（.collab 資料夾）。用 -w 指定專案資料夾，例如：node collab.mjs history -w .\\workspace`, `No SoCollab records (.collab folder) in ${workspace}. Point -w at the project folder, for example: node collab.mjs history -w ./workspace`));
    return 2;
  }
  if (!gitAvailable()) {
    log(L("這台電腦沒有 git，所以沒有版本點。裝好 git（https://git-scm.com）之後，下一棒開始就會自動存。", "Git isn't installed on this computer, so there are no version points. Install git (https://git-scm.com) and the next turn starts saving them."));
    return 2;
  }
  if (!hasVersions(workspace)) {
    if (json && args[0] !== "restore") {
      log(JSON.stringify({ workspace, versions: [] }, null, 2));
      return 0;
    }
    log(L("這個專案還沒有版本點（升級到 v0.20 以後跑過的專案才有）。", "This project has no version points yet (only projects run with v0.20 or later have them)."));
    return 0;
  }
  const labels = labelsFrom(workspace);
  const list = listVersions(workspace, 500).reverse(); // 最早的是 #1
  if (args[0] === "restore") {
    const ref = String(args[1] ?? "").trim();
    const pick = /^\d{1,4}$/.test(ref) ? list[Number(ref) - 1]?.sha : resolveVersion(workspace, ref.toLowerCase());
    if (!pick) {
      log(L(`找不到版本「${ref}」。先打 node collab.mjs history -w 資料夾 看編號。`, `Version "${ref}" not found. Run node collab.mjs history -w <folder> to see the numbers.`));
      return 2;
    }
    const idx = list.findIndex((x) => x.sha === pick) + 1;
    const name = labels.get(pick)?.label ?? list[idx - 1]?.message ?? pick.slice(0, 7);
    if (dryRun) {
      log(L(`（只預覽）會退回到 #${idx}：${name}（${pick.slice(0, 7)}），退回前會先把現在存一版；沒有改任何檔案。`, `(dry run) Would roll back to #${idx}: ${name} (${pick.slice(0, 7)}); the current state would be saved first. No files changed.`));
      return 0;
    }
    const r = restoreVersion(workspace, pick, { backupMessage: L("退回前的備份", "Backup before rolling back"), message: L(`退回到 #${idx}：${name}`, `Rolled back to #${idx}: ${name}`) });
    if (!r.ok) {
      log(L(`退回失敗：${r.error}`, `Couldn't roll back: ${r.error}`));
      return 1;
    }
    const at = new Date().toISOString();
    const jf = path.join(workspace, ".collab", "journal.jsonl");
    for (const v of [r.backup && { ...r.backup, kind: "backup", label: L("退回前的備份", "Backup before rolling back") }, r.version && { ...r.version, kind: "restore", label: L(`退回到 #${idx}：${name}`, `Rolled back to #${idx}: ${name}`) }].filter(Boolean)) {
      appendFileSync(jf, JSON.stringify({ at, type: "version", runId: "history-cli", sha: v.sha, short: v.short, kind: v.kind, label: v.label, files: v.files, count: v.count }) + "\n");
    }
    appendFileSync(jf, JSON.stringify({ at, type: "restore", runId: "history-cli", to: pick, label: name, removed: r.removed, restored: r.restored }) + "\n");
    // 下一棒的 AI 會看到這則通知（跟插話一樣）
    try {
      const nf = path.join(workspace, ".collab", "NOTE.txt");
      const note = L(`（自動通知）使用者把工作資料夾退回到「${name}」那一版了。請先看現在的檔案，再接著做。`, `(Automatic notice) The user rolled the work folder back to the version "${name}". Look at the files as they are now before carrying on.`);
      writeFileSync(nf, (existsSync(nf) ? readFileSync(nf, "utf8") + "\n" : "") + note, "utf8");
    } catch {}
    log(L(`↩ 已退回到 #${idx}：${name}`, `↩ Rolled back to #${idx}: ${name}`));
    log(L(`   改回原本內容 ${r.restored.length} 個檔案、刪掉之後才新增的 ${r.removed.length} 個。退回前的樣子也存了一版，退錯了可以再退回來。`, `   ${r.restored.length} files back as they were, ${r.removed.length} files added later removed. The state before rolling back was saved too, so you can undo this.`));
    return 0;
  }
  if (json) {
    log(JSON.stringify({ workspace, versions: list.map((x, k) => ({ n: k + 1, sha: x.sha, short: x.short, at: x.at, label: labels.get(x.sha)?.label ?? x.message, files: labels.get(x.sha)?.count ?? null })) }, null, 2));
    return 0;
  }
  log(L(`這個專案的版本點（共 ${list.length} 個，#1 最早）：`, `Version points in this project (${list.length}; #1 is the oldest):`));
  list.forEach((x, k) => {
    const e = labels.get(x.sha);
    const when = new Date(x.at).toLocaleString(en ? "en-US" : "zh-TW", { hour12: false });
    log(`  #${String(k + 1).padEnd(3)} ${x.short}  ${when}  ${e?.label ?? x.message}${e?.count ? L(`（${e.count} 個檔案）`, ` (${e.count} files)`) : ""}`);
  });
  log(L("退回到某一版：node collab.mjs history restore <編號> -w 資料夾（會先把現在存一版，退錯了還能退回來）", "Roll back: node collab.mjs history restore <number> -w <folder> (the current state is saved first, so you can undo it)"));
  return 0;
}
