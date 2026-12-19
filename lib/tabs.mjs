// ── 儀表板分頁：主畫面只留最重要的，其他收進分頁 ─────────
// 使用者說「儀表板太擠」。所以主畫面永遠只看得到：
//   - 誰在做、做到哪（最上面一行＋兩位 AI 的卡片＋中間的進度光束）
//   - 需不需要你處理（批准、額度、冷卻、規格書、階段成果這些提示，出現時一定在主畫面）
//   - 主要動作（下載報告、文件、停止、冷卻）
// 其餘的放在一排分頁裡，一次只看一個：
//   PM 對話（含插話）／儀表（用量、數字、曲線）／每一棒／紀錄／報告
//
// 做法：每個區塊加上 data-tab，外層 .wrap 記住現在選哪一頁，CSS 只顯示那一頁的區塊。
// 區塊都還在原本的位置（直接在 .wrap 底下），所以「畫面不跳」的定位、各種更新都照舊。
// 沒選到的分頁有新東西時，分頁上會亮一個小點；選過的分頁會記在瀏覽器裡，下次打開還是它。
//
// 注意：這些字串會被塞進 String.raw 的頁面樣板，裡面不能出現反引號和「錢字號加大括號」。

export const TABS = [
  { k: "pm", zh: "PM 對話", en: "PM chat", ids: ["pmwrap", "notepanel"] },
  { k: "gauges", zh: "儀表", en: "Gauges", ids: ["hud"] },
  { k: "turns", zh: "每一棒", en: "Turns", ids: ["timeline", "turns"] },
  { k: "log", zh: "紀錄", en: "Log", ids: ["opspanel", "histpanel"] },
  { k: "report", zh: "報告", en: "Report", ids: ["summary", "analysis"] },
];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export const TABS_HTML =
  '\n  <nav class="tabbar" id="tabbar" role="tablist" aria-label="更多內容" data-en-aria-label="More">' +
  TABS.map((t, i) => '<button type="button" role="tab" class="tab" id="tab-' + t.k + '" data-k="' + t.k + '" aria-selected="' + (i === 0) + '" aria-controls="tabbody"><span data-en="' + esc(t.en) + '">' + esc(t.zh) + '</span><i class="tdot" aria-hidden="true"></i></button>').join("") +
  '</nav>\n  <p class="tabempty" id="tabempty" hidden></p>\n';

export const TABS_CSS = `
  /* ── 分頁（lib/tabs.mjs）── */
  .tabbar { display: flex; gap: 4px; padding: 4px; margin: 0 0 var(--gap, 24px); border-radius: 14px; width: fit-content; max-width: 100%; overflow-x: auto;
    background: color-mix(in oklab, var(--fg) 3%, transparent); border: 1px solid var(--line); scrollbar-width: none; }
  .tabbar::-webkit-scrollbar { display: none; }
  .tab { position: relative; flex: 0 0 auto; display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 16px; border: 0; border-radius: 10px;
    background: transparent; color: var(--muted); font: inherit; font-size: var(--fs-md, 15px); cursor: pointer;
    transition: color var(--dur, .18s) var(--ease, ease), background-color var(--dur, .18s) var(--ease, ease); }
  .tab:hover { color: var(--ink); background: color-mix(in oklab, var(--fg) 4%, transparent); }
  .tab[aria-selected="true"] { color: var(--ink); background: color-mix(in oklab, var(--fg) 9%, transparent); box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 8%, transparent), 0 4px 14px -8px color-mix(in oklab, var(--shadow-color) 80%, transparent); }
  .tab:active { transform: scale(.97); }
  .tab .tdot { position: absolute; top: 7px; right: 6px; width: 6px; height: 6px; border-radius: 50%; background: var(--claude-hi); opacity: 0; transform: scale(.4); transition: opacity .2s, transform .2s; }
  .tab.new .tdot { opacity: 1; transform: none; }
  .wrap[data-tab="pm"] > [data-tab]:not([data-tab="pm"]) { display: none !important; }
  .wrap[data-tab="gauges"] > [data-tab]:not([data-tab="gauges"]) { display: none !important; }
  .wrap[data-tab="turns"] > [data-tab]:not([data-tab="turns"]) { display: none !important; }
  .wrap[data-tab="log"] > [data-tab]:not([data-tab="log"]) { display: none !important; }
  .wrap[data-tab="report"] > [data-tab]:not([data-tab="report"]) { display: none !important; }
  .tabempty { margin: 0 0 var(--gap, 24px); padding: 28px 20px; border-radius: var(--r-lg, 16px); border: 1px dashed var(--line2); color: var(--muted); text-align: center; font-size: var(--fs-md, 15px); }
  body:not(.still) .wrap[data-tab] > [data-tab].tab-in { animation: tab-in .26s var(--ease-out, ease-out) both; }
  @keyframes tab-in { from { opacity: 0; transform: translateY(6px); } }
  @media (max-width: 600px) { .tabbar { width: 100%; } .tab { flex: 1 0 auto; justify-content: center; padding: 0 12px; } }
  @media (prefers-reduced-motion: reduce) { .wrap[data-tab] > [data-tab].tab-in { animation: none !important; } }
`;

export const TABS_JS = `
// ─────────── 分頁：主畫面只留最重要的，其他一次看一頁（lib/tabs.mjs）───────────
const TAB_LIST = __TABS__;
const tabUi = (function () {
  const wrap = document.querySelector(".wrap");
  const KEY = "collab-tab";
  let cur = "pm";
  try { const v = localStorage.getItem(KEY); if (TAB_LIST.some((t) => t.k === v)) cur = v; } catch {}
  for (const t of TAB_LIST) for (const id of t.ids) { const el = document.getElementById(id); if (el) el.dataset.tab = t.k; }
  const EMPTY = {
    pm: ["任務開始後，PM 對話和插話都在這裡。", "The PM chat and notes appear here once the task starts."],
    gauges: ["還沒有數字。", "No numbers yet."],
    turns: ["還沒有任何一棒。", "No turns yet."],
    log: ["還沒有操作紀錄。", "No activity yet."],
    report: ["任務結束後，摘要和分析會出現在這裡。", "The summary and analysis appear here when the task ends."],
  };
  function shown(el) {
    if (!el || el.hidden) return false;
    if (el.id === "turns" || el.id === "timeline") return el.childElementCount > 0;
    return true;
  }
  function refreshEmpty() {
    const t = TAB_LIST.find((x) => x.k === cur);
    const any = t.ids.some((id) => shown(document.getElementById(id)));
    const p = document.getElementById("tabempty");
    if (!p) return;
    const want = any ? "" : EMPTY[cur][0];
    if (p.dataset.k !== cur + any) { p.dataset.k = cur + any; p.setAttribute("data-en", EMPTY[cur][1]); p.textContent = want; }
    if (p.hidden !== any) p.hidden = any;
  }
  function show(k, opts) {
    if (!TAB_LIST.some((t) => t.k === k)) return;
    const changed = k !== cur;
    cur = k;
    wrap.dataset.tab = k;
    document.querySelectorAll("#tabbar .tab").forEach((b) => {
      const on = b.dataset.k === k;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
      if (on) b.classList.remove("new");
    });
    if (changed && !(opts && opts.quiet)) {
      try { localStorage.setItem(KEY, k); } catch {}
      document.querySelectorAll('.wrap > [data-tab="' + k + '"]').forEach((el) => restart(el, "tab-in"));
    }
    refreshEmpty();
  }
  function mark(k) {
    if (k === cur) return;
    const b = document.getElementById("tab-" + k);
    if (b) b.classList.add("new");
  }
  document.getElementById("tabbar").addEventListener("click", (e) => {
    const b = e.target.closest(".tab"); if (!b) return;
    show(b.dataset.k);
  });
  // 鍵盤：左右鍵換分頁（標準的 tablist 操作）
  document.getElementById("tabbar").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
    const i = TAB_LIST.findIndex((t) => t.k === cur);
    const n = TAB_LIST.length;
    const j = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
    show(TAB_LIST[j].k);
    const b = document.getElementById("tab-" + TAB_LIST[j].k); if (b) b.focus();
    e.preventDefault();
  });
  // 沒在看的分頁有新東西：亮小點
  if (typeof MutationObserver === "function") {
    // 只在真的值得回頭看的時候亮：PM 說了新的話、報告出來了（每一棒、紀錄一直在變，亮了也沒意義）
    const log = document.getElementById("pm-log");
    if (log) new MutationObserver((recs) => {
      if (recs.some((r) => Array.prototype.some.call(r.addedNodes, (n) => n.nodeType === 1 && !n.classList.contains("system")))) mark("pm");
    }).observe(log, { childList: true });
    const sum = document.getElementById("summary");
    if (sum) new MutationObserver(() => { if (!sum.hidden) mark("report"); refreshEmpty(); }).observe(sum, { attributes: true, attributeFilter: ["hidden"] });
    const all = new MutationObserver(refreshEmpty);
    for (const t of TAB_LIST) for (const id of t.ids) { const el = document.getElementById(id); if (el) all.observe(el, { attributes: true, attributeFilter: ["hidden"], childList: true }); }
  }
  show(cur, { quiet: true });
  return { show, mark, refreshEmpty, get cur() { return cur; } };
})();
`.replace("__TABS__", JSON.stringify(TABS.map((t) => ({ k: t.k, ids: t.ids }))));
