// ── 平滑：讓畫面的變化「滑過去」而不是「跳過去」─────────
// 使用者說「能系統有平滑的效果」。這裡補上還會跳的地方，啟動頁和儀表板都會用：
//   - 分頁：底下多一塊會滑動的底色，跟著選到的分頁移過去（不再是一格一格跳）
//   - 面板出現（批准、額度、冷卻、規格書、階段成果…）：淡入、往上浮一點
//   - 最上面那一行的說明、兩位 AI 卡片上「現在在做什麼」換字時：舊字淡出、新字淡入
//   - 輪數的環狀儀表：從舊的百分比慢慢轉到新的，不再一下子跳過去
//   - 可以展開的區塊（每一棒、進階設定、專案指示）：高度慢慢打開
//   - 切換中文／English：整頁交叉淡入淡出
//   - 捲動：按「跳到最新」或用鍵盤捲頁時是滑過去的
// 原則：只動 transform 和 opacity 這類便宜的屬性（展開高度是例外，只在你按的那一下）；
// 系統設定「減少動態效果」或畫面上把「動態」關掉時，全部不動。
//
// 注意：這些字串會被塞進頁面樣板，裡面不能出現反引號和「錢字號加大括號」。

export const SMOOTH_CSS = `
  /* ── 平滑（lib/smooth.mjs）── */
  @property --p { syntax: "<number>"; inherits: false; initial-value: 0; }
  @media (prefers-reduced-motion: no-preference) {
    html:not(:has(body.still)) { scroll-behavior: smooth; }
    body:not(.still) .gauge { transition: --p .9s var(--ease-out, ease-out); }
    ::view-transition-old(root), ::view-transition-new(root) { animation-duration: .28s; animation-timing-function: var(--ease, ease); }
  }
  /* 分頁底下會滑動的那塊底色 */
  .tabbar.has-ind { position: relative; }
  .tabbar .tab-ind { position: absolute; left: 0; top: 4px; bottom: 4px; width: 0; border-radius: 10px; pointer-events: none; z-index: 0; opacity: 0;
    background: color-mix(in oklab, var(--fg) 9%, transparent); box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 8%, transparent), 0 4px 14px -8px color-mix(in oklab, var(--shadow-color) 80%, transparent); }
  .tabbar .tab-ind.on { opacity: 1; }
  .tabbar .tab-ind.go { transition: transform .34s var(--ease-out, ease-out), width .34s var(--ease-out, ease-out), opacity .2s; }
  .tabbar.has-ind .tab { z-index: 1; }
  .tabbar.has-ind .tab[aria-selected="true"] { background: transparent; box-shadow: none; }
  /* 展開的區塊：高度慢慢打開（瀏覽器支援才有，不支援就照舊一下打開） */
  @supports (interpolate-size: allow-keywords) {
    @media (prefers-reduced-motion: no-preference) {
      :root { interpolate-size: allow-keywords; }
      body:not(.still) details.turn::details-content, body:not(.still) details.more:not(#more)::details-content {
        block-size: 0; overflow-y: clip; transition: block-size .32s var(--ease-out, ease-out), content-visibility .32s allow-discrete; }
      body:not(.still) details.turn[open]::details-content, body:not(.still) details.more:not(#more)[open]::details-content { block-size: auto; }
    }
  }
  @media (prefers-reduced-motion: reduce) { .tabbar .tab-ind.go { transition: none; } }
  body.still .tabbar .tab-ind.go { transition: none; }
`;

export const SMOOTH_JS = `
// ─────────── 平滑：畫面的變化用滑的，不用跳的（lib/smooth.mjs）───────────
(function () {
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function calm() { return (mq && mq.matches) || document.body.classList.contains("still") || !document.body.animate; }
  var born = Date.now();
  var EASE = "cubic-bezier(.16, 1, .3, 1)";
  function enter(el) {
    if (calm() || Date.now() - born < 700) return;
    el.animate([{ opacity: 0, transform: "translateY(10px) scale(.99)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: EASE });
  }
  function swap(el) {
    if (calm() || Date.now() - born < 700) return;
    el.animate([{ opacity: .15, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: EASE });
  }
  // 面板出現：淡入、往上浮一點
  var SHOW = ".wrap > section, .wrap > .panel, .wrap > .nowbar, .tabempty, .pmwrap, .qcard";
  // 換字：最上面那一行、兩位 AI 卡片上的「角色」「工作」「現在在做什麼」
  var SWAP = "#nowbar, .agent .hat, .agent .job, .agent .now";
  var last = new WeakMap();
  function textOf(el) { return (el.textContent || "").replace(/\\s+/g, " ").trim(); }
  document.querySelectorAll(SWAP).forEach(function (el) { last.set(el, textOf(el)); });
  var mo = new MutationObserver(function (list) {
    var swapped = [];
    for (var i = 0; i < list.length; i++) {
      var m = list[i], t = m.target;
      if (t.nodeType !== 1) t = t.parentElement;
      if (!t) continue;
      if (m.type === "attributes") {
        if (m.oldValue !== null && !t.hidden && t.matches(SHOW)) enter(t);
        continue;
      }
      if (t.matches(SWAP) && swapped.indexOf(t) < 0) {
        swapped.push(t);
        var now = textOf(t), was = last.get(t);
        last.set(t, now);
        if (!now || now === was) continue;
        swap(t.id === "nowbar" ? t.querySelector(".nb-t") || t : t);
      }
    }
  });
  mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["hidden"], attributeOldValue: true, childList: true });

  // 分頁：一塊底色滑到選到的那一頁
  document.querySelectorAll(".tabbar").forEach(function (bar) {
    var ind = document.createElement("i");
    ind.className = "tab-ind"; ind.setAttribute("aria-hidden", "true");
    bar.insertBefore(ind, bar.firstChild);
    bar.classList.add("has-ind");
    function place(anim) {
      var on = bar.querySelector('.tab[aria-selected="true"]');
      if (!on || !on.offsetWidth) { ind.classList.remove("on"); return; }
      ind.classList.toggle("go", !!anim);
      ind.style.width = on.offsetWidth + "px";
      ind.style.transform = "translateX(" + on.offsetLeft + "px)";
      ind.classList.add("on");
    }
    place(false);
    new MutationObserver(function () { place(true); }).observe(bar, { subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
    if (window.ResizeObserver) new ResizeObserver(function () { place(false); }).observe(bar);
    window.addEventListener("solang", function () { requestAnimationFrame(function () { place(true); }); });
  });

  // 「跳到最新」這類按鈕：滑到底部
  window.soScrollEnd = function (el) {
    if (!el) return;
    if (calm() || !el.scrollTo) { el.scrollTop = el.scrollHeight; return; }
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };
})();
`;
