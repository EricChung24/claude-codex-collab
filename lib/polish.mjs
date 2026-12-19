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
  :root, :root[data-x] { --bg2: var(--bg);
    --r-sm: 8px; --r-md: 12px; --r-lg: 16px; --r-xl: 20px;
    --ease: cubic-bezier(.22, .61, .36, 1); --ease-out: cubic-bezier(.16, 1, .3, 1);
    --dur: .18s; --dur-2: .32s;
  }

  /* 背景：星空在 lib/sky.mjs；掃描線更淡 */
  html::after { opacity: .18; }
  .brand .c1, .brand .c2, .brand .c3 { text-shadow: none; }

  /* 外框：一條 1px 的漸層邊線（上亮下淡，像光從上面打下來）＋玻璃上緣一條細亮線＋柔和陰影。
     邊線畫在背景的 border-box 層，所以只有一條線，沒有疊兩層的框。 */
  :root {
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
  .panel.warn { border: 1px solid color-mix(in srgb, var(--review) 55%, transparent); background: color-mix(in srgb, var(--review) 8%, color-mix(in oklab, var(--bg) 70%, transparent)); }
  .panel.cool { border: 1px solid color-mix(in oklab, var(--info) 35%, transparent); }
  .agent { border-radius: var(--r-xl); }
  .agent.claude { --tint: var(--claude); } .agent.codex { --tint: var(--codex); } .agent.gemini { --tint: var(--gemini); }
  .agent.claude, .agent.codex, .agent.gemini {
    background: var(--glass-fill), linear-gradient(170deg, color-mix(in oklab, var(--tint) 34%, transparent), color-mix(in oklab, var(--tint) 8%, transparent) 34%, color-mix(in oklab, var(--tint) 4%, transparent) 70%, color-mix(in oklab, var(--tint) 14%, transparent)) border-box; }
  .agent.claude.active, .agent.codex.active, .agent.gemini.active {
    background: linear-gradient(180deg, color-mix(in oklab, var(--fg) 5%, transparent), transparent 34%) padding-box,
      linear-gradient(var(--sweep, 115deg), color-mix(in oklab, var(--tint) 14%, transparent), color-mix(in oklab, var(--surface) 62%, transparent) 60%) padding-box,
      linear-gradient(170deg, color-mix(in oklab, var(--tint) 85%, transparent), color-mix(in oklab, var(--tint) 28%, transparent) 38%, color-mix(in oklab, var(--tint) 12%, transparent) 72%, color-mix(in oklab, var(--tint) 40%, transparent)) border-box;
    border-color: transparent;
    box-shadow: 0 0 0 1px color-mix(in oklab, var(--tint) 8%, transparent), 0 18px 44px -22px color-mix(in oklab, var(--tint) 60%, transparent), var(--sh-1); }
  .agent.codex.active, .agent.gemini.active { --sweep: 245deg; }
  .agent::after { height: 2px; top: -1px; }
  .agent .hat { border-radius: var(--r-sm); background: color-mix(in oklab, var(--fg) 3%, transparent); }

  /* 小標題前的記號：小方點，不發光 */
  .panel > h2::before { width: 5px; height: 5px; border-width: 1px; box-shadow: none; opacity: .8; }
  .hud-cell > h3 { color: var(--muted); }

  /* 儀表上來回掃的光帶拿掉：數字自己會動，不需要再多一層 */
  .hud-cell::after, body:not(.still) .hud.live .hud-cell::after { animation: none; opacity: 0; }
  .ring .rv { filter: drop-shadow(0 0 3px color-mix(in srgb, var(--hud) 35%, transparent)); }

  /* 按鈕：一樣高、一樣圓、安靜；強調色只給主要動作 */
  .tbtn { min-height: 32px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--fg) 3.5%, transparent); color: var(--ink); box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 4%, transparent);
    transition: background-color var(--dur) var(--ease), border-color var(--dur) var(--ease), color var(--dur) var(--ease), transform var(--dur) var(--ease); }
  .tbtn:hover { background: color-mix(in oklab, var(--fg) 7%, transparent); border-color: color-mix(in oklab, var(--accent) 34%, transparent); }
  .tbtn:active { transform: translateY(1px); }
  .tbtn.hot { background: color-mix(in oklab, var(--accent) 16%, transparent); border-color: color-mix(in oklab, var(--accent) 48%, transparent); color: var(--fg); }
  .tbtn.hot:hover { background: color-mix(in oklab, var(--accent) 26%, transparent); border-color: color-mix(in oklab, var(--gemini) 70%, transparent); }
  .tbtn.on { background: color-mix(in oklab, var(--info) 10%, transparent); border-color: color-mix(in oklab, var(--info) 38%, transparent); color: var(--fg); }
  .tbtn.on:hover { background: color-mix(in oklab, var(--info) 16%, transparent); }
  .btn { border-radius: var(--r-md); border-color: var(--line2); background: color-mix(in oklab, var(--fg) 4%, transparent); box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 5%, transparent);
    transition: background-color var(--dur) var(--ease), border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease), transform var(--dur) var(--ease); }
  .btn:not(:disabled):hover { background: color-mix(in oklab, var(--fg) 8%, transparent); border-color: color-mix(in oklab, var(--accent) 36%, transparent); box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 6%, transparent), 0 6px 16px -10px color-mix(in oklab, var(--shadow-color) 80%, transparent); transform: translateY(-1px); }
  .btn:not(:disabled):active { transform: translateY(0) scale(.98); }
  .btn.primary { background: linear-gradient(180deg, var(--accent), var(--accent)); border-color: color-mix(in oklab, var(--gemini) 50%, transparent); color: var(--on-accent); box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 22%, transparent), 0 8px 20px -12px color-mix(in oklab, var(--accent) 90%, transparent); }
  .btn.go { box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 25%, transparent), 0 12px 30px -14px color-mix(in oklab, var(--accent) 90%, transparent); }
  .btn.go:not(:disabled):hover { box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 30%, transparent), 0 16px 36px -14px var(--accent); }
  .btn.go::after { opacity: .5; animation-duration: 5s; }

  /* 下拉選單和輸入框：同一種凹進去的底、同一種焦點光圈 */
  .sel select { border-radius: 10px; border-color: var(--line2); background: linear-gradient(180deg, color-mix(in oklab, var(--fg) 4.5%, transparent), color-mix(in oklab, var(--fg) 1.5%, transparent)), var(--well); box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 4%, transparent);
    transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease), background-color var(--dur) var(--ease); }
  .sel select:hover { border-color: color-mix(in oklab, var(--accent) 36%, transparent); }
  .sel select:focus { border-color: color-mix(in oklab, var(--info) 60%, transparent); box-shadow: var(--ring), inset 0 1px 0 color-mix(in oklab, var(--fg) 4%, transparent); }
  .sel::after { width: 6px; height: 6px; border-width: 0 1.5px 1.5px 0; border-color: var(--muted); }
  .sel:focus-within::after { border-color: var(--codex-hi); }
  textarea, input[type=text], input[type=url], input:not([type]) { background: var(--well) !important; border-color: var(--line2) !important; border-radius: 10px;
    transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease); }
  textarea:hover, input[type=text]:hover, input[type=url]:hover { border-color: color-mix(in oklab, var(--accent) 34%, transparent) !important; }
  textarea:focus, input:focus { border-color: color-mix(in oklab, var(--info) 60%, transparent) !important; box-shadow: var(--ring) !important; }
  ::placeholder { color: color-mix(in srgb, var(--muted) 75%, transparent); }

  /* 焦點：鍵盤移動時看得到，滑鼠點的時候不出現 */
  :focus-visible { outline: 2px solid color-mix(in oklab, var(--info) 70%, transparent); outline-offset: 2px; border-radius: 6px; }

  /* 狀態標籤：淡色底＋同色的字和小圓點，不再是一大塊亮色 */
  .st-running { --st: var(--code); } .st-approved, .st-milestone, .st-closed { --st: var(--ok); }
  .st-stopped { --st: var(--stop); } .st-failed { --st: var(--bad); } .st-not_approved, .st-needs_approval, .st-needs_switch, .st-quota { --st: var(--review); }
  .st-done { --st: var(--muted); } .st-paused, .st-clarifying { --st: var(--plan); }
  .pill { display: inline-flex; align-items: center; gap: 7px; padding: 4px 12px 4px 10px; font-size: var(--fs-sm, 13px);
    color: color-mix(in srgb, var(--st, var(--muted)) 55%, var(--on-accent)); background: color-mix(in srgb, var(--st, var(--muted)) 14%, transparent);
    border: 1px solid color-mix(in srgb, var(--st, var(--muted)) 40%, transparent); box-shadow: none; transition: color var(--dur-2) var(--ease), background-color var(--dur-2) var(--ease), border-color var(--dur-2) var(--ease); }
  .pill::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: var(--st, var(--muted)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--st, var(--muted)) 22%, transparent); flex: none; }
  body:not(.still) .pill.st-running::before { animation: pill-pulse 1.8s var(--ease) infinite; }
  @keyframes pill-pulse { 50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--st, var(--muted)) 0%, transparent); } }

  /* 底部停止列：更穩的底，紅色按鈕清楚但不刺眼 */
  .stopbar { background: color-mix(in oklab, var(--bg) 82%, transparent); border-top: 1px solid var(--line); box-shadow: 0 -12px 32px -20px color-mix(in oklab, var(--shadow-color) 90%, transparent); -webkit-backdrop-filter: blur(16px) saturate(140%); backdrop-filter: blur(16px) saturate(140%); }
  .stop { border-radius: var(--r-md); background: linear-gradient(180deg, var(--danger), var(--danger)); box-shadow: inset 0 1px 0 color-mix(in oklab, var(--fg) 25%, transparent), 0 0 0 1px color-mix(in oklab, var(--danger) 35%, transparent), 0 10px 26px -14px color-mix(in oklab, var(--danger) 90%, transparent);
    transition: transform var(--dur) var(--ease), box-shadow var(--dur) var(--ease), filter var(--dur) var(--ease); }
  .stop:hover { filter: brightness(1.06); transform: translateY(-1px); }
  .stop:active { transform: translateY(0) scale(.98); }
  .pause { border-radius: var(--r-md); border-width: 1px; border-color: color-mix(in oklab, var(--accent) 50%, transparent); background: color-mix(in oklab, var(--accent) 10%, transparent); transition: background-color var(--dur) var(--ease), border-color var(--dur) var(--ease); }
  .pause:hover { background: color-mix(in oklab, var(--accent) 18%, transparent); }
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
  * { scrollbar-width: thin; scrollbar-color: color-mix(in oklab, var(--accent) 25%, transparent) transparent; }
  ::-webkit-scrollbar { width: 10px; height: 10px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: color-mix(in oklab, var(--accent) 22%, transparent); border-radius: 10px; border: 2px solid transparent; background-clip: padding-box; }
  ::-webkit-scrollbar-thumb:hover { background-color: color-mix(in oklab, var(--accent) 38%, transparent); }

  @media (prefers-reduced-motion: reduce) { .pill::before { animation: none !important; } }

  /* ── 儀表板最上面的一行：現在誰在做、做到哪、要不要你處理 ── */
  .nowbar { display: flex; align-items: center; gap: 10px; margin: 2px 0 14px; padding: 10px 14px; border-radius: var(--r-md);
    border: 1px solid transparent; background: var(--glass-fill), var(--edge-soft); font-size: var(--fs-md, 15px); line-height: 1.45; color: var(--ink); }
  .nowbar .nb-t { flex: 1; min-width: 0; }
  .nowbar .nb-dot { --st: var(--nb, var(--codex)); flex: 0 0 auto; width: 9px; height: 9px; border-radius: 50%; background: var(--nb, var(--codex)); box-shadow: 0 0 0 4px color-mix(in srgb, var(--nb, var(--codex)) 18%, transparent); }
  .nowbar.nb-work { --nb: var(--codex); }
  .nowbar.nb-work .nb-dot { animation: pill-pulse 1.8s ease-in-out infinite; }
  .nowbar.nb-cool { --nb: var(--accent); }
  .nowbar.nb-done { --nb: var(--success); }
  .nowbar.nb-end { --nb: var(--fg-2); }
  .nowbar.nb-need { --nb: var(--warning); border-color: color-mix(in oklab, var(--warning) 45%, transparent); background: linear-gradient(90deg, color-mix(in oklab, var(--warning) 12%, transparent), color-mix(in oklab, var(--warning) 3%, transparent)); }
  .nowbar .nb-go { flex: 0 0 auto; font: inherit; font-size: var(--fs-sm, 13px); font-weight: 600; cursor: pointer; padding: 6px 14px; border-radius: 10px; color: var(--bg);
    border: 0; background: linear-gradient(180deg, var(--warning), var(--warning)); transition: transform var(--dur) var(--ease), box-shadow var(--dur) var(--ease); }
  .nowbar.nb-cool .nb-go { color: var(--on-accent); background: linear-gradient(180deg, var(--accent), var(--accent)); }
  .nowbar .nb-go:hover { transform: translateY(-1px); box-shadow: 0 8px 20px -8px var(--nb); }
  .nowbar .nb-go:focus-visible { outline: 2px solid var(--nb); outline-offset: 2px; }
  body.still .nowbar .nb-dot { animation: none; }
  @media (max-width: 600px) { .nowbar { flex-wrap: wrap; } .nowbar .nb-go { width: 100%; } }
`;
