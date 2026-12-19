// ── 儀表板的即時儀表（HUD）──────────────────────────────────────
// 整體進度環、需求案號小環、每位 AI 的用量和活動、計數器、即時活動曲線、階段時間軸。
// 規則：
//   - 動畫只用 transform / opacity，數字和圓環用 requestAnimationFrame 慢慢跑到目標值
//   - 「動態：關」或系統設定「減少動態效果」時，直接顯示最後的值，不跑動畫
//   - 所有文字都是中文原文，英文模式由頁面的翻譯表換掉（不寫死英文）
//   - 這段程式放進儀表板的 <script>，可以用儀表板的 $、esc、motionOn、ROLE
//   - 注意：頁面程式裡不能有反引號和「錢字號加大括號」，因為整頁是 String.raw 樣板

export const GAUGE_CSS = String.raw`
  .hud { position: relative; display: grid; grid-template-columns: minmax(200px, 1.1fr) minmax(220px, 1fr) minmax(240px, 1.3fr); grid-template-areas: "main nums ai" "phase phase spark"; gap: 12px; margin: 4px 0 18px; isolation: isolate; }
  .hud-cell { position: relative; overflow: hidden; border-radius: 14px; padding: 12px 14px; background: var(--glass, var(--card)); border: 1px solid var(--hud-dim, var(--line)); min-width: 0; }
  .hud-cell > h3 { margin: 0 0 8px; font-size: 11px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); display: flex; align-items: center; gap: 8px; }
  /* 即時數字只是顯示用：不接收點擊，數字跳動時也不會跟旁邊的字互相「擋到」 */
  #hud-rate > * { pointer-events: none; }
  .hud-cell > h3 .hz { margin-left: auto; letter-spacing: .04em; text-transform: none; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  /* 固定高度：數字和清單更新時，儀表的大小不變，下面的內容不會被推來推去 */
  .hud-cell > h3 { min-height: 1.5em; white-space: nowrap; }
  .hud { overflow-anchor: none; }
  .hud-main { grid-area: main; display: flex; gap: 14px; align-items: center; }
  .hud-nums { grid-area: nums; }
  .hud-ai { grid-area: ai; }
  .hud-phase { grid-area: phase; }
  .hud-spark { grid-area: spark; }
  /* 掃描線：一條很淡的光帶從上往下掃 */
  .hud-cell::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 40%; pointer-events: none; opacity: 0;
    background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--hud, #6ee7ff) 14%, transparent) 70%, transparent); transform: translateY(-110%); }
  body:not(.still) .hud.live .hud-cell::after { animation: hud-scan 4.8s linear infinite; opacity: 1; }
  body:not(.still) .hud.live .hud-cell:nth-child(2)::after { animation-delay: -1.2s; }
  body:not(.still) .hud.live .hud-cell:nth-child(3)::after { animation-delay: -2.4s; }
  body:not(.still) .hud.live .hud-cell:nth-child(4)::after { animation-delay: -3.6s; }
  @keyframes hud-scan { 0% { transform: translateY(-110%); } 100% { transform: translateY(260%); } }

  /* 整體進度環 */
  .ring { position: relative; width: 116px; height: 116px; flex: none; }
  .ring svg { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
  .ring circle { fill: none; stroke-linecap: round; }
  .ring .rt { stroke: color-mix(in srgb, var(--muted) 22%, transparent); stroke-width: 9; }
  .ring .rv { stroke: url(#hud-grad); stroke-width: 9; filter: drop-shadow(0 0 6px color-mix(in srgb, var(--hud, #6ee7ff) 55%, transparent)); }
  .ring .rt2 { stroke: color-mix(in srgb, var(--muted) 16%, transparent); stroke-width: 4; }
  .ring .rr { stroke: var(--review); stroke-width: 4; opacity: .9; }
  .ring .tick { stroke: color-mix(in srgb, var(--hud, #6ee7ff) 40%, transparent); stroke-width: 2; stroke-dasharray: 1 7.4; }
  .ring-c { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; }
  .ring-c b { font: 700 26px/1 var(--mono, ui-monospace, monospace); font-variant-numeric: tabular-nums; }
  .ring-c small { display: block; margin-top: 4px; font-size: 11px; color: var(--muted); }
  .ring .orbit { position: absolute; inset: -4px; border-radius: 50%; border: 1px dashed color-mix(in srgb, var(--hud, #6ee7ff) 30%, transparent); }
  body:not(.still) .hud.live .ring .orbit { animation: hud-spin 18s linear infinite; }
  @keyframes hud-spin { to { transform: rotate(360deg); } }
  .hud-main .side { min-width: 0; flex: 1; }
  .hud-main .side .lbl { font-size: 12px; color: var(--muted); }
  .reqs { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 6px; margin-top: 6px; height: 64px; overflow: auto; overscroll-behavior: contain; }
  .req { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px 2px 3px; border-radius: 99px; font: 600 11px/1.6 var(--mono, ui-monospace, monospace); border: 1px solid var(--line); background: color-mix(in srgb, var(--card) 60%, transparent); }
  .req svg { width: 16px; height: 16px; transform: rotate(-90deg); }
  .req circle { fill: none; stroke-width: 3; }
  .req .q0 { stroke: color-mix(in srgb, var(--muted) 30%, transparent); }
  .req .q1 { stroke: var(--ok); stroke-dasharray: 37.7; stroke-dashoffset: 37.7; transition: stroke-dashoffset .9s cubic-bezier(.2, .8, .2, 1); }
  .req.done .q1 { stroke-dashoffset: 0; }
  .req.done { border-color: color-mix(in srgb, var(--ok) 45%, transparent); }
  .req.fresh { animation: hud-pop .7s cubic-bezier(.2, 1.6, .4, 1); }
  @keyframes hud-pop { 0% { transform: scale(.6); opacity: 0; } 100% { transform: none; opacity: 1; } }
  .reqs .none { font-size: 12px; color: var(--muted); }

  /* 計數器 */
  .nums { display: grid; grid-template-columns: repeat(auto-fit, minmax(86px, 1fr)); gap: 8px; }
  .num { padding: 6px 8px; border-radius: 10px; background: color-mix(in srgb, var(--card) 55%, transparent); border: 1px solid color-mix(in srgb, var(--line) 80%, transparent); min-width: 0; }
  .num b { display: block; font: 700 20px/1.15 var(--mono, ui-monospace, monospace); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .num small { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }
  .num.bump b { animation: hud-bump .5s ease-out; }
  @keyframes hud-bump { 0% { transform: translateY(-3px); opacity: .55; } 100% { transform: none; opacity: 1; } }

  /* 每位 AI 的儀表 */
  .ais { display: grid; gap: 8px; }
  .ai-row { display: grid; grid-template-columns: 70px 1fr auto; gap: 4px 10px; align-items: center; font-size: 12px; }
  .ai-row .who { font-weight: 700; display: flex; align-items: center; gap: 6px; }
  .ai-row .who i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 0 var(--c); }
  .ai-row.on .who i { animation: hud-ping 1.4s ease-out infinite; }
  body.still .ai-row.on .who i { animation: none; }
  @keyframes hud-ping { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--c) 70%, transparent); } 100% { box-shadow: 0 0 0 8px transparent; } }
  .ai-row .st { font-size: 11px; color: var(--muted); white-space: nowrap; }
  .ai-row .st.out { color: var(--bad); font-weight: 600; }
  .bars { display: grid; gap: 4px; min-width: 0; }
  .bar2 { position: relative; height: 6px; border-radius: 99px; background: color-mix(in srgb, var(--muted) 18%, transparent); overflow: hidden; }
  .bar2 > i { position: absolute; inset: 0; transform-origin: 0 50%; transform: scaleX(0); background: linear-gradient(90deg, color-mix(in srgb, var(--c) 55%, transparent), var(--c)); border-radius: inherit; }
  .bar2.act > i { background: linear-gradient(90deg, transparent, var(--c)); }
  .bar2 > em { position: absolute; top: 0; bottom: 0; width: 30%; left: 0; background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .45), transparent); opacity: 0; }
  body:not(.still) .ai-row.on .bar2.act > em { opacity: 1; animation: hud-shine 1.6s linear infinite; }
  @keyframes hud-shine { 0% { transform: translateX(-100%); } 100% { transform: translateX(340%); } }
  .bars .cap { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); }
  .subs { grid-column: 2 / 4; display: flex; gap: 4px; flex-wrap: nowrap; overflow: hidden; height: 10px; }
  .subs span { width: 10px; height: 10px; border-radius: 3px; background: color-mix(in srgb, var(--c) 35%, transparent); border: 1px solid var(--c); }
  .subs span.run { background: var(--c); }
  body:not(.still) .subs span.run { animation: hud-blink 1s steps(2, end) infinite; }
  @keyframes hud-blink { 50% { opacity: .35; } }

  /* 階段時間軸 */
  .phases { position: relative; display: grid; grid-template-columns: repeat(5, 1fr); padding: 18px 4px 2px; }
  .phases .rail { position: absolute; left: 10%; right: 10%; top: 24px; height: 2px; background: color-mix(in srgb, var(--muted) 25%, transparent); }
  .phases .fill { position: absolute; left: 10%; top: 24px; height: 2px; width: 80%; transform-origin: 0 50%; transform: scaleX(0); background: linear-gradient(90deg, var(--plan), var(--code), var(--review), var(--ok)); transition: transform .9s cubic-bezier(.2, .8, .2, 1); }
  .phases .cursor { position: absolute; left: 10%; top: 17px; width: 16px; height: 16px; margin-left: -8px; border-radius: 50%; background: var(--hud, #6ee7ff); box-shadow: 0 0 14px var(--hud, #6ee7ff); transition: transform .9s cubic-bezier(.2, .8, .2, 1); }
  body:not(.still) .hud.live .phases .cursor::after { content: ""; position: absolute; inset: -6px; border-radius: 50%; border: 1px solid var(--hud, #6ee7ff); animation: hud-ring 1.6s ease-out infinite; }
  @keyframes hud-ring { 0% { transform: scale(.5); opacity: 1; } 100% { transform: scale(1.6); opacity: 0; } }
  .phases .ph { position: relative; text-align: center; font-size: 12px; color: var(--muted); padding-top: 18px; min-width: 0; }
  .phases .ph::before { content: ""; position: absolute; left: 50%; top: 3px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; background: var(--card); border: 2px solid color-mix(in srgb, var(--muted) 50%, transparent); }
  .phases .ph.past::before { background: var(--ok); border-color: var(--ok); }
  .phases .ph.now { color: var(--ink); font-weight: 700; }
  .phases .ph small { display: block; font-size: 11px; opacity: .8; font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  /* 即時活動曲線 */
  .spark { position: relative; height: 70px; }
  .spark svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .spark .area { fill: url(#hud-spark-grad); }
  .spark .line { fill: none; stroke: var(--hud, #6ee7ff); stroke-width: 1.6; vector-effect: non-scaling-stroke; }
  .spark .grid { stroke: color-mix(in srgb, var(--muted) 15%, transparent); stroke-width: 1; vector-effect: non-scaling-stroke; }
  .spark .head { fill: var(--hud, #6ee7ff); }
  body:not(.still) .hud.live .spark .head { animation: hud-blink 1s steps(2, end) infinite; }

  @media (max-width: 900px) {
    .hud { grid-template-columns: 1fr 1fr; grid-template-areas: "main main" "nums ai" "phase phase" "spark spark"; }
  }
  @media (max-width: 620px) {
    .hud { grid-template-columns: 1fr; grid-template-areas: "main" "nums" "ai" "phase" "spark"; gap: 10px; }
    .ring { width: 96px; height: 96px; }
    .ring-c b { font-size: 21px; }
    .phases .ph { font-size: 11px; }
    .phases .ph small { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .hud *, .hud *::before, .hud *::after, .hud-cell::after { animation: none !important; transition: none !important; }
  }
`;

export const GAUGE_HTML = String.raw`
  <section class="hud" id="hud" aria-label="即時儀表">
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <defs>
        <linearGradient id="hud-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ee7ff"/><stop offset=".55" stop-color="#5b8cff"/><stop offset="1" stop-color="#a07bff"/></linearGradient>
        <linearGradient id="hud-spark-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ee7ff" stop-opacity=".45"/><stop offset="1" stop-color="#6ee7ff" stop-opacity="0"/></linearGradient>
      </defs>
    </svg>
    <div class="hud-cell hud-main">
      <div class="ring" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="hud-ring" aria-label="整體進度">
        <span class="orbit" aria-hidden="true"></span>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle class="tick" cx="60" cy="60" r="56"/>
          <circle class="rt" cx="60" cy="60" r="48"/>
          <circle class="rv" id="hud-rv" cx="60" cy="60" r="48" stroke-dasharray="301.6" stroke-dashoffset="301.6"/>
          <circle class="rt2" cx="60" cy="60" r="36"/>
          <circle class="rr" id="hud-rr" cx="60" cy="60" r="36" stroke-dasharray="226.2" stroke-dashoffset="226.2"/>
        </svg>
        <div class="ring-c"><b id="hud-pct">0%</b><small>整體進度</small></div>
      </div>
      <div class="side">
        <div class="lbl" id="hud-req-lbl">需求</div>
        <div class="reqs" id="hud-reqs"><span class="none">還沒有需求清單</span></div>
      </div>
    </div>
    <div class="hud-cell hud-nums">
      <h3>計數</h3>
      <div class="nums">
        <div class="num" id="hn-turns"><b>0</b><small>棒數</small></div>
        <div class="num" id="hn-round"><b>0</b><small>輪數</small></div>
        <div class="num" id="hn-time"><b>0:00</b><small>工作時間</small></div>
        <div class="num" id="hn-files"><b>0</b><small>改動檔案</small></div>
        <div class="num" id="hn-lines"><b>0</b><small>改動行數</small></div>
        <div class="num" id="hn-pass"><b>0</b><small>通過的檢查</small></div>
      </div>
    </div>
    <div class="hud-cell hud-ai">
      <h3>AI 用量與活動<span class="hz" id="hud-ai-note"></span></h3>
      <div class="ais" id="hud-ais"></div>
    </div>
    <div class="hud-cell hud-phase">
      <h3>階段<span class="hz" id="hud-phase-note"></span></h3>
      <div class="phases" id="hud-phases">
        <span class="rail"></span><span class="fill" id="hud-fill"></span><span class="cursor" id="hud-cursor" aria-hidden="true"></span>
        <div class="ph" data-k="ack">讀規則<small></small></div>
        <div class="ph" data-k="plan">規劃<small></small></div>
        <div class="ph" data-k="code">實作<small></small></div>
        <div class="ph" data-k="review">審查<small></small></div>
        <div class="ph" data-k="done">驗收<small></small></div>
      </div>
    </div>
    <div class="hud-cell hud-spark">
      <h3>即時活動<span class="hz" id="hud-rate"><b translate="no">0</b><span> 行／分</span></span></h3>
      <div class="spark"><svg viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true">
        <line class="grid" x1="0" y1="10" x2="120" y2="10"/><line class="grid" x1="0" y1="20" x2="120" y2="20"/><line class="grid" x1="0" y1="30" x2="120" y2="30"/>
        <path class="area" id="hud-area" d=""/><path class="line" id="hud-line" d=""/><circle class="head" id="hud-head" r="1.6" cx="120" cy="40"/>
      </svg></div>
    </div>
  </section>
`;

// 放進儀表板 <script> 裡的程式（用儀表板的 $、esc、motionOn、ROLE）
export const GAUGE_JS = String.raw`
const HUD = (function () {
  const AI = { Claude: "var(--claude)", Codex: "var(--codex)", Gemini: "var(--gemini)" };
  const PH = ["ack", "plan", "code", "review", "done"];
  const st = { shown: {}, target: {}, spark: [], lastTotal: null, perAgent: {}, lastTick: 0, raf: 0, reqs: new Set(), pct: 0, rnd: 0, baseSecs: 0, runStart: 0, live: false };
  const fmtClock = (sec) => { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
  function set(id, v) { st.target[id] = v; if (!(id in st.shown)) st.shown[id] = v; }
  function lineCount(t) { return (t.lineTotal != null ? t.lineTotal : (t.lines ? t.lines.length : 0)) + (t.workers ? t.workers.length : 0); }
  function linesChanged(t) {
    let a = 0, d = 0;
    const ds = t.diffStats || {};
    for (const k in ds) { a += ds[k].add || 0; d += ds[k].del || 0; }
    return a + d;
  }
  function render(s) {
    const turns = s.turns || [];
    const live = ["running", "paused", "needs_approval", "needs_switch", "clarifying", "milestone"].indexOf(s.status) >= 0;
    st.live = live;
    $("hud").classList.toggle("live", live);
    // 整體進度：有需求清單就看完成幾項；沒有就看輪數，驗收通過算 100%
    const tasks = s.tasks || [];
    const done = tasks.filter((t) => t.done).length;
    const finished = s.status === "approved" || s.status === "closed" || (s.milestone && s.milestone.final);
    let pct = tasks.length ? Math.round((done / tasks.length) * 100) : finished ? 100 : s.maxRounds ? Math.min(95, Math.round((Math.max(0, s.round) / s.maxRounds) * 100)) : 0;
    if (finished && tasks.length && done === tasks.length) pct = 100;
    set("pct", pct);
    set("rnd", s.maxRounds ? Math.min(1, Math.max(0, s.round) / s.maxRounds) : 0);
    $("hud-ring").setAttribute("aria-valuenow", String(pct));
    const rl = tasks.length ? "<span>需求完成</span> <b translate=\"no\">" + done + "/" + tasks.length + "</b>" : "<span>需求</span>";
    if ($("hud-req-lbl").dataset.k !== rl) { $("hud-req-lbl").dataset.k = rl; $("hud-req-lbl").innerHTML = rl; }
    const box = $("hud-reqs");
    if (!tasks.length) { if (!box.querySelector(".none")) box.innerHTML = '<span class="none">還沒有需求清單</span>'; }
    else {
      const key = tasks.map((t) => (t.id || t.text) + (t.done ? 1 : 0)).join("|");
      if (box.dataset.k !== key) {
        box.dataset.k = key;
        box.innerHTML = tasks.slice(0, 40).map((t, i) => {
          const id = t.id || "#" + (i + 1);
          const fresh = t.done && !st.reqs.has(id) && st.lastTick ? " fresh" : "";
          if (t.done) st.reqs.add(id);
          return '<span class="req' + (t.done ? " done" : "") + fresh + '" title="' + esc(t.text || "") + '"><svg viewBox="0 0 16 16" aria-hidden="true"><circle class="q0" cx="8" cy="8" r="6"/><circle class="q1" cx="8" cy="8" r="6"/></svg><span translate="no">' + esc(id) + "</span></span>";
        }).join("");
      }
    }
    // 計數
    const files = new Set();
    let lines = 0, pass = 0;
    for (const t of turns) {
      const ch = t.changes || {};
      for (const k of ["added", "modified", "deleted"]) (ch[k] || []).forEach((f) => files.add(f));
      lines += linesChanged(t);
      if (t.approved) pass++;
      if (t.site && !t.site.error && !(t.site.pageErrors || []).length && !(t.site.badRequests || []).length) pass++;
    }
    set("turns", turns.length);
    set("round", Math.max(0, s.round || 0));
    set("files", files.size);
    set("lines", lines);
    set("pass", pass);
    // 工作時間：做完的每一棒加起來，再加上正在跑的那一棒（重播時也對得上）
    let base = 0;
    for (const t of turns) if (t.status !== "running") base += t.secs || 0;
    const runT = turns.find((t) => t.status === "running");
    st.baseSecs = base;
    st.runStart = runT && runT.startedAt && s.status === "running" ? (typeof runT.startedAt === "number" ? runT.startedAt : Date.parse(runT.startedAt) || 0) : 0;
    const lastT = turns[turns.length - 1];
    // 每位 AI：用量（工作時間的比例）、活動（最近幾秒的輸出）、子代理
    const names = [];
    for (const n of ["Claude", "Codex", "Gemini"]) if (n === s.lead || n === s.coder || turns.some((t) => t.agent === n || (t.workers || []).some((w) => w.agent === n)) || (s.workerPlan && s.workerPlan[n])) names.push(n);
    let total = 0;
    const secs = {};
    for (const t of turns) { secs[t.agent] = (secs[t.agent] || 0) + (t.secs || 0); total += t.secs || 0; }
    const cur = turns.find((t) => t.status === "running");
    const now = Date.now();
    for (const n of names) {
      const a = st.perAgent[n] || (st.perAgent[n] = { last: null, act: 0 });
      let c = 0;
      for (const t of turns) { if (t.agent === n) c += t.lines ? t.lines.length : 0; for (const w of t.workers || []) if (w.agent === n && w.last) c += 1; }
      const delta = a.last == null ? 0 : Math.max(0, c - a.last);
      a.last = c;
      a.act = Math.min(1, a.act * 0.6 + delta / 6);
      if (cur && (cur.agent === n || (cur.workers || []).some((w) => w.agent === n && w.status === "running"))) a.act = Math.max(a.act, 0.18);
      set("share-" + n, total ? (secs[n] || 0) / total : 0);
      set("act-" + n, a.act);
    }
    const wrap = $("hud-ais");
    const keyAi = names.join(",");
    if (wrap.dataset.k !== keyAi) {
      wrap.dataset.k = keyAi;
      wrap.innerHTML = names.map((n) => '<div class="ai-row" id="hai-' + n + '" style="--c:' + (AI[n] || "var(--bot)") + '"><div class="who"><i></i><span translate="no">' + n + '</span></div><div class="bars"><div class="cap"><span>用量</span><span class="v" data-v="share-' + n + '">0%</span></div><div class="bar2"><i data-b="share-' + n + '"></i></div><div class="cap"><span>活動</span><span class="v" data-v="act-' + n + '">0%</span></div><div class="bar2 act"><i data-b="act-' + n + '"></i><em></em></div></div><span class="st"></span><div class="subs"></div></div>').join("");
    }
    for (const n of names) {
      const row = $("hai-" + n);
      if (!row) continue;
      const out = s.benched && s.benched[n];
      const working = cur && cur.agent === n;
      const subs = cur && cur.workers ? cur.workers.filter((w) => (w.agent || cur.agent) === n) : [];
      row.classList.toggle("on", !!working || subs.some((w) => w.status === "running"));
      const stEl = row.querySelector(".st");
      const txt = out ? "沒額度" : working ? (ROLE[cur.role] || "工作中") : subs.length ? "子代理工作中" : "待命";
      if (stEl.textContent !== txt) stEl.textContent = txt;
      stEl.classList.toggle("out", !!out);
      const sk = subs.map((w) => w.status).join(",");
      const sb = row.querySelector(".subs");
      if (sb.dataset.k !== sk) { sb.dataset.k = sk; sb.innerHTML = subs.map((w) => '<span class="' + (w.status === "running" ? "run" : "") + '" title="' + esc(w.title || "") + '"></span>').join(""); }
    }
    const benched = Object.keys(s.benched || {});
    $("hud-ai-note").textContent = benched.length ? "沒額度：" + benched.join("、") : "";
    // 階段
    let idx = 0;
    if (finished) idx = 4;
    else if (cur) idx = Math.max(0, PH.indexOf(cur.role === "pm" ? "review" : cur.role));
    else if (lastT) idx = Math.max(0, PH.indexOf(lastT.role === "pm" ? "review" : lastT.role));
    const phEls = $("hud-phases").querySelectorAll(".ph");
    phEls.forEach((el, i) => {
      el.classList.toggle("past", i < idx || (finished && i === 4));
      el.classList.toggle("now", i === idx && !finished);
      const k = el.dataset.k;
      const cnt = k === "done" ? (finished ? "✔" : "") : turns.filter((t) => t.role === k).length;
      const sm = el.querySelector("small");
      const v = cnt ? (k === "done" ? cnt : "×" + cnt) : "";
      if (sm.textContent !== v) sm.textContent = v;
    });
    const fr = idx / 4;
    $("hud-fill").style.transform = "scaleX(" + fr.toFixed(3) + ")";
    const ph = $("hud-phases");
    $("hud-cursor").style.transform = "translateX(" + (fr * ph.clientWidth * 0.8).toFixed(1) + "px)";
    $("hud-phase-note").textContent = s.maxRounds ? Math.max(0, s.round || 0) + " / " + s.maxRounds + " 輪" : "";
    // 即時活動：每秒輸出了幾行
    let tl = 0;
    for (const t of turns) tl += lineCount(t);
    const d = st.lastTotal == null ? 0 : Math.max(0, tl - st.lastTotal);
    st.lastTotal = tl;
    if (now - st.lastTick > 700) { st.spark.push(d); if (st.spark.length > 60) st.spark.shift(); st.lastTick = now; drawSpark(); }
    const perMin = st.spark.slice(-60).reduce((x, y) => x + y, 0);
    // 只換數字，不重建元素：畫面不閃，英文版翻好的「lines/min」也不會被換回來
    const rb = $("hud-rate").firstElementChild;
    if (rb && rb.textContent !== String(perMin)) rb.textContent = perMin;
    kick();
  }
  function drawSpark() {
    const arr = st.spark.length ? st.spark : [0];
    const max = Math.max(4, ...arr);
    const n = 60;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const v = arr[arr.length - n + i] || 0;
      pts.push([(i / (n - 1)) * 120, 38 - (v / max) * 34]);
    }
    let dd = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], mx = (p[0] + q[0]) / 2;
      dd += " C" + mx.toFixed(1) + " " + p[1].toFixed(1) + " " + mx.toFixed(1) + " " + q[1].toFixed(1) + " " + q[0].toFixed(1) + " " + q[1].toFixed(1);
    }
    $("hud-line").setAttribute("d", dd);
    $("hud-area").setAttribute("d", dd + " L120 40 L0 40 Z");
    const h = $("hud-head");
    h.setAttribute("cy", pts[pts.length - 1][1].toFixed(1));
  }
  function paint() {
    const S = st.shown;
    $("hud-pct").textContent = Math.round(S.pct || 0) + "%";
    $("hud-rv").setAttribute("stroke-dashoffset", (301.6 * (1 - (S.pct || 0) / 100)).toFixed(2));
    $("hud-rr").setAttribute("stroke-dashoffset", (226.2 * (1 - (S.rnd || 0))).toFixed(2));
    for (const k of ["turns", "round", "files", "lines", "pass"]) {
      const el = $("hn-" + k).firstChild;
      const v = String(Math.round(S[k] || 0));
      if (el.textContent !== v) { el.textContent = v; if (motionOn && st.target[k] !== undefined && Math.round(S[k]) === st.target[k]) restart($("hn-" + k), "bump"); }
    }
    $("hn-time").firstChild.textContent = fmtClock(st.baseSecs + (st.runStart ? Math.max(0, (Date.now() - st.runStart) / 1000) : 0));
    document.querySelectorAll("#hud-ais [data-b]").forEach((b) => { b.style.transform = "scaleX(" + Math.max(0, Math.min(1, S[b.dataset.b] || 0)).toFixed(3) + ")"; });
    document.querySelectorAll("#hud-ais [data-v]").forEach((b) => { b.textContent = Math.round((S[b.dataset.v] || 0) * 100) + "%"; });
  }
  function step() {
    st.raf = 0;
    let moving = false;
    for (const k in st.target) {
      const a = st.shown[k], b = st.target[k];
      if (!motionOn) { st.shown[k] = b; continue; }
      const diff = b - a;
      if (Math.abs(diff) < (Math.abs(b) > 2 ? 0.02 : 0.001)) { st.shown[k] = b; continue; }
      st.shown[k] = a + diff * 0.12;
      moving = true;
    }
    paint();
    if ((moving || st.live) && !document.hidden) st.raf = requestAnimationFrame(step);
  }
  function kick() { if (!st.raf) st.raf = requestAnimationFrame(step); if (!motionOn || document.hidden) paint(); }
  document.addEventListener("visibilitychange", kick);
  window.addEventListener("resize", () => { if (lastState) render(lastState); });
  return { render };
})();
`;
