// ── 儀表板：🧩 Skill 視窗（用到哪些、建議安裝哪些、裝了哪些） ──
// 放進儀表板的 String.raw 裡：不能用反引號和錢字號大括號。
// 「安裝」只有你在這裡按了才會做；有風險的要再確認一次。報告和展示版只能看。

export const SKILLS_CSS = `
.sk-wrap { padding: 14px 18px 18px; display: grid; gap: 16px; font-family: inherit; }
.sk-wrap h4 { margin: 0 0 6px; font-size: 13px; letter-spacing: .02em; opacity: .85; }
.sk-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.sk-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 10px; border-radius: 999px; border: 1px solid var(--line); font-size: 12px; }
.sk-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.sk-list li { padding: 8px 10px; border-radius: 10px; background: var(--card-solid); border: 1px solid var(--line); font-size: 13px; line-height: 1.55; }
.sk-list .sk-name { font-weight: 700; }
.sk-list .sk-meta { opacity: .7; font-size: 12px; }
.sk-offer.ok { border-color: var(--success); }
.sk-offer.warn { border-color: var(--warning); }
.sk-offer.risk { border-color: var(--claude); }
.sk-level { display: inline-block; padding: 1px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; margin-left: 6px; }
.sk-level.ok { background: color-mix(in oklab, var(--success) 15%, transparent); color: var(--success); }
.sk-level.warn { background: color-mix(in oklab, var(--warning) 15%, transparent); color: var(--warning); }
.sk-level.risk { background: color-mix(in oklab, var(--claude) 15%, transparent); color: var(--claude); }
.sk-acts { display: flex; gap: 8px; margin-top: 6px; flex-wrap: wrap; }
.sk-n { display: inline-block; min-width: 18px; margin-left: -6px; padding: 0 6px; border-radius: 999px; background: var(--warning); color: var(--surface); font-size: 11px; font-weight: 700; text-align: center; vertical-align: top; }
.sk-n[hidden], #skill-open[hidden] { display: none !important; }
.tbtn.hot { box-shadow: 0 0 0 1px var(--warning) inset; }
.task-skill { display: inline-block; margin-left: 6px; padding: 0 8px; border-radius: 999px; font-size: 11px; border: 1px solid currentColor; opacity: .8; }
`;

export const SKILLS_JS = String.raw`
// ─────────── 🧩 Skill ───────────
let skLast = null;
const SK_FLAG = {
  scripts: ["附了腳本或程式檔", "ships scripts or program files"],
  network: ["提到連網下載", "mentions going online"],
  delete: ["有刪除檔案的指令", "has commands that delete files"],
  secrets: ["提到金鑰、密碼或 .env", "mentions keys, passwords or .env"],
  exec: ["會執行其他程式（eval、subprocess…）", "runs other programs (eval, subprocess…)"],
};
const SK_LEVEL = { ok: ["看起來安全", "looks safe"], warn: ["要留意", "take a look"], risk: ["有風險", "risky"] };
function skEn() { return !!(window.SoLang && SoLang.lang === "en"); }
function skT(pair) { return skEn() ? pair[1] : pair[0]; }
function drawSkillBtn(s) {
  skLast = s && s.skills;
  const b = $("skill-open");
  if (!b) return;
  b.hidden = !skLast; // skill 功能沒打開：按鈕整個不出現
  if (!skLast) { const nb = b.nextElementSibling; if (nb && nb.classList.contains("sk-n")) nb.hidden = true; return; }
  const n = (skLast.offers || []).filter((o) => o.status === "offered").length;
  b.classList.toggle("hot", n > 0);
  const badge = b.nextElementSibling && b.nextElementSibling.classList.contains("sk-n") ? b.nextElementSibling : null;
  if (badge) { badge.textContent = n ? String(n) : ""; badge.hidden = !n; }
}
function skillHtml() {
  const sk = skLast || { list: [], used: [], offers: [], installed: [], errors: [] };
  const en = skEn();
  const live = mode === "live";
  let h = '<div class="sk-wrap" translate="no">';
  h += "<p class=\"sk-meta\">" + esc(en ? "Skills are short how-to guides. The planner picks one per task, and the AI doing it gets the guide. New ones are only installed after you press Install here." : "Skill 是某類工作的做法說明書。規劃者每項任務配一份，動手的 AI 會拿到內容。新的 skill 只有你在這裡按「安裝」才會裝。") + "</p>";
  h += "<section><h4>" + esc(en ? "Used this run" : "這次用到的") + "</h4>" + (sk.used.length ? '<div class="sk-chips">' + sk.used.map((n) => '<span class="sk-chip">🧩 ' + esc(n) + "</span>").join("") + "</div>" : '<p class="sk-meta">' + esc(en ? "No task is tagged with a skill yet." : "還沒有任務標上 skill。") + "</p>") + "</section>";
  const offers = (sk.offers || []).filter((o) => o.status === "offered");
  if (offers.length) {
    h += "<section><h4>" + esc(en ? "Suggested (waiting for you)" : "建議安裝（等你決定）") + '</h4><ul class="sk-list">';
    for (const o of offers) {
      const lv = o.scan.level;
      h += '<li class="sk-offer ' + lv + '"><span class="sk-name">' + esc(o.name) + '</span><span class="sk-level ' + lv + '">' + esc(skT(SK_LEVEL[lv])) + "</span>";
      h += '<div class="sk-meta">' + esc((en ? "From " : "來源：") + o.sourceName + " · " + o.path + (o.commit ? " @" + o.commit : "")) + "</div>";
      if (o.description) h += "<div>" + esc(o.description) + "</div>";
      h += '<div class="sk-meta">' + esc((en ? "License: " : "授權：") + (o.license || (en ? "not stated (check before installing)" : "沒寫（裝之前請自己確認）"))) + "</div>";
      if (o.why || o.keyword) h += '<div class="sk-meta">' + esc((en ? "Why: " : "為什麼建議：") + (o.why || o.keyword)) + "</div>";
      h += '<div class="sk-meta">' + esc((en ? "Files: " : "檔案：") + o.scan.count + (o.scan.flags.length ? (en ? " · flags: " : "・掃描發現：") + o.scan.flags.map((f) => skT(SK_FLAG[f] || [f, f])).join(en ? ", " : "、") : "")) + "</div>";
      if (live) h += '<div class="sk-acts"><button class="tbtn" data-skact="install" data-skid="' + esc(o.id) + '" data-sklv="' + lv + '">' + esc(lv === "risk" ? (en ? "I've read it, install anyway" : "我看過了，還是要裝") : (en ? "Install to this project" : "安裝到這個專案")) + '</button><button class="tbtn" data-skact="skip" data-skid="' + esc(o.id) + '">' + esc(en ? "Skip" : "略過") + "</button></div>";
      h += "</li>";
    }
    h += "</ul></section>";
  }
  h += "<section><h4>" + esc(en ? "Available skills" : "可以用的 skill") + "</h4>";
  if (sk.list.length) {
    const mine = new Set((sk.installed || []).map((x) => x.name));
    h += '<ul class="sk-list">' + sk.list.map((x) => "<li><span class=\"sk-name\">" + esc(x.name) + '</span> <span class="sk-meta">' + esc(x.scope === "project" ? (en ? "this project" : "這個專案") : (en ? "yours" : "你的")) + "</span>" + (x.description ? "<div>" + esc(x.description) + "</div>" : "") + (live && mine.has(x.name) ? '<div class="sk-acts"><button class="tbtn" data-skact="remove" data-skname="' + esc(x.name) + '">' + esc(en ? "Remove" : "移除") + "</button></div>" : "") + "</li>").join("") + "</ul>";
  } else h += '<p class="sk-meta">' + esc(en ? "None found in this project's .claude/skills, ~/.claude/skills or ~/.codex/skills." : "這個專案的 .claude/skills、~/.claude/skills、~/.codex/skills 裡都還沒有。") + "</p>";
  h += "</section>";
  if ((sk.errors || []).length) h += '<p class="sk-meta">' + esc((en ? "Couldn't reach: " : "連不到來源：") + sk.errors.map((e) => e.source).join(", ")) + "</p>";
  return h + "</div>";
}
function openSkills() { openModal(skEn() ? "Skills" : "Skill", "", skillHtml()); }
document.addEventListener("click", async (e) => {
  if (e.target.closest && e.target.closest("#skill-open")) { openSkills(); return; }
  const b = e.target.closest && e.target.closest("[data-skact]");
  if (!b || mode !== "live") return;
  const act = b.getAttribute("data-skact");
  const en = skEn();
  let risky = false;
  if (act === "install" && b.getAttribute("data-sklv") === "risk") {
    if (!confirm(en ? "This skill has risk flags (see the card). Install it into this project anyway?" : "這個 skill 有風險標記（看卡片上寫的）。還是要裝到這個專案嗎？")) return;
    risky = true;
  }
  b.disabled = true;
  const r = await post("/api/skill", { action: act, id: b.getAttribute("data-skid") || "", name: b.getAttribute("data-skname") || "", risky: risky }).catch(() => null);
  if (r && r.ok) toast(act === "install" ? { zh: "裝好了，下一棒就能用", en: "Installed; the next turn can use it" } : act === "remove" ? { zh: "移除了", en: "Removed" } : { zh: "略過了", en: "Skipped" }, "ok");
  else { toast((r && r.error) || { zh: "沒成功", en: "Didn't work" }, ""); b.disabled = false; }
  try { const s = await fetch("/api/state?t=" + encodeURIComponent(token)).then((x) => x.json()); drawSkillBtn(s); } catch {}
  if (!$("diffbox").hidden) $("diff-body").innerHTML = skillHtml();
});
`;
