// 控制台的「🕘 版本」視窗：每一棒存下的版本點、每一版改了哪些檔案、退回到某一版。
// 版本點本身由 lib/versions.mjs 存在每個專案自己的 .collab/history.git（不碰你的 .git、不推送）。
// 這段程式會放進控制台網頁（String.raw 樣板），所以裡面不能用反引號和錢字號加大括號。

import { FONT_UI } from "./theme.mjs";

export const VERSIONS_CSS = `
  .vwrap { padding: 12px 16px 16px; font: 14px/1.55 ${FONT_UI}; }
  .vlist { display: grid; gap: 8px; }
  .ver { border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; background: var(--card); }
  .ver.cur { border-color: var(--code); }
  .ver .vh { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .ver .vh b { font-variant-numeric: tabular-nums; }
  .ver .vt { color: var(--dim); font-size: 12px; font-variant-numeric: tabular-nums; }
  .ver .vh .sp { flex: 1; }
  .ver .vk { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: var(--chip, color-mix(in oklab, var(--fg-3) 15%, transparent)); }
  .ver .files { margin-top: 6px; }
  .ver .vmore { color: var(--dim); font-size: 12px; }
  .vtip { color: var(--dim); font-size: 13px; margin: 0 0 10px; line-height: 1.6; }
`;

export const VERSIONS_JS = String.raw`
// ── 版本點 ──
function verTime(at) {
  const d = new Date(at);
  if (isNaN(d)) return "";
  const p = (x) => String(x).padStart(2, "0");
  return (d.getMonth() + 1) + "/" + d.getDate() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}
function verFiles(v) {
  const en = window.SoLang && SoLang.lang === "en";
  const fs = v.files || [];
  if (!fs.length) return "";
  const cls = { A: "f-add", M: "f-mod", D: "f-del" }, sign = { A: "+", M: "~", D: "−" };
  const canDiff = v.kind === "turn" && v.n;
  const shown = fs.slice(0, 30).map((f) => {
    const st = f.st || "M", num = f.add != null ? ' <small><span class="pa">+' + f.add + '</span> <span class="pd">−' + f.del + "</span></small>" : "";
    if (canDiff) return '<button type="button" class="f ' + cls[st] + '" data-n="' + esc(v.n) + '" data-f="' + esc(f.path) + '">' + sign[st] + " " + esc(f.path) + num + "</button>";
    return '<span class="f ' + cls[st] + '">' + sign[st] + " " + esc(f.path) + num + "</span>";
  });
  const more = fs.length > 30 ? '<span class="vmore">' + (en ? "and " + (fs.length - 30) + " more" : "還有 " + (fs.length - 30) + " 個") + "</span>" : "";
  return '<div class="files">' + shown.join("") + more + "</div>";
}
function openVersions() {
  const s = lastState || {};
  const en = window.SoLang && SoLang.lang === "en";
  const vs = (s.versions || []).slice();
  const canRestore = !SNAP && mode === "live" && isLive(s) && s.versionsOn;
  const KIND = en ? { start: "start", turn: "turn", backup: "backup", restore: "rolled back" } : { start: "起點", turn: "這一棒", backup: "備份", restore: "退回" };
  let html = '<p class="vtip">' + (en
    ? "Each time a turn changes files, a version is saved by itself. Rolling back first saves the current state too, so you can always come back. Versions live in this project's .collab folder; your own git and remotes are never touched. In a terminal: node collab.mjs history -w &lt;folder&gt;"
    : "每一棒有改檔案就自動存一版。退回之前也會先把現在的樣子存一版，所以退回了也能再退回來。版本只存在這個專案的 .collab 資料夾，不會動你自己的 git，也不會推送到網路上。終端機也能看：node collab.mjs history -w &lt;資料夾&gt;") + "</p>";
  if (!s.versionsOn && !vs.length) html += '<div class="note">' + (en ? "No version points: git wasn't found on this computer (or --no-versions was used)." : "沒有版本點：這台電腦找不到 git（或用了 --no-versions）。") + "</div>";
  else if (!vs.length) html += '<div class="note">' + (en ? "No versions yet." : "還沒有版本。") + "</div>";
  else {
    if (s.versionsOn && !canRestore && !SNAP && mode === "live") html += '<p class="vtip">' + (en ? "Rolling back works while the task is running: press Cool down first so no AI is working." : "退回要在任務還在跑的時候：先按「冷卻」讓 AI 停下來再退。") + "</p>";
    html += '<div class="vlist">' + vs.map((v, i) => ({ v, i })).reverse().map(({ v, i }) =>
      '<div class="ver' + (i === vs.length - 1 ? " cur" : "") + '"><div class="vh"><b>#' + (i + 1) + "</b><span>" + esc(v.label || v.short) + '</span><span class="vk">' + esc(KIND[v.kind] || v.kind || "") + '</span><span class="sp"></span><span class="vt" translate="no">' + esc(verTime(v.at)) + " · " + esc(v.short || "") + "</span>" +
      (canRestore && i < vs.length - 1 ? '<button class="btn" data-restore="' + esc(v.sha) + '" data-vname="' + esc(v.label || v.short) + '">' + (en ? "↩ Roll back to this" : "↩ 退回到這一版") + "</button>" : "") +
      (i === vs.length - 1 ? '<span class="vk">' + (en ? "now" : "現在") + "</span>" : "") +
      "</div>" + verFiles(v) + "</div>").join("") + "</div>";
  }
  html = '<div class="vwrap">' + html + "</div>";
  openModal(en ? "🕘 Versions" : "🕘 版本", vs.length ? (en ? vs.length + " versions" : vs.length + " 個版本") : "", html);
}
async function restoreTo(sha, name) {
  const en = window.SoLang && SoLang.lang === "en";
  const ok = window.confirm(en
    ? "Roll the work folder back to \"" + name + "\"?\n\nFiles change back to that version, and files added after it are removed. The current state is saved as a version first, so you can come back."
    : "把工作資料夾退回到「" + name + "」？\n\n檔案會變回那一版的樣子，之後才新增的檔案會刪掉。退回前會先把現在的樣子存一版，所以可以再退回來。");
  if (!ok) return;
  const r = await post("/api/restore", { sha }).catch(() => null);
  if (r && r.ok) { toast({ zh: "退回了：改回 " + r.restored + " 個檔案、刪掉 " + r.removed + " 個", en: "Rolled back: " + r.restored + " files restored, " + r.removed + " removed" }, "ok"); $("diffbox").hidden = true; }
  else toast((r && r.error) || { zh: "退不回去", en: "Couldn't roll back" }, "");
}
document.addEventListener("click", (e) => {
  const rb = e.target.closest && e.target.closest("button[data-restore]");
  if (rb) { e.preventDefault(); restoreTo(rb.getAttribute("data-restore"), rb.getAttribute("data-vname")); return; }
  if (e.target.closest && e.target.closest("#ver-open")) openVersions();
});
`;
