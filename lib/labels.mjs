// 標籤：讓每個子代理、每項任務一眼看出「屬於哪個模組、做什麼角色、負責哪些案號、做到哪」。
// 比喻：工地每位師傅背心上的名牌：哪一棟（模組，顏色）、什麼工種（角色，小圖示）、負責哪幾間（案號）。
// 控制台的分工表、任務清單、檔案架構圖都用同一套名牌，也都能點名牌篩選。
// 這個檔案的內容會直接放進網頁裡，所以裡面不能用反引號和 ${。

import { KINDS, MOD_COLORS } from "./modules.mjs";

const ROLE_ICON = Object.fromEntries([...KINDS.map((k) => [k.key, k.icon]), ["core", "puzzle"], ["check", "scan-search"]]);
const ROLE_ZH = Object.fromEntries([...KINDS.map((k) => [k.key, k.short]), ["core", "核心"], ["check", "檢查"]]);

export const LABELS_CSS = String.raw`
  /* 標籤（名牌）：模組有顏色、角色有圖示、案號用等寬字 */
  .lb { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; line-height: 18px; padding: 0 7px; border-radius: 99px; border: 1px solid var(--line2, var(--line)); color: var(--muted); white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
  .lb .ico { width: 12px; height: 12px; vertical-align: 0; }
  .lb-mod { --mc: var(--claude); color: var(--mc); border-color: color-mix(in srgb, var(--mc) 55%, transparent); background: color-mix(in srgb, var(--mc) 12%, transparent); font-weight: 600; }
  .lb-mod b { font: 700 11px/1 var(--mono, ui-monospace, monospace); }
  .lb-id { font: 600 11px/18px var(--mono, ui-monospace, monospace); letter-spacing: .03em; color: var(--codex-hi, var(--code)); border-color: color-mix(in srgb, var(--codex-hi, var(--code)) 35%, transparent); }
  .lb-wave { border-style: dashed; }
  .lb-out { color: var(--warning); border-color: color-mix(in srgb, var(--warning) 50%, transparent); }
  .lbs { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
  /* 篩選列 */
  .lbf { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 6px 12px; border-bottom: 1px solid var(--line); font-size: 12px; color: var(--muted); }
  .lbf button.lb { cursor: pointer; background: transparent; font: inherit; font-size: 11px; }
  .lbf button.lb:hover { color: var(--text, inherit); }
  .lbf button.lb.on { outline: 2px solid color-mix(in srgb, var(--mc, var(--code)) 70%, transparent); outline-offset: 1px; color: var(--text, inherit); }
  .wtab .wt-row.lb-off, .tasks li.lb-off, .tasks .mhead.lb-off { display: none; }
  /* 任務清單的模組標題 */
  .tasks .mhead { --mc: var(--claude); display: flex; align-items: center; gap: 8px; margin: 8px 0 2px; padding: 2px 4px; font-size: 12px; font-weight: 700; color: var(--mc); list-style: none; }
  .tasks .mhead:first-child { margin-top: 0; }
  .tasks .mhead .ml { font: 700 12px/18px var(--mono, ui-monospace, monospace); min-width: 20px; text-align: center; border-radius: 6px; background: color-mix(in srgb, var(--mc) 18%, transparent); }
  .tasks .mhead .mn { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tasks .mhead .mp { margin-left: auto; font: 500 11px/1 var(--mono, ui-monospace, monospace); color: var(--muted); }
  .tasks .mhead button { border: 0; background: transparent; color: var(--muted); cursor: pointer; padding: 2px 4px; border-radius: 6px; font-size: 11px; }
  .tasks .mhead button:hover { color: var(--text, inherit); background: color-mix(in srgb, var(--line) 60%, transparent); }
  .tasks li .tid.mc { color: var(--mc); background: color-mix(in srgb, var(--mc) 12%, transparent); border-color: color-mix(in srgb, var(--mc) 40%, transparent); }
  .tasks .mtools { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 6px; }
  .tasks .mtools button.lb { cursor: pointer; background: transparent; font: inherit; font-size: 11px; }
  .tasks .mtools button.lb.on { outline: 2px solid color-mix(in srgb, var(--mc, var(--code)) 70%, transparent); outline-offset: 1px; color: var(--text, inherit); }
`;

export const LABELS_JS = String.raw`
// ── 標籤（名牌）──
const MOD_COLORS = __COLORS__;
const ROLE_ICON = __ICONS__;
const ROLE_ZH = __ROLES__;
function modColor(letter) { const k = (String(letter || "A").charCodeAt(0) - 65) % MOD_COLORS.length; return MOD_COLORS[(k + MOD_COLORS.length) % MOD_COLORS.length]; }
function modName(s, letter) { const m = ((s && s.modules) || []).find((x) => x.letter === letter); return m ? m.name : ""; }
function modChip(s, letter, name) {
  if (!letter) return "";
  const nm = name != null ? name : modName(s, letter);
  return '<span class="lb lb-mod" style="--mc:' + modColor(letter) + '" title="模組 ' + esc(letter) + (nm ? "：" + esc(nm) : "") + '"><b>' + esc(letter) + "</b>" + (nm ? '<span translate="no">' + esc(nm) + "</span>" : "") + "</span>";
}
function roleChip(role) {
  if (!role) return "";
  return '<span class="lb lb-role" title="角色"><i class="ico ico-' + (ROLE_ICON[role] || "puzzle") + '"></i>' + esc(ROLE_ZH[role] || role) + "</span>";
}
function idChips(ids) { return (ids || []).map((id) => '<span class="lb lb-id" translate="no">' + esc(id) + "</span>").join(""); }
/** 一份子任務的名牌：模組、角色、案號、第幾批 */
function workerChips(s, w) {
  const wave = w.wave > 1 ? (w.pipe && w.deps && w.deps.length
    ? '<span class="lb lb-wave" title="流水線：等的那幾份做完、合併回正本就開始，不用等整批">等 ' + w.deps.map((d) => "#" + d).join(" ") + "</span>"
    : '<span class="lb lb-wave" title="有依賴，等前面的做完、合併回正本才開始">第 ' + w.wave + " 批" + (w.deps && w.deps.length ? " · 等 " + w.deps.map((d) => "#" + d).join(" ") : "") + "</span>") : "";
  const out = w.outside && w.outside.length ? '<span class="lb lb-out" title="' + esc(w.outside.join("、")) + '">' + w.outside.length + " 個檔案超出負責範圍</span>" : "";
  const html = modChip(s, w.mod, w.modName || modName(s, w.mod)) + roleChip(w.role) + idChips(w.ids) + wave + out;
  return html ? '<span class="lbs">' + html + "</span>" : "";
}
// 篩選：{ k: "mod" | "role", v } 或 null（全部）
let lbFilter = null;
function lbMatch(el) { return !lbFilter || el.getAttribute("data-" + lbFilter.k) === lbFilter.v; }
function lbBar(s, ws) {
  const mods = [...new Set(ws.map((w) => w.mod).filter(Boolean))].sort();
  const roles = [...new Set(ws.map((w) => w.role).filter(Boolean))];
  if (mods.length < 2 && roles.length < 2) return "";
  const on = (k, v) => (lbFilter && lbFilter.k === k && lbFilter.v === v ? " on" : "");
  return '<div class="lbf"><span><i class="ico ico-funnel"></i> 篩選</span><button type="button" class="lb' + (lbFilter ? "" : " on") + '" data-lbf="">全部</button>' +
    mods.map((m) => '<button type="button" class="lb lb-mod' + on("mod", m) + '" style="--mc:' + modColor(m) + '" data-lbf="mod:' + esc(m) + '"><b>' + esc(m) + "</b>" + (modName(s, m) ? '<span translate="no">' + esc(modName(s, m)) + "</span>" : "") + "</button>").join("") +
    (roles.length > 1 ? roles.map((r) => '<button type="button" class="lb lb-role' + on("role", r) + '" data-lbf="role:' + esc(r) + '"><i class="ico ico-' + (ROLE_ICON[r] || "puzzle") + '"></i>' + esc(ROLE_ZH[r] || r) + "</button>").join("") : "") + "</div>";
}
function lbApply() {
  document.querySelectorAll(".wtab .wt-row[data-mod]").forEach((el) => el.classList.toggle("lb-off", !lbMatch(el)));
  // 任務清單只照模組篩（任務沒有角色）
  document.querySelectorAll(".tasks li[data-mod], .tasks .mhead[data-mod]").forEach((el) => el.classList.toggle("lb-off", Boolean(lbFilter && lbFilter.k === "mod" && el.getAttribute("data-mod") !== lbFilter.v)));
  document.querySelectorAll("[data-lbf]").forEach((b) => { const v = b.getAttribute("data-lbf"); b.classList.toggle("on", lbFilter ? v === lbFilter.k + ":" + lbFilter.v : v === ""); });
  if (typeof FM !== "undefined" && FM.setModule) FM.setModule(lbFilter && lbFilter.k === "mod" ? lbFilter.v : "");
}
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("[data-lbf]");
  if (!b) return;
  const v = b.getAttribute("data-lbf");
  const next = v ? { k: v.split(":")[0], v: v.slice(v.indexOf(":") + 1) } : null;
  lbFilter = next && lbFilter && lbFilter.k === next.k && lbFilter.v === next.v ? null : next; // 再點一次就取消
  lbApply();
});
// 改模組名稱、加新模組（只有即時模式；報告／展示版不能改）
async function editModule(letter) {
  const en = window.SoLang && SoLang.lang === "en";
  if (mode !== "live") { toast({ zh: "報告／展示版不能改模組", en: "Modules can't be changed in a report or demo" }, ""); return; }
  const cur = letter ? modName(lastState, letter) : "";
  const ask = letter ? (en ? "New name for module " + letter + ":" : "模組 " + letter + " 的新名稱：") : (en ? "Name of the new module (for example: Payments, Notifications, Admin):" : "新模組的名稱（例如：金流、通知、後台）：");
  const name = window.prompt(ask, cur);
  if (name == null || !name.trim() || name.trim() === cur) return;
  const r = await post("/api/module", { letter: letter || "", name: name.trim() }).catch(() => null);
  if (r && r.ok) toast(letter ? { zh: "模組 " + letter + " 改名了，下一棒就會用", en: "Module " + letter + " renamed; the next turn uses it" } : { zh: "加了模組 " + r.letter + "，下一棒就會用", en: "Added module " + r.letter + "; the next turn uses it" }, "ok");
  else toast((r && r.error) || { zh: "改不了", en: "Couldn't change it" }, "");
}
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("[data-modedit]");
  if (b) editModule(b.getAttribute("data-modedit"));
});
`
  .replace('__COLORS__', JSON.stringify(MOD_COLORS))
  .replace('__ICONS__', JSON.stringify(ROLE_ICON))
  .replace('__ROLES__', JSON.stringify(ROLE_ZH));
