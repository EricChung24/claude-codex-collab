// ── 設計層：讓整個畫面更好看、更好讀（v0.12）─────────
// 啟動頁和儀表板都把這一段放在 <style> 的最後面，所以它說了算。
//
// 方向：「夜裡的觀測站」。星空在後面、安靜；前面的面板像一片片霧面玻璃，
// 只有正在工作的那位 AI 會亮。整頁只留一個最亮的焦點，其他都退後一步。
//
//   - 顏色只有一組：深藍黑底、一種面板、兩種文字灰；強調色只有三位 AI 的顏色、一個「好了」的綠、一個停止的紅
//   - 圓角分三層：大卡片 20、面板 16、裡面的小格 12；按鈕 10；標籤是膠囊
//   - 間距用 8 的倍數；區塊之間 24（手機 16），面板裡 20
//   - 小標題不再全大寫加字距，改成一般大小寫，比較好讀
//   - 工具列的按鈕平常是透明的，只有「下載報告」一顆是實心主按鈕；其他設定收進「⋯ 更多」
//   - 面板裡的小格不再有框線，只用一點點底色分開，畫面不會一格套一格
//   - 星空調暗、四周加一點暗角，面板更跳出來
//   - 所有按下去的東西都有回饋：滑過變亮、按下縮一點、鍵盤移動時有清楚的框
//
// 注意：這些字串會被塞進 String.raw 的頁面樣板，裡面不能出現反引號和「錢字號加大括號」。

export const DESIGN_CSS = `
  /* ── 設計層（lib/design.mjs）── */
  :root, :root[data-x] {
    --r-xl: 20px; --r-lg: 16px; --r-md: 12px; --r-sm: 10px;
    --gap: 24px; --pad: 20px;
    --ease: cubic-bezier(.22, .61, .36, 1); --ease-out: cubic-bezier(.16, 1, .3, 1); --dur: .16s; --dur-2: .28s;
  }
  @media (max-width: 680px) { :root, :root[data-x] { --gap: 16px; --pad: 16px; } }
  html { background: var(--bg); }

  /* 星空調暗，四周一點暗角 */
  #sky { opacity: .55; }
  body::after { inset: 0 !important; opacity: 1 !important; animation: none !important; -webkit-mask-image: none !important; mask-image: none !important;
    background: radial-gradient(120% 90% at 50% 30%, transparent 55%, color-mix(in oklab, var(--bg) 55%, transparent)) !important; background-size: auto !important; }

  /* 面板：同一種霧面玻璃、同一條細邊、同一種陰影 */
  .panel, .card, .hud-cell {
    background: linear-gradient(180deg, color-mix(in oklab, var(--fg) 3%, transparent), transparent 40%) padding-box, linear-gradient(var(--panel), var(--panel)) padding-box,
      linear-gradient(180deg, color-mix(in oklab, var(--fg) 16%, transparent), color-mix(in oklab, var(--accent) 7%, transparent)) border-box;
    border: 1px solid transparent; box-shadow: var(--sh-1); }
  .panel, .card { border-radius: var(--r-lg); padding: var(--pad); }
  .hud-cell { border-radius: var(--r-lg); padding: 16px 18px; }
  .panel.warn { background: linear-gradient(color-mix(in srgb, var(--review) 7%, color-mix(in oklab, var(--bg) 78%, transparent)), color-mix(in srgb, var(--review) 7%, color-mix(in oklab, var(--bg) 78%, transparent))) padding-box, linear-gradient(180deg, color-mix(in srgb, var(--review) 60%, transparent), color-mix(in srgb, var(--review) 25%, transparent)) border-box; }
  .panel.cool { background: linear-gradient(color-mix(in oklab, var(--accent) 6%, transparent), color-mix(in oklab, var(--accent) 6%, transparent)) padding-box, linear-gradient(var(--panel), var(--panel)) padding-box, linear-gradient(180deg, color-mix(in oklab, var(--codex) 45%, transparent), color-mix(in oklab, var(--codex) 15%, transparent)) border-box; }

  /* 小標題：一般大小寫、不加字距，前面不放裝飾小方塊 */
  .panel > h2, .panel h2, .card h2 { font-size: var(--fs-lg); font-weight: 600; letter-spacing: 0; margin: 0 0 14px; }
  .panel > h2::before { display: none !important; }
  .hud-cell > h3 { text-transform: none; letter-spacing: 0; font-size: var(--fs-sm); font-weight: 500; color: var(--muted); margin: 0 0 12px; }
  .hud-cell > h3 .hz { letter-spacing: 0; }

  /* 面板裡的小格：沒有框線，只用一點底色 */
  .num, .stat, .req, .notes li { border-color: transparent !important; background: var(--panel-2) !important; box-shadow: none !important; }
  .num { border-radius: var(--r-md); padding: 12px 14px; }
  .nums { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .num b { font-size: 22px; }
  .num small { color: var(--muted); font-size: var(--fs-xs); margin-top: 4px; }

  /* 儀表分頁：現在有一整頁的空間，排成三列，每一格寬鬆好讀
     第一列：整體進度｜計數；第二列：AI 用量｜即時活動；第三列：階段（整排） */
  .hud { grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr); grid-template-areas: "main nums" "ai spark" "phase phase"; }
  .hud-main { gap: 20px; }
  .hud-spark .spark { height: 120px; }
  @media (max-width: 760px) {
    .hud { grid-template-columns: 1fr; grid-template-areas: "main" "nums" "ai" "spark" "phase"; }
  }
  @media (max-width: 420px) { .nums { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

  /* 區塊之間留白一致 */
  .wrap { max-width: 1200px; }
  header { margin-bottom: 20px; }
  .nowbar { margin: 0 0 var(--gap); padding: 14px 18px; border-radius: var(--r-lg); }
  .track { margin: 0 0 var(--gap); gap: 20px; }
  .wrap > .panel, .wrap > .pmwrap, .wrap > .hud, .wrap > .timeline, .wrap > #turns { margin-top: 0; margin-bottom: var(--gap); }
  .wrap > #turns:empty, .wrap > .timeline:empty { margin-bottom: 0; }
  .hud { gap: 16px; }
  .pmwrap { gap: var(--gap); }
  .card { margin: 0 0 var(--gap); }

  /* 上方工具列：平常透明，只有一顆實心主按鈕 */
  header .tools { border-top: 0; padding-top: 4px; gap: 8px 12px; }
  .tbtn, .tbtn.hot, .tbtn.on { min-height: 34px; padding: 0 12px; border-radius: var(--r-sm); border: 1px solid transparent; background: transparent; color: var(--ink); box-shadow: none; font-size: var(--fs-sm); }
  .tbtn:hover, .tbtn.hot:hover, .tbtn.on:hover { background: color-mix(in oklab, var(--fg) 6%, transparent); border-color: transparent; }
  .tbtn:active { transform: scale(.97); }
  .tbtn.on { color: var(--fg); }
  .tgrp.acts .tbtn { background: color-mix(in oklab, var(--fg) 3.5%, transparent); border-color: var(--line); }
  .tgrp.acts .tbtn:hover { background: color-mix(in oklab, var(--fg) 7%, transparent); border-color: var(--line2); }
  #report.tbtn { background: linear-gradient(180deg, var(--primary), var(--primary-2)); border-color: transparent; color: var(--on-accent); font-weight: 600; box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 20%, transparent), 0 8px 20px -12px color-mix(in oklab, var(--accent) 90%, transparent); }
  #report.tbtn:hover { filter: brightness(1.08); }
  .btn.primary { background: linear-gradient(180deg, var(--primary), var(--primary-2)); }

  /* 「⋯ 更多」：動態、音效、通知、HTML 重播版收在這裡 */
  .more { position: relative; display: inline-flex; }
  .more > summary { list-style: none; cursor: pointer; }
  .more > summary::-webkit-details-marker { display: none; }
  .more[open] > summary { background: color-mix(in oklab, var(--fg) 8%, transparent); }
  .morepanel { position: absolute; right: 0; top: calc(100% + 8px); z-index: 60; display: flex; flex-direction: column; align-items: stretch; gap: 4px; min-width: 220px; padding: 8px;
    border-radius: var(--r-md); border: 1px solid var(--line2); background: color-mix(in oklab, var(--bg) 96%, transparent); box-shadow: 0 18px 48px -16px color-mix(in oklab, var(--shadow-color) 90%, transparent);
    -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); }
  .morepanel .tbtn { justify-content: flex-start; width: 100%; }
  .morepanel .tbtn[hidden] { display: none; }
  .morepanel .sfx { display: flex; width: 100%; gap: 8px; }
  .morepanel .sfx .tbtn { flex: 1; }
  .morepanel .sfxvol { width: 84px; }
  .morepanel hr { width: 100%; border: 0; border-top: 1px solid var(--line); margin: 4px 0; }
  body:not(.still) .more[open] .morepanel { animation: more-in .16s var(--ease-out) both; }
  @keyframes more-in { from { opacity: 0; transform: translateY(-4px) scale(.98); } }
  @media (max-width: 680px) { .morepanel { left: 0; right: auto; } }

  /* 狀態標籤和連線文字；結案印章放在狀態標籤左邊，標題列不會被撐高 */
  .conn { color: var(--faint); }
  @media (min-width: 681px) {
    header > div:nth-child(2) { display: grid; grid-template-columns: auto auto; align-items: center; justify-items: end; column-gap: 14px; row-gap: 6px; }
    header > div:nth-child(2) > .seal { grid-row: 1 / span 2; grid-column: 1; margin: 0; }
    header > div:nth-child(2) > .pill, header > div:nth-child(2) > .conn { grid-column: 2; }
  }

  /* 兩位 AI 的卡片：大圓角，安靜一點的邊；工作中的那位才發光。
     工作中不再上下浮動（會讓兩張卡片差幾 px 沒對齊），改成光暈慢慢呼吸 */
  .agent { border-radius: var(--r-xl); }
  @keyframes breathe { 0%, 100% { transform: none; filter: none; } 50% { transform: none; filter: brightness(1.06); } }

  /* 底部的冷卻和停止：一樣高，排成整齊的一列 */
  .stopbar .stop, .stopbar .pause { box-sizing: border-box; min-height: 48px; padding-top: 0; padding-bottom: 0; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .stopbar .pause { border-width: 1px; }
  @media (max-height: 760px) { .stopbar .stop, .stopbar .pause { min-height: 40px; } }

  /* 按下去的回饋 */
  .btn:not(:disabled):active, .nb-go:active, .stop:active, .pause:active { transform: scale(.97); }
  button, .btn, .tbtn, .tab, a { -webkit-tap-highlight-color: transparent; }
  :focus-visible { outline: 2px solid color-mix(in oklab, var(--codex) 75%, transparent); outline-offset: 2px; }

  /* 最上面一行：工作中時的「跟 PM 說」是安靜的按鈕；需要你時才是亮的 */
  .nowbar.nb-work .nb-go { color: var(--ink); background: color-mix(in oklab, var(--fg) 7%, transparent); box-shadow: inset 0 0 0 1px var(--line2); font-weight: 500; }
  .nowbar.nb-work .nb-go:hover { background: color-mix(in oklab, var(--fg) 12%, transparent); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--accent) 30%, transparent); }

  /* 表格：表頭一般大小寫、細線 */
  table th { text-transform: none; letter-spacing: 0; color: var(--muted); font-weight: 500; }

  @media (prefers-reduced-motion: reduce) { .tbtn:active, .btn:active, .tab:active { transform: none !important; } }
`;
