// 儀表板上的 PM 區塊：對話框、規格書、任務清單、階段成果（結案）
// 這些字串會塞進 String.raw 的頁面樣板：裡面不能有反引號，也不能有「錢號加左大括號」。

import { MINI_CLAUDE, MINI_CODEX } from "./theme.mjs";

export const PM_CSS = String.raw`
  /* ── PM ── */
  .pmwrap { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 14px; margin: 14px 0; }
  .pmwrap > .panel { margin: 0; }
  @media (max-width: 860px) { .pmwrap { grid-template-columns: 1fr; } }
  .pmhead { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  .pmhead h2 { margin: 0; }
  .pmhead .who { color: var(--muted); font-size: 13px; }
  .pmav { width: 40px; height: 40px; flex: 0 0 auto; display: grid; place-items: center; border-radius: 12px; background: rgba(5, 10, 22, .55); border: 1px solid var(--line2); }
  .pmav svg { width: 32px; height: 32px; }
  .pmav .mini-claude, .pmav .mini-codex { display: none; }
  .pmav.as-Claude .mini-claude, .pmav.as-Codex .mini-codex { display: block; }
  .pmlog { list-style: none; margin: 0; padding: 4px 2px; display: flex; flex-direction: column; gap: 8px; max-height: 340px; overflow: auto; scroll-behavior: smooth; }
  .pmlog li { max-width: 88%; padding: 8px 12px; border-radius: 14px; font-size: 14.5px; line-height: 1.6; word-break: break-word; animation: pmIn .35s ease-out both; }
  .pmlog li.user { align-self: flex-end; background: rgba(110, 231, 255, .12); border: 1px solid rgba(110, 231, 255, .3); border-bottom-right-radius: 4px; }
  .pmlog li.pm { align-self: flex-start; background: rgba(15, 23, 43, .85); border: 1px solid var(--line2); border-bottom-left-radius: 4px; }
  .pmlog li.system { align-self: center; max-width: 96%; background: none; color: var(--muted); font-size: 12.5px; padding: 2px 8px; }
  .pmlog li.ms { border-color: rgba(62, 230, 166, .45); }
  .pmlog .by { display: block; font-size: 11.5px; color: var(--muted); margin-bottom: 2px; }
  .pmlog .relay { margin-top: 6px; padding: 6px 9px; border-radius: 8px; background: rgba(154, 107, 255, .12); border-left: 3px solid var(--plan); font-size: 13px; }
  .pmlog .relay b { color: var(--plan); }
  .pmlog .urgent { display: inline-block; margin-top: 6px; padding: 1px 8px; border-radius: 999px; background: rgba(255, 200, 87, .16); color: var(--review); font-size: 12px; font-weight: 600; }
  .pmlog .md h3, .pmlog .md h4, .mdbox h3, .mdbox h4 { margin: 8px 0 4px; font-size: 15px; }
  .pmlog .md ul, .mdbox ul { margin: 4px 0; padding-left: 20px; }
  .pmlog .md p, .mdbox p { margin: 4px 0; }
  .md code, .mdbox code { font-family: inherit; background: rgba(5, 10, 22, .6); padding: 0 4px; border-radius: 4px; }
  .pmtyping { color: var(--muted); font-size: 13px; min-height: 20px; }
  .pmtyping i { display: inline-block; width: 5px; height: 5px; margin: 0 1px; border-radius: 50%; background: var(--codex-hi); animation: pmDot 1s ease-in-out infinite; }
  .pmtyping i:nth-child(2) { animation-delay: .15s; } .pmtyping i:nth-child(3) { animation-delay: .3s; }
  .pmbox { display: flex; gap: 8px; align-items: flex-end; margin-top: 6px; }
  .pmbox textarea { flex: 1; min-height: 44px; max-height: 160px; resize: vertical; font: inherit; color: var(--ink); padding: 9px 11px; border-radius: 12px; border: 1px solid var(--line2); background: rgba(5, 10, 22, .55); }
  .pmbox textarea:focus { outline: none; border-color: var(--codex-hi); box-shadow: 0 0 0 3px rgba(110, 231, 255, .16); }
  .pmquick { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .pmquick button { font: inherit; font-size: 12.5px; color: var(--muted); padding: 3px 10px; border-radius: 999px; border: 1px solid var(--line2); background: rgba(15, 23, 43, .6); cursor: pointer; }
  .pmquick button:hover { color: var(--ink); border-color: var(--codex-hi); }
  @keyframes pmIn { from { opacity: 0; transform: translateY(6px); } }
  @keyframes pmDot { 0%, 100% { opacity: .25; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-3px); } }

  /* 任務清單 */
  .tasks .prog { height: 8px; border-radius: 99px; background: rgba(5, 10, 22, .6); overflow: hidden; margin: 6px 0 10px; }
  .tasks .prog i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, var(--codex-hi), var(--ok)); box-shadow: 0 0 12px rgba(62, 230, 166, .6); transition: width .8s cubic-bezier(.2, .8, .2, 1); }
  .tasks ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; max-height: 300px; overflow: auto; }
  .tasks li { display: flex; gap: 8px; align-items: flex-start; font-size: 14px; padding: 3px 4px; border-radius: 6px; }
  .tasks li .bx { flex: 0 0 auto; width: 17px; height: 17px; margin-top: 2px; border-radius: 5px; border: 1.5px solid var(--line2); display: grid; place-items: center; font-size: 12px; color: var(--on-bright); }
  .tasks li.done { color: var(--muted); }
  .tasks li.done .bx { background: var(--ok); border-color: var(--ok); }
  .tasks li.next .bx { border-color: var(--codex-hi); box-shadow: 0 0 8px rgba(110, 231, 255, .6); }
  .tasks .empty { color: var(--muted); font-size: 14px; }

  /* 規格書 */
  .specgrid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; }
  @media (max-width: 860px) { .specgrid { grid-template-columns: 1fr; } }
  .panel.spec { border-color: rgba(154, 107, 255, .45); box-shadow: 0 0 0 1px rgba(154, 107, 255, .15), 0 20px 60px -30px rgba(154, 107, 255, .7); }
  .spec .say { color: var(--muted); margin: 0 0 10px; }
  .qcard { padding: 10px 12px; border-radius: 12px; background: rgba(5, 10, 22, .45); border: 1px solid var(--line); margin-bottom: 10px; }
  .qcard .cat { font-size: 11.5px; color: var(--plan); font-weight: 600; letter-spacing: .04em; }
  .qcard .q { margin: 2px 0 8px; font-weight: 600; }
  .qcard .opts { display: flex; flex-wrap: wrap; gap: 6px; }
  .qcard .opt { font: inherit; font-size: 13.5px; color: var(--ink); padding: 5px 12px; border-radius: 999px; border: 1px solid var(--line2); background: rgba(15, 23, 43, .7); cursor: pointer; transition: background .2s, border-color .2s, transform .15s; }
  .qcard .opt:hover { border-color: var(--plan); }
  .qcard .opt.on { background: rgba(154, 107, 255, .28); border-color: var(--plan); box-shadow: 0 0 12px -2px rgba(154, 107, 255, .7); }
  .qcard .opt.on::before { content: "✓ "; }
  .qcard .opt .def { font-size: 11px; color: var(--muted); margin-left: 4px; }
  .qcard input.other { width: 100%; margin-top: 8px; font: inherit; font-size: 13.5px; color: var(--ink); padding: 6px 10px; border-radius: 9px; border: 1px solid var(--line2); background: rgba(5, 10, 22, .55); }
  .spec textarea.draft { width: 100%; min-height: 360px; resize: vertical; font-family: inherit; font-size: 13.5px; line-height: 1.6; color: var(--ink); padding: 10px 12px; border-radius: 12px; border: 1px solid var(--line2); background: rgba(5, 10, 22, .6); }
  .spec .mdbox { min-height: 360px; max-height: 520px; overflow: auto; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--line2); background: rgba(5, 10, 22, .45); font-size: 14px; }
  .spec .btns, .msbtns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .spec .busy, .ms .busy { display: flex; align-items: center; gap: 10px; color: var(--muted); padding: 12px 0; }
  .spin { width: 18px; height: 18px; border-radius: 50%; border: 2px solid rgba(154, 107, 255, .25); border-top-color: var(--plan); animation: spin .9s linear infinite; }
  .tabs { display: flex; gap: 6px; margin-bottom: 8px; }
  .tabs button { font: inherit; font-size: 12.5px; padding: 3px 10px; border-radius: 8px; border: 1px solid var(--line2); background: none; color: var(--muted); cursor: pointer; }
  .tabs button.on { color: var(--ink); border-color: var(--plan); }

  /* 階段成果 */
  .panel.ms { border-color: rgba(62, 230, 166, .5); box-shadow: 0 0 0 1px rgba(62, 230, 166, .15), 0 20px 60px -30px rgba(62, 230, 166, .7); }
  .panel.ms.closed { border-color: var(--line2); box-shadow: none; }
  .ms .mdbox { font-size: 15px; line-height: 1.7; }
  .ms textarea { width: 100%; min-height: 70px; margin-top: 10px; font: inherit; color: var(--ink); padding: 9px 11px; border-radius: 12px; border: 1px solid var(--line2); background: rgba(5, 10, 22, .55); }
  .btn.big { font-size: 16px; padding: 10px 20px; }
`;

export const PM_HTML = String.raw`
  <section class="panel spec" id="specpanel" hidden></section>
  <section class="panel ms" id="mspanel" hidden></section>
  <div class="pmwrap" id="pmwrap" hidden>
    <section class="panel" id="pmpanel">
      <div class="pmhead"><span class="pmav" id="pm-av">${MINI_CLAUDE}${MINI_CODEX}</span><div><h2>PM 對話框</h2><div class="who" id="pm-who">PM 幫你盯進度、轉達要改的地方</div></div></div>
      <ul class="pmlog" id="pm-log"></ul>
      <div class="pmtyping" id="pm-typing"></div>
      <div class="pmbox" id="pm-box"><textarea id="pm-text" maxlength="4000" placeholder="問現在在做什麼，或說要改什麼（例如：按鈕改藍色、先別做登入）"></textarea><button class="btn primary" id="pm-send">送出</button></div>
      <div class="pmquick" id="pm-quick"><button data-q="現在在做什麼？做到哪了？">現在在做什麼？</button><button data-q="目前完成了哪些功能？還剩什麼？">完成了哪些？</button><button data-q="有沒有遇到問題或需要我決定的事？">需要我決定嗎？</button></div>
    </section>
    <section class="panel tasks" id="taskpanel"><h2>任務清單 <small class="msg" id="task-count"></small></h2><div class="prog"><i id="task-bar"></i></div><ul id="task-list"></ul></section>
  </div>
`;

export const PM_JS = String.raw`
// ─────────── PM：對話框、規格書、任務清單、階段成果 ───────────
function md(src) {
  const lines = String(src || "").split(/\r?\n/);
  let out = "", inList = false;
  const inline = (t) => esc(t).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>");
  const closeList = () => { if (inList) { out += "</ul>"; inList = false; } };
  for (const raw of lines) {
    const l = raw.trimEnd();
    let m;
    if ((m = /^#{1,2}\s+(.*)/.exec(l))) { closeList(); out += "<h3>" + inline(m[1]) + "</h3>"; }
    else if ((m = /^#{3,6}\s+(.*)/.exec(l))) { closeList(); out += "<h4>" + inline(m[1]) + "</h4>"; }
    else if ((m = /^\s*(?:[-*]|\d+[.)])\s+(?:\[( |x|X)\]\s+)?(.*)/.exec(l))) {
      if (!inList) { out += "<ul>"; inList = true; }
      out += "<li>" + (m[1] ? (m[1] === " " ? "☐ " : "☑ ") : "") + inline(m[2]) + "</li>";
    } else if (!l.trim()) closeList();
    else { closeList(); out += "<p>" + inline(l) + "</p>"; }
  }
  closeList();
  return out;
}
const pmUi = { seen: new Set(), specKey: "", specDirty: false, specView: "edit", answers: {}, msKey: "" };
function pmAgent(s) { return (s.pm && s.pm.name) || s.lead || "Claude"; }

function renderPm(s) {
  const live = mode === "live" && isLive(s);
  const pm = s.pm || { chat: [] };
  const wrap = $("pmwrap");
  const any = (pm.chat && pm.chat.length) || (s.tasks && s.tasks.length) || live;
  wrap.hidden = !any || !!s.spec;
  // 頭像：誰在當 PM
  const who = pmAgent(s);
  $("pm-av").className = "pmav as-" + who;
  $("pm-who").textContent = "由 " + who + " 擔任 · 問進度、說要改什麼，它會轉達給正在做事的 AI";
  // 對話
  const log = $("pm-log");
  const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  let added = false;
  for (const m of pm.chat || []) {
    if (pmUi.seen.has(m.id)) continue;
    pmUi.seen.add(m.id);
    added = true;
    const li = document.createElement("li");
    li.className = m.from + (m.kind === "milestone" ? " ms" : "");
    let h = m.from === "pm" ? '<span class="by">PM（' + esc(m.by || who) + "）</span>" : m.from === "user" ? "" : "";
    h += m.from === "pm" ? '<div class="md">' + md(m.text) + "</div>" : esc(m.text);
    for (const r of m.relays || []) h += '<div class="relay"><b>→ 轉給' + esc(r.to === "next" ? "下一棒" : r.to) + "：</b>" + esc(r.text) + "</div>";
    if (m.urgent) h += '<span class="urgent">⚡ 正在做的那一棒先中斷，照新指示重來</span>';
    li.innerHTML = h;
    log.appendChild(li);
  }
  if (!log.children.length) log.innerHTML = '<li class="system">還沒有對話。' + (live ? "有任何想知道或想改的，直接打字問 PM。" : "") + "</li>";
  else { const first = log.querySelector("li.system:first-child"); if (first && first.textContent.indexOf("還沒有對話") === 0) first.remove(); }
  if (added && (atBottom || seen.first)) log.scrollTop = log.scrollHeight;
  $("pm-typing").innerHTML = pm.busy ? "PM 正在想 <i></i><i></i><i></i>" : "";
  $("pm-box").hidden = !live; $("pm-quick").hidden = !live;
  // 任務清單
  const tasks = s.tasks || [];
  const done = tasks.filter((t) => t.done).length;
  $("task-count").textContent = tasks.length ? done + " / " + tasks.length : "";
  $("task-bar").style.width = tasks.length ? Math.round((done / tasks.length) * 100) + "%" : "0%";
  let firstOpen = true;
  $("task-list").innerHTML = tasks.length ? tasks.map((t) => {
    const nx = !t.done && firstOpen; if (nx) firstOpen = false;
    return '<li class="' + (t.done ? "done" : nx ? "next" : "") + '"><span class="bx">' + (t.done ? "✓" : "") + "</span><span>" + esc(t.text) + "</span></li>";
  }).join("") : '<li class="empty">規劃那一棒會列出任務；有規格書的話會照它列。</li>';
  renderSpec(s);
  renderMilestone(s);
}

async function sendPm(text) {
  if (!text) return;
  if (mode !== "live") { toast("報告／展示版不能跟 PM 說話", ""); return; }
  $("pm-send").disabled = true;
  try {
    const r = await post("/api/pm", { text });
    if (r.ok) { $("pm-text").value = ""; toast("送給 PM 了", "ok"); }
    else toast("沒送出：" + (r.error || ""), "bad");
  } catch { toast("沒送出：和程式的連線中斷了", "bad"); }
  $("pm-send").disabled = false;
  lastRaw = "";
}
$("pm-send").addEventListener("click", () => sendPm($("pm-text").value.trim()));
$("pm-text").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); sendPm($("pm-text").value.trim()); } });
$("pm-quick").addEventListener("click", (e) => { const b = e.target.closest("button[data-q]"); if (b) sendPm(b.dataset.q); });

// ── 規格書 ──
function renderSpec(s) {
  const p = $("specpanel");
  const sp = s.spec;
  if (!sp || s.status !== "clarifying") { p.hidden = true; p.innerHTML = ""; pmUi.specKey = ""; return; }
  p.hidden = false;
  const key = sp.round + "|" + sp.busy + "|" + (sp.error || "") + "|" + sp.questions.length;
  if (pmUi.specKey === key) {
    // 只更新草稿（使用者沒在改的時候）
    const ta = p.querySelector("textarea.draft");
    if (ta && !pmUi.specDirty && document.activeElement !== ta && ta.value !== (sp.draft || "")) { ta.value = sp.draft || ""; p.querySelector(".mdbox").innerHTML = md(ta.value); }
    return;
  }
  pmUi.specKey = key;
  if (!sp.busy) pmUi.specDirty = false;
  pmUi.answers = {};
  for (const q of sp.questions) pmUi.answers[q.id] = { pick: q.def != null ? [q.def] : [], other: "" };
  let left = "<h2>📝 規格書 <small class=\"msg\">第 " + (sp.round + 1) + " / " + sp.maxRounds + " 次</small></h2>";
  if (sp.busy) left += '<div class="busy"><span class="spin"></span>PM 正在整理問題和規格書…</div>';
  else {
    if (sp.say) left += '<p class="say">' + esc(sp.say) + "</p>";
    if (sp.error) left += '<p class="say" style="color:var(--bad)">' + esc(sp.error) + "</p>";
    left += sp.questions.map((q) => '<div class="qcard" data-q="' + esc(q.id) + '"><div class="cat">' + esc(q.cat || "問題") + (q.multi ? " · 可複選" : "") + '</div><div class="q">' + esc(q.q) + '</div><div class="opts">' +
      q.options.map((o, i) => '<button class="opt' + (q.def === i ? " on" : "") + '" data-i="' + i + '">' + esc(o) + (q.def === i ? '<span class="def">建議</span>' : "") + "</button>").join("") +
      '</div><input class="other" placeholder="其他（自己寫）" maxlength="500"></div>').join("");
    if (!sp.questions.length && !sp.error) left += '<p class="say">問題都問完了。右邊是完整的規格書，可以直接改；滿意就按「照規格書開發」。</p>';
  }
  const btns = sp.busy ? "" : '<div class="btns">' +
    (sp.questions.length ? '<button class="btn" id="sp-answer">送出回答，再問細一點</button>' : "") +
    (sp.error ? '<button class="btn" id="sp-retry">↻ 再問一次</button>' : "") +
    '<button class="btn ok big" id="sp-start">▶ 照規格書開發</button><button class="btn" id="sp-skip">跳過規格書，直接開工</button></div><div class="msg" id="sp-msg">沒點的題目會用「建議」的選項。</div>';
  const right = '<div class="tabs"><button data-v="edit" class="' + (pmUi.specView === "edit" ? "on" : "") + '">編輯</button><button data-v="view" class="' + (pmUi.specView === "view" ? "on" : "") + '">預覽</button></div>' +
    '<textarea class="draft" spellcheck="false"' + (pmUi.specView === "edit" ? "" : " hidden") + ' placeholder="PM 會邊問邊寫，你也可以直接改"></textarea><div class="mdbox"' + (pmUi.specView === "view" ? "" : " hidden") + "></div>";
  p.innerHTML = '<div class="specgrid"><div>' + left + btns + "</div><div>" + right + "</div></div>";
  const ta = p.querySelector("textarea.draft");
  ta.value = sp.draft || "";
  p.querySelector(".mdbox").innerHTML = md(ta.value);
  ta.addEventListener("input", () => { pmUi.specDirty = true; p.querySelector(".mdbox").innerHTML = md(ta.value); });
  p.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => {
    pmUi.specView = b.dataset.v;
    p.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("on", x === b));
    ta.hidden = pmUi.specView !== "edit"; p.querySelector(".mdbox").hidden = pmUi.specView !== "view";
  }));
  p.querySelectorAll(".qcard").forEach((card) => {
    const q = sp.questions.find((x) => x.id === card.dataset.q);
    card.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => {
      const i = Number(b.dataset.i), a = pmUi.answers[q.id];
      if (q.multi) a.pick = a.pick.includes(i) ? a.pick.filter((x) => x !== i) : a.pick.concat([i]);
      else a.pick = a.pick[0] === i ? [] : [i];
      card.querySelectorAll(".opt").forEach((x) => x.classList.toggle("on", a.pick.includes(Number(x.dataset.i))));
      restart(b, "pop");
    }));
    card.querySelector("input.other").addEventListener("input", (e) => { pmUi.answers[q.id].other = e.target.value; });
  });
  const act = async (action) => {
    if (mode !== "live") return;
    p.querySelectorAll(".btns button").forEach((b) => (b.disabled = true));
    const body = { action, answers: pmUi.answers };
    if (pmUi.specDirty || action === "start") body.markdown = ta.value;
    try {
      const r = await post("/api/spec", body);
      if (!r.ok) { $("sp-msg").textContent = "沒成功：" + (r.error || ""); p.querySelectorAll(".btns button").forEach((b) => (b.disabled = false)); }
      else { $("sp-msg").textContent = action === "start" ? "好，照規格書開工！" : action === "skip" ? "好，直接開工" : "收到，PM 再想想…"; if (action === "start") { confetti(); toast("規格書確認，開工！", "ok"); } }
    } catch { $("sp-msg").textContent = "和程式的連線中斷了"; }
    lastRaw = "";
  };
  const on = (id, a) => { const b = $(id); if (b) b.addEventListener("click", () => act(a)); };
  on("sp-answer", "answer"); on("sp-retry", "retry"); on("sp-start", "start"); on("sp-skip", "skip");
  restart(p, "attn");
}

// ── 階段成果、結案 ──
function renderMilestone(s) {
  const p = $("mspanel");
  const m = s.milestone;
  if (!m || (s.status !== "milestone" && s.status !== "closed")) { p.hidden = true; p.innerHTML = ""; pmUi.msKey = ""; return; }
  p.hidden = false;
  const closed = s.status === "closed";
  const key = (m.busy ? "b" : "t") + "|" + closed + "|" + (m.at || "");
  if (pmUi.msKey === key) return;
  pmUi.msKey = key;
  p.classList.toggle("closed", closed);
  const title = closed ? "📦 已結案" : m.final ? "🎉 做到一個段落了！PM 的成果說明" : "△ 做到一個段落（還有沒通過的地方）";
  if (m.busy) { p.innerHTML = "<h2>" + title + '</h2><div class="busy"><span class="spin"></span>PM 正在用白話整理：做了什麼、有哪些功能、怎麼試用…</div>'; return; }
  p.innerHTML = "<h2>" + title + '</h2><div class="mdbox">' + md(m.text) + "</div>" + (closed
    ? '<div class="msg">交接文件存在 .collab/HANDOFF.md，報告在 .collab/reports。之後想加功能可以重新打開（--resume 加上新需求）。</div>'
    : '<textarea id="ms-text" maxlength="4000" placeholder="還想加什麼或改什麼？寫在這裡按「繼續做」"></textarea><div class="msbtns"><button class="btn ok big" id="ms-close">✔ 結案</button><button class="btn" id="ms-more">繼續做</button></div><div class="msg" id="ms-msg">結案會寫一份交接文件（做了什麼、怎麼用、已知限制、下一步），存好報告，然後結束。</div>');
  if (!closed) {
    if (s.status === "milestone" && m.final) confetti();
    const act = async (body) => {
      if (mode !== "live") return;
      p.querySelectorAll(".msbtns button").forEach((b) => (b.disabled = true));
      try {
        const r = await post("/api/milestone", body);
        if (!r.ok) { $("ms-msg").textContent = "沒成功：" + (r.error || ""); p.querySelectorAll(".msbtns button").forEach((b) => (b.disabled = false)); }
        else { $("ms-msg").textContent = body.action === "close" ? "結案中…" : "收到，接著做"; toast(body.action === "close" ? "結案！" : "收到新需求，接著做", "ok"); }
      } catch { $("ms-msg").textContent = "和程式的連線中斷了"; }
      lastRaw = "";
    };
    $("ms-close").addEventListener("click", () => act({ action: "close" }));
    $("ms-more").addEventListener("click", () => {
      const text = $("ms-text").value.trim();
      if (!text) { $("ms-msg").textContent = "先寫一下接下來要做什麼"; restart($("ms-text"), "shake"); return; }
      act({ action: "continue", text });
    });
  }
  restart(p, "attn");
}
`;
