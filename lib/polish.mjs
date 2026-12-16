// ── 質感：一致的配色、深度、間距和動畫節奏 ─────────
// 啟動頁和儀表板都在 <style> 的最後面插入這一段，所以它說了算。
//
// 想法（少即是多）：
//   - 一套顏色：深藍底、一種玻璃面、一種細邊線；強調色只用在「現在最重要的那一個」
//   - 深度靠柔和的陰影和玻璃上緣的一條亮線，不靠大片發光
//   - 圓角只用 4 種（8／12／16／20），按鈕一樣高
//   - 動畫用同一條緩動曲線（快出、慢停），時間 0.18 秒或 0.32 秒
//   - 拿掉會分散注意力的東西：儀表上來回掃的光帶、太亮的網格和掃描線、文字發光
//   - 外框只有一條 1px 漸層邊線（上亮下淡），不再疊四角框；只有正在工作的 AI 卡片會帶顏色、微微發光
//   - 像素角色、光束、粒子都留著；背景換成星空銀河（lib/sky.mjs）
//
// 注意：這些字串會被塞進 String.raw 的頁面樣板，裡面不能出現反引號和「錢字號加大括號」。

export const POLISH_CSS = `
  /* ── 質感（lib/polish.mjs）── */
  :root, :root[data-x] {
    --bg: #060a14; --bg2: #0a1020;
    --ink: #e8edfb; --muted: #94a0bd;
    --line: rgba(148, 170, 220, .12); --line2: rgba(148, 170, 220, .2);
    --surface: rgba(13, 19, 35, .66); --surface-hi: rgba(20, 28, 50, .72); --well: rgba(4, 8, 18, .5);
    --hi-line: rgba(255, 255, 255, .06);
    --r-sm: 8px; --r-md: 12px; --r-lg: 16px; --r-xl: 20px;
    --ease: cubic-bezier(.22, .61, .36, 1); --ease-out: cubic-bezier(.16, 1, .3, 1);
    --dur: .18s; --dur-2: .32s;
    --sh-1: 0 1px 2px rgba(0, 0, 0, .35), 0 10px 28px -14px rgba(0, 0, 0, .7);
    --sh-2: 0 2px 6px rgba(0, 0, 0, .35), 0 24px 56px -24px rgba(0, 0, 0, .85);
    --ring: 0 0 0 3px rgba(110, 231, 255, .16);
    --hud: rgba(140, 220, 255, .55); --hud-dim: rgba(148, 170, 220, .12);
    --glass: linear-gradient(180deg, rgba(255, 255, 255, .035), rgba(255, 255, 255, 0) 38%), linear-gradient(160deg, rgba(20, 30, 54, .62), rgba(9, 14, 28, .58));
  }

  /* 背景：星空在 lib/sky.mjs；掃描線更淡 */
  html::after { opacity: .18; }
  .brand .c1, .brand .c2, .brand .c3 { text-shadow: none; }

  /* 外框：一條 1px 的漸層邊線（上亮下淡，像光從上面打下來）＋玻璃上緣一條細亮線＋柔和陰影。
     邊線畫在背景的 border-box 層，所以只有一條線，沒有疊兩層的框。 */
  :root {
    --glass-fill: linear-gradient(180deg, rgba(255, 255, 255, .045), rgba(255, 255, 255, 0) 34%) padding-box, linear-gradient(160deg, rgba(17, 25, 47, .62), rgba(7, 11, 24, .58)) padding-box;
    --edge: linear-gradient(170deg, rgba(205, 222, 255, .26), rgba(148, 170, 220, .1) 30%, rgba(148, 170, 220, .05) 70%, rgba(148, 170, 220, .13)) border-box;
    --edge-soft: linear-gradient(180deg, rgba(160, 185, 235, .16), rgba(148, 170, 220, .05)) border-box;
  }
  .panel, .card, .agent, .stat, .hud-cell {
    border: 1px solid transparent;
    background: var(--glass-fill), var(--edge);
    box-shadow: var(--sh-1);
    -webkit-backdrop-filter: blur(18px) saturate(140%); backdrop-filter: blur(18px) saturate(140%);
    transition: box-shadow var(--dur-2) var(--ease), background-color var(--dur-2) var(--ease);
  }
  .panel, .card { border-radius: var(--r-lg); }
  .hud-cell { border-radius: var(--r-md); }
  .stat { background: linear-gradient(var(--well), var(--well)) padding-box, var(--edge-soft); box-shadow: none; border-radius: var(--r-sm); }
  .panel.warn { border: 1px solid color-mix(in srgb, var(--review) 55%, transparent); background: color-mix(in srgb, var(--review) 8%, rgba(10, 15, 30, .7)); }
  .panel.cool { border: 1px solid rgba(110, 231, 255, .35); }
  .agent { border-radius: var(--r-xl); }
  .agent.claude { --tint: 255, 154, 90; } .agent.codex { --tint: 120, 160, 255; } .agent.gemini { --tint: 165, 130, 255; }
  .agent.claude, .agent.codex, .agent.gemini {
    background: var(--glass-fill), linear-gradient(170deg, rgba(var(--tint), .34), rgba(var(--tint), .08) 34%, rgba(var(--tint), .04) 70%, rgba(var(--tint), .14)) border-box; }
  .agent.claude.active, .agent.codex.active, .agent.gemini.active {
    background: linear-gradient(180deg, rgba(255, 255, 255, .05), rgba(255, 255, 255, 0) 34%) padding-box,
      linear-gradient(var(--sweep, 115deg), rgba(var(--tint), .14), rgba(16, 22, 40, .62) 60%) padding-box,
      linear-gradient(170deg, rgba(var(--tint), .85), rgba(var(--tint), .28) 38%, rgba(var(--tint), .12) 72%, rgba(var(--tint), .4)) border-box;
    border-color: transparent;
    box-shadow: 0 0 0 1px rgba(var(--tint), .08), 0 18px 44px -22px rgba(var(--tint), .6), var(--sh-1); }
  .agent.codex.active, .agent.gemini.active { --sweep: 245deg; }
  .agent::after { height: 2px; top: -1px; }
  .agent .hat { border-radius: var(--r-sm); background: rgba(255, 255, 255, .03); }

  /* 小標題前的記號：小方點，不發光 */
  .panel > h2::before { width: 5px; height: 5px; border-width: 1px; box-shadow: none; opacity: .8; }
  .hud-cell > h3 { color: var(--muted); }

  /* 儀表上來回掃的光帶拿掉：數字自己會動，不需要再多一層 */
  .hud-cell::after, body:not(.still) .hud.live .hud-cell::after { animation: none; opacity: 0; }
  .ring .rv { filter: drop-shadow(0 0 3px color-mix(in srgb, var(--hud, #6ee7ff) 35%, transparent)); }

  /* 按鈕：一樣高、一樣圓、安靜；強調色只給主要動作 */
  .tbtn { min-height: 32px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line2); background: rgba(255, 255, 255, .035); color: var(--ink); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .04);
    transition: background-color var(--dur) var(--ease), border-color var(--dur) var(--ease), color var(--dur) var(--ease), transform var(--dur) var(--ease); }
  .tbtn:hover { background: rgba(255, 255, 255, .07); border-color: rgba(148, 170, 220, .34); }
  .tbtn:active { transform: translateY(1px); }
  .tbtn.hot { background: rgba(154, 107, 255, .16); border-color: rgba(154, 107, 255, .48); color: #e7ddff; }
  .tbtn.hot:hover { background: rgba(154, 107, 255, .26); border-color: rgba(170, 130, 255, .7); }
  .tbtn.on { background: rgba(110, 231, 255, .1); border-color: rgba(110, 231, 255, .38); color: #c9f6ff; }
  .tbtn.on:hover { background: rgba(110, 231, 255, .16); }
  .btn { border-radius: var(--r-md); border-color: var(--line2); background: rgba(255, 255, 255, .04); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .05);
    transition: background-color var(--dur) var(--ease), border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease), transform var(--dur) var(--ease); }
  .btn:not(:disabled):hover { background: rgba(255, 255, 255, .08); border-color: rgba(148, 170, 220, .36); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .06), 0 6px 16px -10px rgba(0, 0, 0, .8); transform: translateY(-1px); }
  .btn:not(:disabled):active { transform: translateY(0) scale(.98); }
  .btn.primary { background: linear-gradient(180deg, #a27dff, #8559f0); border-color: rgba(190, 160, 255, .5); color: #fff; box-shadow: inset 0 1px 0 rgba(255, 255, 255, .22), 0 8px 20px -12px rgba(140, 90, 255, .9); }
  .btn.go { box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25), 0 12px 30px -14px rgba(140, 100, 255, .9); }
  .btn.go:not(:disabled):hover { box-shadow: inset 0 1px 0 rgba(255, 255, 255, .3), 0 16px 36px -14px rgba(150, 110, 255, 1); }
  .btn.go::after { opacity: .5; animation-duration: 5s; }

  /* 下拉選單和輸入框：同一種凹進去的底、同一種焦點光圈 */
  .sel select { border-radius: 10px; border-color: var(--line2); background: linear-gradient(180deg, rgba(255, 255, 255, .045), rgba(255, 255, 255, .015)), var(--well); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .04);
    transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease), background-color var(--dur) var(--ease); }
  .sel select:hover { border-color: rgba(148, 170, 220, .36); }
  .sel select:focus { border-color: rgba(110, 231, 255, .6); box-shadow: var(--ring), inset 0 1px 0 rgba(255, 255, 255, .04); }
  .sel::after { width: 6px; height: 6px; border-width: 0 1.5px 1.5px 0; border-color: var(--muted); }
  .sel:focus-within::after { border-color: var(--codex-hi); }
  textarea, input[type=text], input[type=url], input:not([type]) { background: var(--well) !important; border-color: var(--line2) !important; border-radius: 10px;
    transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease); }
  textarea:hover, input[type=text]:hover, input[type=url]:hover { border-color: rgba(148, 170, 220, .34) !important; }
  textarea:focus, input:focus { border-color: rgba(110, 231, 255, .6) !important; box-shadow: var(--ring) !important; }
  ::placeholder { color: color-mix(in srgb, var(--muted) 75%, transparent); }

  /* 焦點：鍵盤移動時看得到，滑鼠點的時候不出現 */
  :focus-visible { outline: 2px solid rgba(110, 231, 255, .7); outline-offset: 2px; border-radius: 6px; }

  /* 狀態標籤：淡色底＋同色的字和小圓點，不再是一大塊亮色 */
  .st-running { --st: var(--code); } .st-approved, .st-milestone, .st-closed { --st: var(--ok); }
  .st-stopped { --st: var(--stop); } .st-failed { --st: var(--bad); } .st-not_approved, .st-needs_approval, .st-needs_switch, .st-quota { --st: var(--review); }
  .st-done { --st: var(--muted); } .st-paused, .st-clarifying { --st: var(--plan); }
  .pill { display: inline-flex; align-items: center; gap: 7px; padding: 4px 12px 4px 10px; font-size: var(--fs-sm, 13px);
    color: color-mix(in srgb, var(--st, var(--muted)) 55%, #fff); background: color-mix(in srgb, var(--st, var(--muted)) 14%, transparent);
    border: 1px solid color-mix(in srgb, var(--st, var(--muted)) 40%, transparent); box-shadow: none; transition: color var(--dur-2) var(--ease), background-color var(--dur-2) var(--ease), border-color var(--dur-2) var(--ease); }
  .pill::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: var(--st, var(--muted)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--st, var(--muted)) 22%, transparent); flex: none; }
  body:not(.still) .pill.st-running::before { animation: pill-pulse 1.8s var(--ease) infinite; }
  @keyframes pill-pulse { 50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--st, var(--muted)) 0%, transparent); } }

  /* 底部停止列：更穩的底，紅色按鈕清楚但不刺眼 */
  .stopbar { background: rgba(6, 10, 20, .82); border-top: 1px solid var(--line); box-shadow: 0 -12px 32px -20px rgba(0, 0, 0, .9); -webkit-backdrop-filter: blur(16px) saturate(140%); backdrop-filter: blur(16px) saturate(140%); }
  .stop { border-radius: var(--r-md); background: linear-gradient(180deg, #ff5069, #e3304e); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25), 0 0 0 1px rgba(255, 59, 92, .35), 0 10px 26px -14px rgba(255, 59, 92, .9);
    transition: transform var(--dur) var(--ease), box-shadow var(--dur) var(--ease), filter var(--dur) var(--ease); }
  .stop:hover { filter: brightness(1.06); transform: translateY(-1px); }
  .stop:active { transform: translateY(0) scale(.98); }
  .pause { border-radius: var(--r-md); border-width: 1px; border-color: rgba(154, 107, 255, .5); background: rgba(154, 107, 255, .1); transition: background-color var(--dur) var(--ease), border-color var(--dur) var(--ease); }
  .pause:hover { background: rgba(154, 107, 255, .18); }
  /* 任務結束後：停止、冷卻都用不到了，收起來，只留一行說明（不會再有一顆看起來像被選中的淡色按鈕） */
  .stopbar .endnote { display: none; }
  .stopbar.ended .pause, .stopbar.ended .stop, .stopbar.ended .hint { display: none; }
  .stopbar.ended .endnote { display: inline-flex; align-items: center; gap: 8px; color: var(--muted); font-size: var(--fs-sm, 13px); padding: 4px 0; }
  .stopbar.ended .endnote::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 8px var(--ok); }
  /* 矮的視窗（筆電、瀏覽器放大到 125%／150%）：停止列變薄，整條一定留在畫面裡 */
  @media (max-height: 760px) {
    .stopbar { padding: 7px 14px calc(7px + env(safe-area-inset-bottom)); gap: 8px; }
    .stop { padding: 9px 20px; font-size: 16px; }
    .pause { padding: 8px 14px; font-size: 15px; }
  }
  @media (max-height: 560px) { .stopbar .hint { display: none; } }
  .toast { border-radius: 10px; border-color: var(--line2); }

  /* 分隔線、表格、程式碼區：同一種細線、同一種凹底 */
  header .tools { border-top-color: var(--line); }
  pre, .notes li { background: var(--well); border-color: var(--line); }
  .modal-in { border-radius: var(--r-lg); border-color: var(--line2); box-shadow: var(--sh-2); }
  .chip, .turn { border-color: var(--line); }

  /* 捲軸：細、半透明，跟深色底融在一起 */
  * { scrollbar-width: thin; scrollbar-color: rgba(148, 170, 220, .25) transparent; }
  ::-webkit-scrollbar { width: 10px; height: 10px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(148, 170, 220, .22); border-radius: 10px; border: 2px solid transparent; background-clip: padding-box; }
  ::-webkit-scrollbar-thumb:hover { background-color: rgba(148, 170, 220, .38); }

  @media (prefers-reduced-motion: reduce) { .pill::before { animation: none !important; } }

  /* ── 儀表板最上面的一行：現在誰在做、做到哪、要不要你處理 ── */
  .nowbar { display: flex; align-items: center; gap: 10px; margin: 2px 0 14px; padding: 10px 14px; border-radius: var(--r-md);
    border: 1px solid transparent; background: var(--glass-fill), var(--edge-soft); font-size: var(--fs-md, 15px); line-height: 1.45; color: var(--ink); }
  .nowbar .nb-t { flex: 1; min-width: 0; }
  .nowbar .nb-dot { --st: var(--nb, #7fd8ff); flex: 0 0 auto; width: 9px; height: 9px; border-radius: 50%; background: var(--nb, #7fd8ff); box-shadow: 0 0 0 4px color-mix(in srgb, var(--nb, #7fd8ff) 18%, transparent); }
  .nowbar.nb-work { --nb: #7fd8ff; }
  .nowbar.nb-work .nb-dot { animation: pill-pulse 1.8s ease-in-out infinite; }
  .nowbar.nb-cool { --nb: #a99bff; }
  .nowbar.nb-done { --nb: #3ee6a6; }
  .nowbar.nb-end { --nb: #94a0bd; }
  .nowbar.nb-need { --nb: #ffb86b; border-color: rgba(255, 184, 107, .45); background: linear-gradient(90deg, rgba(255, 184, 107, .12), rgba(255, 184, 107, .03)); }
  .nowbar .nb-go { flex: 0 0 auto; font: inherit; font-size: var(--fs-sm, 13px); font-weight: 600; cursor: pointer; padding: 6px 14px; border-radius: 10px; color: #1a1206;
    border: 0; background: linear-gradient(180deg, #ffd29a, #ffb86b); transition: transform var(--dur) var(--ease), box-shadow var(--dur) var(--ease); }
  .nowbar.nb-cool .nb-go { color: #fff; background: linear-gradient(180deg, #9d8bff, #7a66f0); }
  .nowbar .nb-go:hover { transform: translateY(-1px); box-shadow: 0 8px 20px -8px var(--nb); }
  .nowbar .nb-go:focus-visible { outline: 2px solid var(--nb); outline-offset: 2px; }
  body.still .nowbar .nb-dot { animation: none; }
  @media (max-width: 600px) { .nowbar { flex-wrap: wrap; } .nowbar .nb-go { width: 100%; } }
`;
