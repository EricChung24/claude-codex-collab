// 儀表板上的 PM 區塊：對話框、規格書、任務清單、階段成果（結案）
// 這些字串會塞進 String.raw 的頁面樣板：裡面不能有反引號，也不能有「錢號加左大括號」。

import { MINI_CLAUDE, MINI_CODEX, MINI_GEMINI } from "./theme.mjs";

export const PM_CSS = String.raw`
  /* ── PM ── */
  .pmwrap { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 14px; margin: 14px 0; }
  .pmwrap > .panel { margin: 0; }
  @media (max-width: 860px) { .pmwrap { grid-template-columns: 1fr; } }
  .pmhead { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  .pmhead h2 { margin: 0; }
  .pmhead .who { color: var(--muted); font-size: 13px; }
  .pmav { width: 40px; height: 40px; flex: 0 0 auto; display: grid; place-items: center; border-radius: 12px; background: color-mix(in oklab, var(--bg) 55%, transparent); border: 1px solid var(--line2); }
  .pmav svg { width: 32px; height: 32px; }
  .pmav .mini-claude, .pmav .mini-codex, .pmav .mini-gemini { display: none; }
  .pmav.as-Claude .mini-claude, .pmav.as-Codex .mini-codex, .pmav.as-Gemini .mini-gemini { display: block; }
  .pmlog { list-style: none; margin: 0; padding: 4px 2px; display: flex; flex-direction: column; gap: 8px; min-height: 160px; max-height: 340px; overflow: auto; overscroll-behavior: contain; }
  .logwrap { position: relative; }
  .pmtyping { min-height: 1.6em; }
  .pmlog li { max-width: 88%; padding: 8px 12px; border-radius: 14px; font-size: 15px; line-height: 1.6; word-break: break-word; animation: pmIn .35s ease-out both; }
  .pmlog li.user { align-self: flex-end; background: color-mix(in oklab, var(--info) 12%, transparent); border: 1px solid color-mix(in oklab, var(--info) 30%, transparent); border-bottom-right-radius: 4px; }
  .pmlog li.pm { align-self: flex-start; background: color-mix(in oklab, var(--surface) 85%, transparent); border: 1px solid var(--line2); border-bottom-left-radius: 4px; }
  .pmlog li.system { align-self: center; max-width: 96%; background: none; color: var(--muted); font-size: 13px; padding: 2px 8px; }
  .pmlog li.ms { border-color: color-mix(in oklab, var(--success) 45%, transparent); }
  .pmlog li.learn { border-color: color-mix(in oklab, var(--warning) 45%, transparent); background: linear-gradient(180deg, color-mix(in oklab, var(--warning) 7%, transparent), color-mix(in oklab, var(--surface) 85%, transparent)); }
  .learnsw { margin-left: auto; display: inline-flex; align-items: center; gap: 7px; padding: 5px 11px 5px 7px; border-radius: 999px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--bg) 55%, transparent); color: var(--muted); font: inherit; font-size: 13px; cursor: pointer; transition: border-color .2s, color .2s, background .2s; }
  .learnsw .knob { position: relative; width: 28px; height: 16px; border-radius: 999px; background: color-mix(in oklab, var(--fg-2) 28%, transparent); transition: background .2s; }
  .learnsw .knob::after { content: ""; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: var(--fg); transition: transform .2s; }
  .learnsw[aria-pressed="true"] { color: var(--ink); border-color: color-mix(in oklab, var(--warning) 55%, transparent); background: color-mix(in oklab, var(--warning) 10%, transparent); }
  .learnsw[aria-pressed="true"] .knob { background: var(--review); }
  .learnsw[aria-pressed="true"] .knob::after { transform: translateX(12px); }
  .learnsw:focus-visible { outline: 2px solid var(--codex-hi); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .learnsw, .learnsw .knob, .learnsw .knob::after { transition: none; } }
  .pmlog .by { display: block; font-size: 12px; color: var(--muted); margin-bottom: 2px; }
  .pmlog .relay { margin-top: 6px; padding: 6px 9px; border-radius: 8px; background: color-mix(in oklab, var(--accent) 12%, transparent); border-left: 3px solid var(--plan); font-size: 13px; }
  .pmlog .relay b { color: var(--plan); }
  .pmlog .urgent { display: inline-block; margin-top: 6px; padding: 1px 8px; border-radius: 999px; background: color-mix(in oklab, var(--warning) 16%, transparent); color: var(--review); font-size: 12px; font-weight: 600; }
  .pmlog .md-doc { font-size: 14px; line-height: 1.6; }
  .pmlog .md-doc h1, .pmlog .md-doc h2, .pmlog .md-doc h3 { font-size: 15px; margin: 8px 0 4px; padding: 0; border: 0; }
  .pmlog .md-doc h4, .pmlog .md-doc h5, .pmlog .md-doc h6 { font-size: 14px; margin: 6px 0 3px; }
  .pmlog .md-doc p { margin: 4px 0; }
  .pmlog .md-doc pre.md-code { max-height: 260px; }
  .pmtyping { color: var(--muted); font-size: 13px; min-height: 20px; }
  .pmtyping i { display: inline-block; width: 5px; height: 5px; margin: 0 1px; border-radius: 50%; background: var(--codex-hi); animation: pmDot 1s ease-in-out infinite; }
  .pmtyping i:nth-child(2) { animation-delay: .15s; } .pmtyping i:nth-child(3) { animation-delay: .3s; }
  .pmbox { display: flex; gap: 8px; align-items: flex-end; margin-top: 6px; }
  .pmbox textarea { flex: 1; min-height: 44px; max-height: 160px; resize: vertical; font: inherit; color: var(--ink); padding: 9px 11px; border-radius: 12px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--bg) 55%, transparent); }
  .pmbox textarea:focus { outline: none; border-color: var(--codex-hi); box-shadow: 0 0 0 3px color-mix(in oklab, var(--info) 16%, transparent); }
  .pmquick { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .pmquick button { font: inherit; font-size: 13px; color: var(--muted); padding: 3px 10px; border-radius: 999px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--surface) 60%, transparent); cursor: pointer; }
  .pmquick button:hover { color: var(--ink); border-color: var(--codex-hi); }
  @keyframes pmIn { from { opacity: 0; transform: translateY(6px); } }
  @keyframes pmDot { 0%, 100% { opacity: .25; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-3px); } }

  /* 任務清單 */
  .tasks .prog { height: 8px; border-radius: 99px; background: color-mix(in oklab, var(--bg) 60%, transparent); overflow: hidden; margin: 6px 0 10px; }
  .tasks .prog i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, var(--codex-hi), var(--ok)); box-shadow: 0 0 12px color-mix(in oklab, var(--success) 60%, transparent); transition: width .8s cubic-bezier(.2, .8, .2, 1); }
  .tasks ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; max-height: 300px; overflow: auto; }
  .tasks li { display: flex; gap: 8px; align-items: flex-start; font-size: 14px; padding: 3px 4px; border-radius: 6px; }
  .tasks li .bx { flex: 0 0 auto; width: 17px; height: 17px; margin-top: 2px; border-radius: 5px; border: 1.5px solid var(--line2); display: grid; place-items: center; font-size: 12px; color: var(--on-bright); }
  .tasks li.done { color: var(--muted); }
  .tasks li.done .bx { background: var(--ok); border-color: var(--ok); }
  .tasks li.next .bx { border-color: var(--codex-hi); box-shadow: 0 0 8px color-mix(in oklab, var(--info) 60%, transparent); }
  .tasks .empty { color: var(--muted); font-size: 14px; }
  .tasks li .tid { flex: 0 0 auto; font: 600 12px/1 var(--mono, ui-monospace, monospace); letter-spacing: .04em; padding: 3px 6px; margin-top: 1px; border-radius: 6px; color: var(--codex-hi); background: color-mix(in oklab, var(--info) 10%, transparent); border: 1px solid color-mix(in oklab, var(--info) 30%, transparent); cursor: help; }
  .tasks li.done .tid { color: var(--ok); background: color-mix(in oklab, var(--success) 8%, transparent); border-color: color-mix(in oklab, var(--success) 30%, transparent); }
  .tasks ul.intro li { animation: taskIn .42s cubic-bezier(.2, .9, .25, 1.15) both; animation-delay: calc(var(--i, 0) * 45ms); }
  .tasks li.just { animation: taskDone .9s ease-out; }
  .tasks li.just .bx { animation: tickPop .5s cubic-bezier(.3, 1.6, .5, 1); }
  @keyframes taskIn { from { opacity: 0; transform: translateX(-10px); } }
  @keyframes taskDone { 0% { background: color-mix(in oklab, var(--success) 28%, transparent); } 100% { background: transparent; } }
  @keyframes tickPop { 0% { transform: scale(.3) rotate(-30deg); } 70% { transform: scale(1.3) rotate(6deg); } 100% { transform: none; } }
  @media (prefers-reduced-motion: reduce) { .tasks ul.intro li, .tasks li.just, .tasks li.just .bx { animation: none; } }

  /* 規格書 */
  .specgrid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; }
  @media (max-width: 860px) { .specgrid { grid-template-columns: 1fr; } }
  .panel.spec { border-color: color-mix(in oklab, var(--accent) 45%, transparent); box-shadow: 0 0 0 1px color-mix(in oklab, var(--accent) 15%, transparent), 0 20px 60px -30px color-mix(in oklab, var(--accent) 70%, transparent); }
  .spec .say { color: var(--muted); margin: 0 0 10px; }
  .qcard { padding: 10px 12px; border-radius: 12px; background: color-mix(in oklab, var(--bg) 45%, transparent); border: 1px solid var(--line); margin-bottom: 10px; }
  .qcard .cat { font-size: 12px; color: var(--plan); font-weight: 600; letter-spacing: .04em; }
  .qcard .q { margin: 2px 0 8px; font-weight: 600; }
  .qcard .opts { display: flex; flex-wrap: wrap; gap: 6px; }
  .qcard .opt { font: inherit; font-size: 14px; color: var(--ink); padding: 5px 12px; border-radius: 999px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--surface) 70%, transparent); cursor: pointer; transition: background .2s, border-color .2s, transform .15s; }
  .qcard .opt:hover { border-color: var(--plan); }
  .qcard .opt.on { background: color-mix(in oklab, var(--accent) 28%, transparent); border-color: var(--plan); box-shadow: 0 0 12px -2px color-mix(in oklab, var(--accent) 70%, transparent); }
  .qcard .opt.on::before { content: "✓ "; }
  .qcard .opt .def { font-size: 11px; color: var(--muted); margin-left: 4px; }
  .pvbox { margin: 12px 0 4px; padding: 10px 12px; border-radius: 12px; border: 1px solid color-mix(in oklab, var(--info) 30%, transparent); background: color-mix(in oklab, var(--bg) 45%, transparent); }
  .pvh { font-weight: 600; margin-bottom: 6px; }
  .pvrow { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 6px 0; }
  .pvk { font-size: 13px; color: var(--muted); min-width: 5.5em; }
  .pvhint { font-size: 13px; color: var(--muted); }
  .pvlink { color: var(--accent); word-break: break-all; }
  .pverr { color: var(--bad); font-size: 13px; }
  .qcard .why { margin: -4px 0 8px; font-size: 13px; color: var(--muted); line-height: 1.5; }
  .qcard .why b { color: var(--plan); font-weight: 600; margin-right: 6px; }
  .stagetag { display: inline-block; margin-left: 8px; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; color: var(--on-accent); background: linear-gradient(90deg, color-mix(in oklab, var(--accent) 85%, transparent), color-mix(in oklab, var(--codex) 75%, transparent)); vertical-align: middle; }
  .archnote { margin: 0 0 10px; font-size: 13px; color: var(--muted); }
  .qcard input.other { width: 100%; margin-top: 8px; font: inherit; font-size: 14px; color: var(--ink); padding: 6px 10px; border-radius: 9px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--bg) 55%, transparent); }
  .spec textarea.draft { width: 100%; min-height: 360px; resize: vertical; font-family: inherit; font-size: 14px; line-height: 1.6; color: var(--ink); padding: 10px 12px; border-radius: 12px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--bg) 60%, transparent); }
  .spec .mdbox { min-height: 360px; max-height: 520px; overflow: auto; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--bg) 45%, transparent); font-size: 14px; }
  .spec .btns, .msbtns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .spec .busy, .ms .busy { display: flex; align-items: center; gap: 10px; color: var(--muted); padding: 12px 0; }
  .mssteps { list-style: none; margin: 12px 0 4px; padding: 0; display: grid; gap: 8px; }
  .mssteps li { display: flex; align-items: center; gap: 10px; color: var(--muted); }
  .mssteps li.done, .mssteps li.now { color: var(--ink); }
  .mssteps li.now { font-weight: 600; }
  .mssteps .mk { width: 18px; text-align: center; }
  .ms .msg.msok { color: var(--ok); }
  .ms .msg.msbad { color: var(--bad); }
  .spin { width: 18px; height: 18px; border-radius: 50%; border: 2px solid color-mix(in oklab, var(--accent) 25%, transparent); border-top-color: var(--plan); animation: spin .9s linear infinite; }
  .tabs { display: flex; gap: 6px; margin-bottom: 8px; }
  .tabs button { font: inherit; font-size: 13px; padding: 3px 10px; border-radius: 8px; border: 1px solid var(--line2); background: none; color: var(--muted); cursor: pointer; }
  .tabs button.on { color: var(--ink); border-color: var(--plan); }

  /* 階段成果 */
  .panel.ms { border-color: color-mix(in oklab, var(--success) 50%, transparent); box-shadow: 0 0 0 1px color-mix(in oklab, var(--success) 15%, transparent), 0 20px 60px -30px color-mix(in oklab, var(--success) 70%, transparent); }
  .panel.ms.closed { border-color: var(--line2); box-shadow: none; }
  .ms .mdbox { font-size: 15px; line-height: 1.7; }
  .ms textarea { width: 100%; min-height: 70px; margin-top: 10px; font: inherit; color: var(--ink); padding: 9px 11px; border-radius: 12px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--bg) 55%, transparent); }
  .btn.big { font-size: 16px; padding: 10px 20px; }
`;

export const PM_HTML = String.raw`
  <section class="panel spec" id="specpanel" hidden></section>
  <section class="panel ms" id="mspanel" hidden></section>
  <div class="pmwrap" id="pmwrap" hidden>
    <section class="panel" id="pmpanel">
      <div class="pmhead"><span class="pmav" id="pm-av">${MINI_CLAUDE}${MINI_CODEX}${MINI_GEMINI}</span><div><h2>PM 對話框</h2><div class="who" id="pm-who">PM 幫你盯進度、轉達要改的地方</div></div><button type="button" class="learnsw" id="pm-learn" aria-pressed="false" title="開了以後，每一棒做完 PM 會用白話說明改了什麼、為什麼這樣做（會多用一些額度）" hidden><span class="knob"></span>📚 學習模式</button></div>
      <div class="logwrap"><ul class="pmlog" id="pm-log"></ul><button type="button" class="jumpnew" id="pm-jump" hidden>↓ 新訊息</button></div>
      <div class="pmtyping" id="pm-typing"></div>
      <div class="pmbox" id="pm-box"><textarea id="pm-text" maxlength="4000" placeholder="問現在在做什麼，或說要改什麼（例如：按鈕改藍色、先別做登入）" data-en-placeholder="Ask what is happening now, or say what to change (e.g. make the button blue, skip sign-in for now)"></textarea><button class="btn primary" id="pm-send">送出</button></div>
      <div class="pmquick" id="pm-quick"><button data-q="現在在做什麼？做到哪了？">現在在做什麼？</button><button data-q="目前完成了哪些功能？還剩什麼？">完成了哪些？</button><button data-q="有沒有遇到問題或需要我決定的事？">需要我決定嗎？</button></div>
    </section>
    <section class="panel tasks" id="taskpanel"><h2>任務清單 <small class="msg" id="task-count"></small></h2><div class="prog"><i id="task-bar"></i></div><div class="mtools" id="task-tools" hidden></div><ul id="task-list"></ul></section>
  </div>
`;

export const PM_JS = String.raw`
// ─────────── PM：對話框、規格書、任務清單、階段成果 ───────────
// Markdown 排版（標題、清單、表格、程式碼、流程圖…）用 mdview.mjs 的 renderMarkdown，文字都會先跳脫
function md(src) { return renderMarkdown(src); }
const pmUi = { seen: new Set(), specKey: "", specDirty: false, specView: "edit", answers: {}, msKey: "", taskDone: {}, closedSeen: "", taskKey: "" };
function pmAgent(s) { return (s.pm && s.pm.name) || s.lead || "Claude"; }

function renderPm(s) {
  const live = mode === "live" && isLive(s);
  const pm = s.pm || { chat: [] };
  const wrap = $("pmwrap");
  // 重播時，如果這次任務後面會有 PM 對話或任務清單，一開始就把位置留好，中途出現時才不會把下面的內容推走
  const later = mode === "replay" && typeof SNAP !== "undefined" && SNAP && ((SNAP.pm && SNAP.pm.chat && SNAP.pm.chat.length) || (SNAP.tasks && SNAP.tasks.length));
  const any = (pm.chat && pm.chat.length) || (s.tasks && s.tasks.length) || live || later;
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
    li.className = m.from + (m.kind === "milestone" ? " ms" : m.kind === "learn" ? " learn" : "");
    let h = m.from === "pm" ? '<span class="by">PM（' + esc(m.by || who) + "）</span>" : m.from === "user" ? "" : "";
    h += m.from === "pm" ? '<div class="md md-doc" translate="no">' + md(m.text) + "</div>" : m.from === "user" ? '<span translate="no">' + esc(m.text) + "</span>" : esc(m.text);
    for (const r of m.relays || []) h += '<div class="relay"><b>→ 轉給' + esc(r.to === "next" ? "下一棒" : r.to) + "：</b><span translate=\"no\">" + esc(r.text) + "</span></div>";
    if (m.urgent) h += '<span class="urgent">⚡ 正在做的那一棒先中斷，照新指示重來</span>';
    li.innerHTML = h;
    log.appendChild(li);
  }
  if (!log.children.length) log.innerHTML = '<li class="system empty">還沒有對話。' + (live ? "有任何想知道或想改的，直接打字問 PM。" : "") + "</li>";
  else { const first = log.querySelector("li.system:first-child"); if (first && first.classList.contains("empty")) first.remove(); }
  // 只有原本就在最底下時才跟著捲；你往上看舊訊息時不動，改成顯示「↓ 新訊息」
  if (added && (atBottom || seen.first)) log.scrollTop = log.scrollHeight;
  else if (added) $("pm-jump").hidden = false;
  if (!pmUi.jumpWired) {
    pmUi.jumpWired = true;
    $("pm-jump").addEventListener("click", () => { if (window.soScrollEnd) soScrollEnd(log); else log.scrollTop = log.scrollHeight; $("pm-jump").hidden = true; });
    log.addEventListener("scroll", () => { if (log.scrollHeight - log.scrollTop - log.clientHeight < 40) $("pm-jump").hidden = true; }, { passive: true });
  }
  const lrn = s.learn || {};
  $("pm-typing").innerHTML = pm.busy ? "PM 正在想 <i></i><i></i><i></i>" : lrn.busy && lrn.on ? "PM 正在寫這一棒的白話解說 <i></i><i></i><i></i>" : "";
  const lsw = $("pm-learn");
  lsw.hidden = !live && !lrn.on;
  lsw.disabled = !live;
  lsw.setAttribute("aria-pressed", lrn.on ? "true" : "false");
  $("pm-box").hidden = !live; $("pm-quick").hidden = !live;
  // 任務清單
  const tasks = s.tasks || [];
  const done = tasks.filter((t) => t.done).length;
  $("task-count").textContent = tasks.length ? done + " / " + tasks.length : "";
  $("task-bar").style.width = tasks.length ? Math.round((done / tasks.length) * 100) + "%" : "0%";
  let firstOpen = true;
  const mods = s.modules || [];
  const grouped = mods.length >= 2; // 兩個以上模組才分組（只有 A 的舊專案照原本的樣子）
  const tkey = JSON.stringify([tasks, mods, mode]);
  if (pmUi.taskKey !== tkey) {
  const intro = !pmUi.taskKey || pmUi.taskKey.startsWith("[[]");
  pmUi.taskKey = tkey;
  $("task-list").classList.toggle("intro", intro && tasks.length > 0);
  const letterOf = (id) => (/^([A-Z])\d{2,3}$/.exec(id || "") || [])[1] || "";
  // 任務上標的「（skill：名字）」畫成小膠囊
  const skillTag = (text) => esc(text).replace(/[（(]\s*skills?\s*[:：]\s*([^）)]{1,120})[）)]/gi, (m, n) => '<span class="task-skill">🧩 ' + n + "</span>");
  const item = (t) => {
    const nx = !t.done && firstOpen; if (nx) firstOpen = false;
    const was = pmUi.taskDone[t.id || t.text];
    const just = t.done && was === false; // 剛剛才打勾：播一次打勾動畫
    pmUi.taskDone[t.id || t.text] = Boolean(t.done);
    const L = letterOf(t.id);
    const id = t.id ? '<span class="tid' + (grouped ? " mc" : "") + '" title="需求案號：跟 PM 說「' + esc(t.id) + ' 改成…」就能改這一項">' + esc(t.id) + "</span>" : "";
    return '<li class="' + (t.done ? "done" : nx ? "next" : "") + (just ? " just" : "") + (lbFilter && lbFilter.k === "mod" && lbFilter.v !== L ? " lb-off" : "") + '" data-mod="' + L + '" style="--i:' + Math.min(tasks.indexOf(t), 12) + (grouped ? ";--mc:" + modColor(L) : "") + '"><span class="bx">' + (t.done ? "✓" : "") + "</span>" + id + '<span translate="no">' + skillTag(t.text) + "</span></li>";
  };
  let html;
  if (!tasks.length) html = '<li class="empty">規劃那一棒會列出任務，依功能分成模組（A 畫面、B 後端…），每一項都有案號（A01、B01…）；有規格書的話會照它列。</li>';
  else if (!grouped) html = tasks.map(item).join("");
  else {
    html = "";
    const live = mode === "live";
    for (const m of mods) {
      const mine = tasks.filter((t) => letterOf(t.id) === m.letter);
      if (!mine.length) continue;
      const off = Boolean(lbFilter && lbFilter.k === "mod" && lbFilter.v !== m.letter);
      html += '<li class="mhead' + (off ? " lb-off" : "") + '" data-mod="' + esc(m.letter) + '" style="--mc:' + modColor(m.letter) + '"><span class="ml">' + esc(m.letter) + '</span><span class="mn" translate="no" title="' + esc(m.name) + '">' + esc(m.name) + '</span><span class="mp">' + mine.filter((t) => t.done).length + " / " + mine.length + "</span>" + (live ? '<button type="button" data-modedit="' + esc(m.letter) + '" title="改這個模組的名稱"><i class="ico ico-pencil"></i></button>' : "") + "</li>" + mine.map(item).join("");
    }
    const rest = tasks.filter((t) => !mods.some((m) => m.letter === letterOf(t.id)));
    if (rest.length) html += '<li class="mhead" data-mod="" style="--mc:var(--muted)"><span class="mn">其他</span></li>' + rest.map(item).join("");
  }
  $("task-list").innerHTML = html;
  // 模組篩選和「＋ 模組」
  const tools = $("task-tools");
  tools.hidden = !grouped && !(mode === "live" && tasks.length);
  tools.innerHTML = (grouped ? '<button type="button" class="lb' + (lbFilter && lbFilter.k === "mod" ? "" : " on") + '" data-lbf="">全部</button>' + mods.filter((m) => tasks.some((t) => letterOf(t.id) === m.letter)).map((m) => '<button type="button" class="lb lb-mod' + (lbFilter && lbFilter.k === "mod" && lbFilter.v === m.letter ? " on" : "") + '" style="--mc:' + modColor(m.letter) + '" data-lbf="mod:' + esc(m.letter) + '" title="只看模組 ' + esc(m.letter) + '"><b>' + esc(m.letter) + '</b><span translate="no">' + esc(m.name) + "</span></button>").join("") : "") +
    (mode === "live" && tasks.length ? '<button type="button" class="lb" data-modedit="" title="加一個新模組，之後的新需求可以放進去"><i class="ico ico-plus"></i>模組</button>' : "");
  if (!intro && tasks.length && tasks.every((t) => t.done)) toast("任務清單全部打勾了！", "ok");
  }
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
$("pm-learn").addEventListener("click", async () => {
  if (mode !== "live") return;
  const btn = $("pm-learn");
  const on = btn.getAttribute("aria-pressed") !== "true";
  btn.disabled = true;
  try {
    const r = await post("/api/learn", { on });
    if (r.ok) { btn.setAttribute("aria-pressed", r.on ? "true" : "false"); toast(r.on ? "學習模式開了：每一棒做完 PM 會白話解說" : "學習模式關了", "ok"); }
    else toast("沒切換：" + (r.error || ""), "bad");
  } catch { toast("沒切換：和程式的連線中斷了", "bad"); }
  btn.disabled = false;
  lastRaw = "";
});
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
  const isArch = sp.stage === "arch";
  let left = "<h2>📝 規格書 <small class=\"msg\">第 " + (sp.round + 1) + " / " + sp.maxRounds + " 次</small>" + (isArch ? '<span class="stagetag">🏗 架構討論</span>' : "") + "</h2>";
  if (isArch) left += '<p class="archnote">這一次只談技術架構：前後端要不要分開、前端和後端用什麼、資料庫、怎麼部署。每題都有建議的選項和理由，不確定就用建議的。</p>';
  if (sp.busy) left += '<div class="busy"><span class="spin"></span>' + (isArch ? "PM 正在看你的需求，準備架構的問題…" : "PM 正在整理問題和規格書…") + '</div>';
  else {
    if (sp.say) left += '<p class="say">' + esc(sp.say) + "</p>";
    if (sp.error) left += '<p class="say" style="color:var(--bad)">' + esc(sp.error) + "</p>";
    left += sp.questions.map((q) => '<div class="qcard" data-q="' + esc(q.id) + '"><div class="cat">' + esc(q.cat || "問題") + (q.multi ? " · 可複選" : "") + '</div><div class="q">' + esc(q.q) + '</div>' + (q.why ? '<div class="why"><b>為什麼建議這個</b>' + esc(q.why) + '</div>' : "") + '<div class="opts">' +
      q.options.map((o, i) => '<button class="opt' + (q.def === i ? " on" : "") + '" data-i="' + i + '">' + esc(o) + (q.def === i ? '<span class="def">建議</span>' : "") + "</button>").join("") +
      '</div><input class="other" placeholder="其他（自己寫）" maxlength="500"></div>').join("");
    if (!sp.questions.length && !sp.error) left += '<p class="say">問題都問完了。右邊是完整的規格書，可以直接改；滿意就按「照規格書開發」。</p>';
  }
  const btns = sp.busy ? "" : '<div class="btns">' +
    (sp.questions.length ? '<button class="btn" id="sp-answer">送出回答，再問細一點</button>' : "") +
    (sp.error ? '<button class="btn" id="sp-retry">↻ 再問一次</button>' : "") +
    (sp.round < (sp.archRound ?? 0) ? "" : '<button class="btn ok big" id="sp-start">▶ 照規格書開發</button>') + '<button class="btn" id="sp-skip">跳過規格書，直接開工</button></div><div class="msg" id="sp-msg">沒點的題目會用「建議」的選項。</div>';
  const right = '<div class="tabs"><button data-v="edit" class="' + (pmUi.specView === "edit" ? "on" : "") + '">編輯</button><button data-v="view" class="' + (pmUi.specView === "view" ? "on" : "") + '">預覽</button></div>' +
    '<textarea class="draft" spellcheck="false"' + (pmUi.specView === "edit" ? "" : " hidden") + ' placeholder="PM 會邊問邊寫，你也可以直接改"></textarea><div class="mdbox md-doc"' + (pmUi.specView === "view" ? "" : " hidden") + "></div>";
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
  const cl = s.closing || null;
  // 結案進行中：伺服器說在做，或這頁剛按了結案、伺服器還沒回報
  const closingNow = (cl && cl.step !== "done") || (pmUi.closeSent && !closed);
  const key = (m.busy ? "b" : "t") + "|" + closed + "|" + (m.at || "") + "|" + (cl ? cl.step + (cl.pdfOk ? "1" : "0") : pmUi.closeSent ? "sent" : "");
  if (pmUi.msKey === key) { renderPreview(s); return; }
  pmUi.msKey = key;
  p.classList.toggle("closed", closed);
  const title = closed ? "📦 已結案" : m.final ? "🎉 做到一個段落了！PM 的成果說明" : "△ 做到一個段落（還有沒通過的地方）";
  if (closingNow) {
    p.innerHTML = '<h2>📦 正在結案</h2>' + closeSteps(cl) + '<div class="msg">正在寫交接文件、產生 PDF 報告，好了會自動下載。這一頁先不要關。</div><div class="msg msbad" id="ms-stall" hidden></div>';
    pmUi.stepSeen = { step: cl ? cl.step : "send", t: Date.now() };
    return;
  }
  if (m.busy) { p.innerHTML = "<h2>" + title + '</h2><div class="busy"><span class="spin"></span>PM 正在用白話整理：做了什麼、有哪些功能、怎麼試用…</div>'; return; }
  pmUi.pvKey = "";
  p.innerHTML = "<h2>" + title + '</h2><div class="mdbox md-doc" translate="no">' + md(m.text) + '</div><div id="ms-preview"></div>' + (closed
    ? closeResult(cl) + '<div class="msg">交接文件存在 .collab/HANDOFF.md，正式結案報告（PDF）在 .collab/reports。之後想加功能可以重新打開（--resume 加上新需求）。</div><div class="msbtns"><button class="btn ok big" id="ms-new">＋ 開新專案</button><button class="btn" id="ms-pdf">⬇ 下載報告（PDF）</button>' + (cl && cl.pdfOk && mode === "live" ? '<a class="btn" id="ms-open" href="/api/report.pdf?inline=1&t=' + encodeURIComponent(token) + '" target="_blank" rel="noopener">在瀏覽器打開 PDF</a>' : "") + "</div>"
    : '<textarea id="ms-text" maxlength="4000" placeholder="還想加什麼或改什麼？寫在這裡按「繼續做」"></textarea><div class="msbtns"><button class="btn ok big" id="ms-close">✔ 結案</button><button class="btn" id="ms-more">繼續做</button></div><div class="msg" id="ms-msg">結案會寫一份交接文件（做了什麼、怎麼用、已知限制、下一步），存好報告，然後結束。</div>');
  if (closed) {
    $("ms-new").addEventListener("click", () => newProject(s));
    $("ms-pdf").addEventListener("click", () => downloadPdf());
    // 這頁按的結案：PDF 好了就自動下載
    if (cl && cl.step === "done" && cl.pdfOk && pmUi.closeSent && !pmUi.pdfAuto) { pmUi.pdfAuto = true; downloadPdf(); }
    if (cl && cl.step === "done" && !cl.pdfOk && pmUi.closeSent && !pmUi.pdfAuto) { pmUi.pdfAuto = true; toast("結案了，但 PDF 沒有做成：" + (cl.error || ""), "bad"); }
  }
  if (!closed) {
    const act = async (body) => {
      // 按下去一定要有回應：不能結案的時候也要說為什麼
      if (mode !== "live") { toast("報告／展示版不能結案或繼續做", "warn"); return; }
      const enable = (on) => p.querySelectorAll(".msbtns button").forEach((b) => (b.disabled = !on));
      enable(false);
      if (body.action === "close") $("ms-msg").innerHTML = '<span class="spin"></span> 送出結案…';
      try {
        const r = await post("/api/milestone", body);
        if (!r.ok) {
          const why = "沒成功：" + (r.error || "程式沒說原因");
          $("ms-msg").textContent = why; toast(why, "bad"); enable(true);
        } else if (body.action === "close") {
          pmUi.closeSent = true; pmUi.msKey = "";
          toast("結案中，好了會自動下載 PDF", "ok");
          renderMilestone(lastState || s);
        } else { $("ms-msg").textContent = "收到，接著做"; toast("收到新需求，接著做", "ok"); }
      } catch {
        const why = "沒送出：和程式的連線中斷了（看一下終端機是不是已經結束）";
        $("ms-msg").textContent = why; toast(why, "bad"); enable(true);
      }
      lastRaw = "";
    };
    $("ms-close").addEventListener("click", () => act({ action: "close" }));
    p.addEventListener("click", async (e) => {
      const b = e.target.closest("#ms-preview button[data-pv]");
      if (!b || mode !== "live") return;
      const tool = b.dataset.tool || "";
      if (b.dataset.pv === "publish" && !confirm("要把網站上傳，產生一個公開的預覽網址嗎？\n\n只會上傳網站資料夾裡的檔案，用你在終端機登入好的帳號；這個程式不會碰你的金鑰。\n\n發佈工具：" + tool)) return;
      b.disabled = true;
      try {
        const r = await post("/api/milestone", b.dataset.pv === "publish" ? { action: "publish", tool } : { action: "preview-rescan" });
        if (!r.ok) toast("沒成功：" + (r.error || ""), "bad");
        else if (b.dataset.pv === "publish") toast("開始發佈，好了會出現網址", "ok");
      } catch { toast("和程式的連線中斷了", "bad"); }
      lastRaw = "";
    });
    $("ms-more").addEventListener("click", () => {
      const text = $("ms-text").value.trim();
      if (!text) { $("ms-msg").textContent = "先寫一下接下來要做什麼"; restart($("ms-text"), "shake"); return; }
      act({ action: "continue", text });
    });
  }
  renderPreview(s);
  restart(p, "attn");
}
// 結案的進度：送出 → 寫交接文件 → 產生 PDF → 完成
const CLOSE_ORDER = ["send", "handoff", "cleanup", "html", "pdf", "done"];
function closeSteps(cl) {
  const at = !cl ? 0 : Math.max(0, CLOSE_ORDER.indexOf(cl.step));
  const names = ["送出結案", "寫交接文件", "收掉分身", "存 HTML 報告", "產生 PDF 報告", "完成"];
  return '<ol class="mssteps">' + names.map((n, i) => '<li class="' + (i < at ? "done" : i === at ? "now" : "") + '">' + (i < at ? '<span class="mk">✔</span>' : i === at ? '<span class="spin"></span>' : '<span class="mk">·</span>') + "<span>" + n + "</span></li>").join("") + "</ol>";
}
// 結案的結果：PDF 存在哪，或沒做成的原因
function closeResult(cl) {
  if (!cl || cl.step !== "done") return "";
  if (cl.pdfOk) return '<div class="msg msok">✔ PDF 報告做好了：<code translate="no">' + esc(cl.pdf || "") + "</code>" + (pmUi.closeSent ? "（已經幫你下載）" : "") + "</div>";
  return '<div class="msg msbad">PDF 沒有做成：' + esc(cl.error || "") + "</div>";
}
// 同一步停太久（或一直沒有新消息）：講清楚卡在哪一步、可以怎麼辦，不要無聲卡住
const CLOSE_STALL_MS = 45000;
function checkCloseStall() {
  const box = $("ms-stall");
  if (!box || !pmUi.stepSeen) return;
  const waited = Date.now() - pmUi.stepSeen.t;
  if (waited < CLOSE_STALL_MS) { box.hidden = true; return; }
  const name = { send: "送出結案", handoff: "寫交接文件", cleanup: "收掉分身", html: "存 HTML 報告", pdf: "產生 PDF 報告" }[pmUi.stepSeen.step] || pmUi.stepSeen.step;
  box.hidden = false;
  box.textContent = "「" + name + "」這一步已經超過 " + Math.round(waited / 1000) + " 秒。請看終端機最後幾行（每一步都會印出來）。真的卡住的話，在終端機按 Ctrl+C 結束；交接文件在 .collab/HANDOFF.md。";
}
setInterval(checkCloseStall, 2000);
// 按了結案以後連線斷了：說清楚，不要讓畫面停在那裡
function msLost() {
  if (!pmUi.closeSent || pmUi.lostShown) return;
  const s = lastState;
  if (s && s.status === "closed" && s.closing && s.closing.step === "done") return;
  pmUi.lostShown = true;
  const p = $("mspanel");
  if (!p) return;
  p.innerHTML = '<h2>📦 結案</h2><div class="msg msbad">和程式的連線斷了，沒辦法確認結案有沒有做完。請看終端機最後幾行；做好的報告會在工作資料夾的 .collab/reports/。</div>';
}
// 部署預覽：本機預覽連結、發佈到網路的按鈕（要使用者自己按）
function renderPreview(s) {
  const box = $("ms-preview");
  if (!box) return;
  const v = s.preview;
  const closed = s.status === "closed";
  const key = JSON.stringify(v || null) + closed;
  if (pmUi.pvKey === key) return;
  pmUi.pvKey = key;
  // 結案或看報告時，本機預覽已經關了：只留發佈好的預覽網址
  const off = closed || mode !== "live";
  if (!v || (off && !v.published)) { box.innerHTML = ""; return; }
  let h = '<div class="pvbox"><div class="pvh">🔗 部署預覽</div>';
  if (off) {}
  else if (v.url) h += '<div class="pvrow"><span class="pvk">本機預覽</span><a class="btn sm" href="' + esc(v.url) + '" target="_blank" rel="noopener">打開網站</a><span class="pvhint">只有這台電腦看得到' + (v.root ? "（" + esc(v.root) + "）" : "") + "</span></div>";
  else if (v.needsBuild) h += '<div class="pvrow"><span class="pvhint">這個專案要先 build：在工作資料夾打 npm run build，好了再按「重新找網站」。</span>' + (closed ? "" : '<button class="btn sm" data-pv="rescan">↻ 重新找網站</button>') + "</div>";
  else h += '<div class="pvrow"><span class="pvhint">找不到網站的 index.html。</span>' + (closed ? "" : '<button class="btn sm" data-pv="rescan">↻ 重新找網站</button>') + "</div>";
  if (v.published) h += '<div class="pvrow"><span class="pvk">預覽網址</span><a class="pvlink" href="' + esc(v.published.url) + '" target="_blank" rel="noopener">' + esc(v.published.url) + "</a></div>";
  if (v.url && !closed) {
    if (v.publishing) h += '<div class="pvrow"><span class="spin"></span><span class="pvhint">正在發佈預覽網址…</span><b>' + esc(v.publishing) + "</b></div>";
    else if (v.tools && v.tools.length) h += '<div class="pvrow">' + v.tools.map((t) => '<button class="btn sm" data-pv="publish" data-tool="' + esc(t) + '">⬆ 發佈預覽網址 <b>' + esc(t) + "</b></button>").join("") + '<span class="pvhint">按了才會上傳，用你自己登入的帳號</span></div>';
    else h += '<div class="pvrow"><span class="pvhint">想發一個網路上的預覽網址：先裝 Vercel CLI（npm i -g vercel），在終端機打 vercel login 登入，再按「重新找網站」。</span><button class="btn sm" data-pv="rescan">↻ 重新找網站</button></div>';
  }
  if (v.error) h += '<div class="pvrow pverr">' + esc(v.error) + "</div>";
  box.innerHTML = h + "</div>";
}
`;
