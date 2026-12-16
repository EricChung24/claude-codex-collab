// ── 共用外觀：科技感深色主題、兩位 AI 的動態標誌、中間的能量光束 ─────────
// 啟動頁和儀表板都用這一份，風格才會一致。
//
// 設計想法（都是原創圖形，沒有用到任何公司的 logo）：
//   - Claude 這一側是「暖色恆星核心」：杏橘色的發光球，外面兩圈慢慢轉的刻度環，一顆小衛星繞著跑
//   - Codex 這一側是「冷色離子晶格」：藍紫色的六角形，裡面是點陣和一條掃描線
//   - 中間一道光束：粒子從交棒的一方流向正在工作的一方，誰在做事一眼就看得出來
//   - 工作中轉得快、亮；等待時轉得慢、暗
//   - 動態可以關（右上角按鈕，或系統設定「減少動態效果」），關了就全部靜止
//
// 注意：這些字串會被塞進 String.raw 的頁面樣板，裡面不能出現反引號和 ${。

export const FONT_UI = `"Segoe UI Variable Text", "Segoe UI", "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif`;
// Bahnschrift 是 Windows 內建的 DIN 風格字體，數字和標題用它最有儀表感
export const FONT_DISPLAY = `"Bahnschrift", "DIN Alternate", "Segoe UI Variable Display", "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif`;
export const FONT_MONO = `"Cascadia Code", "Cascadia Mono", Consolas, ui-monospace, "Noto Sans Mono CJK TC", monospace`;

export const THEME_CSS = `
  :root, :root[data-x] {
    color-scheme: dark;
    --bg: #070b17; --bg2: #0b1222; --card: rgba(15, 23, 43, .74); --card-solid: #0f172b;
    --ink: #e6ecff; --muted: #8a97b8; --line: #1f2b47; --line2: #2b3a5e;
    --claude: #ff9a5a; --claude-hi: #ffd08a; --claude-soft: rgba(255, 154, 90, .10);
    --codex: #5b8cff; --codex-hi: #6ee7ff; --codex-violet: #9a6bff; --codex-soft: rgba(91, 140, 255, .12);
    --plan: #9a6bff; --code: #4fd1ff; --review: #ffc857; --ok: #3ee6a6; --bad: #ff5d6c; --stop: #ff3b5c;
    --on-bright: #050a16;
  }
  html { background: var(--bg); }
  body { background: var(--bg); color: var(--ink); font-family: ${FONT_UI}; }
  /* 背景：兩側的暖光和冷光，加上一張慢慢漂移的網格 */
  body::before { content: ""; position: fixed; inset: 0; z-index: -2; pointer-events: none;
    background:
      radial-gradient(60vmax 50vmax at -8% 8%, rgba(255, 140, 70, .16), transparent 60%),
      radial-gradient(60vmax 50vmax at 108% 12%, rgba(91, 120, 255, .18), transparent 60%),
      radial-gradient(80vmax 60vmax at 50% 120%, rgba(110, 231, 255, .07), transparent 60%),
      var(--bg); }
  body::after { content: ""; position: fixed; inset: -40px; z-index: -1; pointer-events: none; opacity: .55;
    background-image: linear-gradient(rgba(120, 150, 220, .07) 1px, transparent 1px), linear-gradient(90deg, rgba(120, 150, 220, .07) 1px, transparent 1px);
    background-size: 40px 40px;
    -webkit-mask-image: radial-gradient(ellipse 80% 70% at 50% 30%, #000 30%, transparent 80%);
            mask-image: radial-gradient(ellipse 80% 70% at 50% 30%, #000 30%, transparent 80%);
    animation: gridDrift 28s linear infinite; }
  @keyframes gridDrift { to { transform: translate(40px, 40px); } }
  ::selection { background: rgba(110, 231, 255, .3); }
  :focus-visible { outline: 2px solid var(--codex-hi); outline-offset: 2px; }

  .brand { font-family: ${FONT_DISPLAY}; font-weight: 600; letter-spacing: .01em; }
  .brand .c1 { color: var(--claude); text-shadow: 0 0 18px rgba(255, 154, 90, .45); }
  .brand .c2 { color: var(--codex); text-shadow: 0 0 18px rgba(91, 140, 255, .5); }
  .brand .x { color: var(--muted); font-weight: 300; margin: 0 .2em; }

  /* ── 下拉選單（取代一排按鈕）── */
  .sel { position: relative; display: inline-flex; min-width: 0; }
  .sel.block { display: flex; width: 100%; }
  .sel select { -webkit-appearance: none; appearance: none; width: 100%; font: inherit; color: var(--ink); cursor: pointer;
    padding: 9px 38px 9px 12px; border-radius: 10px; border: 1px solid var(--line2);
    background: linear-gradient(180deg, rgba(30, 44, 78, .7), rgba(14, 22, 42, .85)); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .04);
    transition: border-color .2s, box-shadow .2s; }
  .sel select:hover { border-color: #3d5287; }
  .sel select:focus { outline: none; border-color: var(--codex-hi); box-shadow: 0 0 0 3px rgba(110, 231, 255, .18), inset 0 1px 0 rgba(255, 255, 255, .04); }
  .sel select option, .sel select optgroup { background: var(--card-solid); color: var(--ink); }
  .sel::after { content: ""; position: absolute; right: 14px; top: 50%; width: 7px; height: 7px; margin-top: -6px; pointer-events: none;
    border-right: 2px solid var(--codex-hi); border-bottom: 2px solid var(--codex-hi); transform: rotate(45deg); transition: transform .2s; }
  .sel:focus-within::after { transform: rotate(225deg) translate(-3px, -3px); }
  .sel.claude select:focus { border-color: var(--claude); box-shadow: 0 0 0 3px rgba(255, 154, 90, .2); }
  .sel.claude::after { border-color: var(--claude); }

  /* ── 兩位 AI 的標誌 ── */
  .emb { display: block; width: 100%; height: 100%; overflow: visible; }
  .emb .spin, .emb .orbit { transform-box: view-box; transform-origin: 60px 60px; }
  .emb .r1 { animation: spin 60s linear infinite; }
  .emb .r2 { animation: spin 26s linear infinite reverse; }
  .emb .orbit { animation: spin 9s linear infinite; }
  .emb .core { transform-box: view-box; transform-origin: 60px 60px; animation: corePulse 4.5s ease-in-out infinite; }
  .emb .halo { transform-box: view-box; transform-origin: 60px 60px; animation: halo 4.5s ease-in-out infinite; opacity: .35; }
  .emb .scan { animation: scan 6s cubic-bezier(.45, 0, .55, 1) infinite; }
  .emb .dots circle { animation: twinkle 3.2s ease-in-out infinite; }
  .emb .dots circle:nth-child(3n) { animation-delay: -1.1s; } .emb .dots circle:nth-child(3n+1) { animation-delay: -2.2s; }
  .emb .dots circle:nth-child(4n) { animation-duration: 2.3s; }
  .emb .flare { stroke-dasharray: 10 200; animation: flare 3.6s ease-in-out infinite; }
  .emb .flare.f2 { animation-delay: -1.2s; } .emb .flare.f3 { animation-delay: -2.4s; }
  .is-hot .emb .r1 { animation-duration: 9s; } .is-hot .emb .r2 { animation-duration: 3.8s; }
  .is-hot .emb .orbit { animation-duration: 2.2s; }
  .is-hot .emb .core { animation-duration: 1.3s; } .is-hot .emb .halo { animation-duration: 1.3s; opacity: .8; }
  .is-hot .emb .scan { animation-duration: 1.6s; }
  .is-hot .emb .dots circle { animation-duration: .9s; }
  .is-hot .emb .flare { animation-duration: 1.2s; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes corePulse { 50% { transform: scale(1.07); } }
  @keyframes halo { 0%, 100% { transform: scale(.92); } 50% { transform: scale(1.14); } }
  @keyframes scan { 0% { transform: translateY(0); opacity: 0; } 12% { opacity: .9; } 88% { opacity: .9; } 100% { transform: translateY(66px); opacity: 0; } }
  @keyframes twinkle { 50% { opacity: .25; } }
  @keyframes flare { 0% { stroke-dashoffset: 0; opacity: 0; } 30% { opacity: 1; } 100% { stroke-dashoffset: -150; opacity: 0; } }

  /* ── 光束 ── */
  .beam { position: relative; width: 100%; height: 64px; }
  .beam canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }

  body.still *, body.still *::before, body.still *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
`;

export const EMBLEM_CLAUDE = `<svg class="emb emb-claude" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <radialGradient id="cl-core" cx="44%" cy="40%" r="62%"><stop offset="0" stop-color="#fff6dc"/><stop offset=".32" stop-color="#ffd08a"/><stop offset=".7" stop-color="#ff8a4c"/><stop offset="1" stop-color="#c2412a"/></radialGradient>
    <radialGradient id="cl-halo"><stop offset="0" stop-color="#ff9a5a" stop-opacity=".9"/><stop offset="1" stop-color="#ff9a5a" stop-opacity="0"/></radialGradient>
  </defs>
  <circle class="halo" cx="60" cy="60" r="46" fill="url(#cl-halo)"/>
  <g class="spin r1"><circle cx="60" cy="60" r="54" fill="none" stroke="#ffb36b" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="1.5 5.5"/>
    <path d="M60 4v7M60 109v7M4 60h7M109 60h7" stroke="#ffd08a" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>
  <g class="spin r2"><circle cx="60" cy="60" r="43" fill="none" stroke="#ff9a5a" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="54 14 8 14 30 150"/></g>
  <circle class="flare" cx="60" cy="60" r="33" fill="none" stroke="#ffe0a3" stroke-width="2" stroke-linecap="round"/>
  <circle class="flare f2" cx="60" cy="60" r="36" fill="none" stroke="#ffb36b" stroke-width="1.4" stroke-linecap="round"/>
  <circle class="flare f3" cx="60" cy="60" r="30" fill="none" stroke="#fff0c9" stroke-width="1.2" stroke-linecap="round"/>
  <circle class="core" cx="60" cy="60" r="24" fill="url(#cl-core)"/>
  <circle cx="52" cy="52" r="7" fill="#fffaf0" opacity=".35"/>
  <g class="orbit"><circle cx="60" cy="11" r="3.4" fill="#ffe7b5"/><circle cx="60" cy="11" r="7" fill="#ffb36b" opacity=".25"/></g>
</svg>`;

/** Codex 的六角晶格：點陣先算好（只放在六角形裡面的點） */
function codexDots() {
  const out = [];
  for (let y = 34; y <= 86; y += 8) {
    for (let x = 36; x <= 84; x += 8) {
      const dx = Math.abs(x - 60), dy = Math.abs(y - 60);
      if (dy <= 30 && dx <= 26 && dx * 0.577 + dy <= 31) out.push(`<circle cx="${x}" cy="${y}" r="1.4"/>`);
    }
  }
  return out.join("");
}

export const EMBLEM_CODEX = `<svg class="emb emb-codex" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <linearGradient id="cx-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6ee7ff"/><stop offset=".55" stop-color="#5b8cff"/><stop offset="1" stop-color="#9a6bff"/></linearGradient>
    <radialGradient id="cx-halo"><stop offset="0" stop-color="#5b8cff" stop-opacity=".9"/><stop offset="1" stop-color="#5b8cff" stop-opacity="0"/></radialGradient>
    <linearGradient id="cx-scan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ee7ff" stop-opacity="0"/><stop offset=".8" stop-color="#6ee7ff" stop-opacity=".55"/><stop offset="1" stop-color="#e6fbff" stop-opacity=".95"/></linearGradient>
    <clipPath id="cx-clip"><polygon points="60,27 88.6,43.5 88.6,76.5 60,93 31.4,76.5 31.4,43.5"/></clipPath>
  </defs>
  <circle class="halo" cx="60" cy="60" r="46" fill="url(#cx-halo)"/>
  <g class="spin r1"><circle cx="60" cy="60" r="54" fill="none" stroke="#6ee7ff" stroke-opacity=".4" stroke-width="1.2" stroke-dasharray="10 4 2 4"/></g>
  <g class="spin r2"><polygon points="60,15 98.97,37.5 98.97,82.5 60,105 21.03,82.5 21.03,37.5" fill="none" stroke="url(#cx-g)" stroke-width="2" stroke-dasharray="30 10" stroke-linejoin="round"/></g>
  <g clip-path="url(#cx-clip)">
    <rect x="28" y="24" width="64" height="72" fill="#0a1530"/>
    <g class="dots" fill="#8fdcff">${codexDots()}</g>
    <rect class="scan" x="28" y="21" width="64" height="12" fill="url(#cx-scan)"/>
  </g>
  <polygon points="60,27 88.6,43.5 88.6,76.5 60,93 31.4,76.5 31.4,43.5" fill="none" stroke="url(#cx-g)" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M53 51l-9 9 9 9M67 51l9 9-9 9" fill="none" stroke="#e6f7ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <g class="orbit"><rect x="57" y="3" width="6" height="6" rx="1" fill="#6ee7ff" transform="rotate(45 60 6)"/></g>
</svg>`;

/**
 * 光束動畫（純 canvas，沒有外部套件）。
 * startBeam(canvas, getDir, isOn)：getDir() 回傳 1＝往右流、-1＝往左流、0＝兩邊慢慢飄
 */
export const BEAM_JS = `
function startBeam(canvas, getDir, isOn) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const parts = [];
  let w = 0, h = 0, dpr = 1, last = 0, stillKey = "";
  const warm = [255, 154, 90], cool = [91, 140, 255], ice = [110, 231, 255];
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a.toFixed(3) + ")"; }
  function spawn(dir) {
    const hot = dir !== 0;
    const d = hot ? dir : (Math.random() < 0.5 ? 1 : -1);
    parts.push({ x: d > 0 ? -4 : w + 4, y: h / 2 + (Math.random() - 0.5) * h * (hot ? 0.34 : 0.6), d: d,
      v: (hot ? 120 + Math.random() * 160 : 18 + Math.random() * 26), r: hot ? 1 + Math.random() * 1.8 : 0.8 + Math.random(),
      ph: Math.random() * 6.28, amp: hot ? 3 + Math.random() * 6 : 6 + Math.random() * 10, life: 1 });
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (!w || canvas.width !== Math.round(canvas.getBoundingClientRect().width * dpr)) size();
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t;
    const dir = getDir();
    const on = isOn();
    // 動態關掉時只畫一次靜止的樣子，不一直重畫（省電）
    const key = on ? "" : dir + "|" + w + "|" + h;
    if (key && key === stillKey) return;
    stillKey = key;
    ctx.clearRect(0, 0, w, h);
    const mid = h / 2;
    // 底下那條光軌
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, rgba(warm, dir === 0 ? 0.35 : 0.7));
    g.addColorStop(0.5, rgba(ice, dir === 0 ? 0.18 : 0.45));
    g.addColorStop(1, rgba(cool, dir === 0 ? 0.35 : 0.7));
    ctx.strokeStyle = g; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(w, mid); ctx.stroke();
    if (dir !== 0) {
      ctx.globalCompositeOperation = "lighter";
      const pulse = 0.5 + 0.5 * Math.sin(t / 180);
      const glow = ctx.createLinearGradient(0, 0, w, 0);
      const c = dir > 0 ? cool : warm;
      glow.addColorStop(dir > 0 ? 0 : 1, rgba(c, 0));
      glow.addColorStop(dir > 0 ? 1 : 0, rgba(c, 0.22 + 0.12 * pulse));
      ctx.fillStyle = glow; ctx.fillRect(0, mid - 10, w, 20);
      ctx.globalCompositeOperation = "source-over";
    }
    if (!on) { parts.length = 0; return; }
    const want = dir === 0 ? 14 : Math.max(26, Math.round(w / 7));
    if (parts.length < want && Math.random() < (dir === 0 ? 0.08 : 0.9)) spawn(dir);
    if (dir !== 0 && parts.length < want && Math.random() < 0.6) spawn(dir);
    ctx.globalCompositeOperation = "lighter";
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.d * p.v * dt; p.ph += dt * 3;
      const y = p.y + Math.sin(p.ph) * p.amp * 0.3 + (mid - p.y) * (dir === 0 ? 0 : Math.min(1, (p.d > 0 ? p.x : w - p.x) / w) * 0.85);
      const k = Math.min(1, Math.max(0, p.x / w));
      const col = k < 0.5 ? mix(warm, ice, k * 2) : mix(ice, cool, (k - 0.5) * 2);
      const tail = dir === 0 ? 0 : Math.min(26, p.v * 0.09);
      if (tail) {
        const tg = ctx.createLinearGradient(p.x - p.d * tail, y, p.x, y);
        tg.addColorStop(0, rgba(col, 0)); tg.addColorStop(1, rgba(col, 0.9));
        ctx.strokeStyle = tg; ctx.lineWidth = p.r * 1.4;
        ctx.beginPath(); ctx.moveTo(p.x - p.d * tail, y); ctx.lineTo(p.x, y); ctx.stroke();
      }
      ctx.fillStyle = rgba(col, dir === 0 ? 0.5 : 0.95);
      ctx.beginPath(); ctx.arc(p.x, y, p.r, 0, 6.283); ctx.fill();
      if (p.x < -30 || p.x > w + 30) parts.splice(i, 1);
    }
    ctx.globalCompositeOperation = "source-over";
  }
  window.addEventListener("resize", size);
  size();
  requestAnimationFrame(frame);
}
`;
