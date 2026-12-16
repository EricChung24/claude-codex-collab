// ── 共用外觀：科技感深色主題、兩位 AI 的動態標誌、中間的能量光束 ─────────
// 啟動頁和儀表板都用這一份，風格才會一致。
//
// 設計想法（都是原創圖形，沒有用到任何公司的 logo）：
//   - Claude 這一側是橘色小章魚：圓頭、大眼睛、腮紅，六條觸手會晃
//   - Codex 這一側是藍紫色小雲朵：軟綿綿、會眨眼，旁邊有小星星閃
//   - 子代理是它們的迷你版（MINI_CLAUDE、MINI_CODEX），分裂出去、做完再飛回身體裡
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

  /* ── 兩位 AI 的角色：Claude 小章魚、Codex 小雲朵（原創） ── */
  .emb { display: block; width: 100%; height: 100%; overflow: visible; }
  .emb .spin, .emb .orbit, .emb .halo { transform-box: view-box; transform-origin: 60px 60px; }
  .emb .r1 { animation: spin 60s linear infinite; }
  .emb .orbit { animation: spin 9s linear infinite; }
  .emb .halo { animation: halo 4.5s ease-in-out infinite; opacity: .3; }
  .emb .bob, .mini-ag .bob { animation: bob 2.8s ease-in-out infinite; }
  .emb .eyes, .mini-ag .eyes { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
  .emb .arm { transform-box: fill-box; transform-origin: 50% 0; animation: wiggle 2.4s ease-in-out infinite; }
  .emb .arm.a1, .emb .arm.a4 { animation-delay: -.6s; } .emb .arm.a2, .emb .arm.a5 { animation-delay: -1.2s; } .emb .arm.a3 { animation-delay: -1.8s; }
  .emb .arm.a3, .emb .arm.a4, .emb .arm.a5 { animation-name: wiggleR; }
  .emb .puffs circle { transform-box: fill-box; transform-origin: center; animation: puff 3.4s ease-in-out infinite; }
  .emb .puffs .p2 { animation-delay: -1.1s; } .emb .puffs .p3 { animation-delay: -2.2s; }
  .emb .tw { transform-box: fill-box; transform-origin: center; animation: twinkle 2.6s ease-in-out infinite; }
  .emb .tw.t2 { animation-delay: -.9s; } .emb .tw.t3 { animation-delay: -1.7s; }
  .is-hot .emb .bob { animation-duration: 1s; } .is-hot .emb .arm { animation-duration: .8s; }
  .is-hot .emb .puffs circle { animation-duration: 1.2s; } .is-hot .emb .tw { animation-duration: .9s; }
  .is-hot .emb .halo { animation-duration: 1.3s; opacity: .75; } .is-hot .emb .orbit { animation-duration: 2.2s; }
  .is-hot .emb .r1 { animation-duration: 12s; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes halo { 0%, 100% { transform: scale(.92); } 50% { transform: scale(1.12); } }
  @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
  @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
  @keyframes wiggle { 0%, 100% { transform: rotate(-7deg); } 50% { transform: rotate(8deg); } }
  @keyframes wiggleR { 0%, 100% { transform: rotate(7deg); } 50% { transform: rotate(-8deg); } }
  @keyframes puff { 50% { transform: scale(1.05); } }
  @keyframes twinkle { 0%, 100% { opacity: .2; transform: scale(.6); } 50% { opacity: 1; transform: scale(1.1); } }

  /* ── 光束 ── */
  .beam { position: relative; width: 100%; height: 64px; }
  .beam canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }

  body.still *, body.still *::before, body.still *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
`;

/** 小章魚的觸手：六條，左右交錯捲起來，每條自己晃 */
function octoArms() {
  const xs = [36, 45, 54, 66, 75, 84];
  return xs
    .map((x, i) => {
      const s = i < 3 ? -1 : 1; // 左邊往左捲、右邊往右捲
      const len = i === 2 || i === 3 ? 22 : 18;
      const d = `M${x} 70 C${x + s * 2} ${70 + len * 0.45} ${x - s * 6} ${70 + len * 0.7} ${x + s * 1} ${70 + len} C${x + s * 5} ${73 + len} ${x + s * 9} ${69 + len} ${x + s * 6} ${66 + len}`;
      return `<path class="arm a${i}" d="${d}"/>`;
    })
    .join("");
}

// Claude 這一側：原創的橘色小章魚（圓頭、大眼睛、腮紅、六條會晃的觸手）
export const EMBLEM_CLAUDE = `<svg class="emb emb-claude" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <radialGradient id="oc-head" cx="40%" cy="32%" r="75%"><stop offset="0" stop-color="#ffd2a6"/><stop offset=".45" stop-color="#ff9a5a"/><stop offset="1" stop-color="#e0542c"/></radialGradient>
    <linearGradient id="oc-arm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a4c"/><stop offset="1" stop-color="#ffb67e"/></linearGradient>
    <radialGradient id="oc-halo"><stop offset="0" stop-color="#ff9a5a" stop-opacity=".75"/><stop offset="1" stop-color="#ff9a5a" stop-opacity="0"/></radialGradient>
  </defs>
  <circle class="halo" cx="60" cy="62" r="50" fill="url(#oc-halo)"/>
  <g class="spin r1"><circle cx="60" cy="60" r="56" fill="none" stroke="#ffb36b" stroke-opacity=".35" stroke-width="1.1" stroke-dasharray="1.5 6"/></g>
  <g class="bob">
    <g class="arms" fill="none" stroke="url(#oc-arm)" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round">${octoArms()}</g>
    <path class="head" d="M60 20C83 20 94 37 93 55C92 70 80 76 60 76C40 76 28 70 27 55C26 37 37 20 60 20Z" fill="url(#oc-head)"/>
    <ellipse cx="47" cy="33" rx="10" ry="6" fill="#fff6ea" opacity=".45" transform="rotate(-24 47 33)"/>
    <circle cx="74" cy="31" r="2.6" fill="#ffd2a6" opacity=".7"/><circle cx="81" cy="38" r="1.8" fill="#ffd2a6" opacity=".6"/>
    <g class="eyes">
      <ellipse cx="48" cy="52" rx="6.4" ry="7.4" fill="#fffaf3"/><ellipse cx="72" cy="52" rx="6.4" ry="7.4" fill="#fffaf3"/>
      <circle class="pupil" cx="49" cy="53.5" r="4" fill="#2b140a"/><circle class="pupil" cx="73" cy="53.5" r="4" fill="#2b140a"/>
      <circle cx="50.6" cy="51.6" r="1.5" fill="#fff"/><circle cx="74.6" cy="51.6" r="1.5" fill="#fff"/>
    </g>
    <ellipse cx="39" cy="63" rx="5" ry="3" fill="#ff5d7a" opacity=".45"/><ellipse cx="81" cy="63" rx="5" ry="3" fill="#ff5d7a" opacity=".45"/>
    <path class="mouth" d="M55.5 63.5q4.5 4.5 9 0" fill="none" stroke="#7a2a12" stroke-width="2" stroke-linecap="round"/>
  </g>
  <g class="orbit"><circle cx="60" cy="8" r="2.8" fill="#ffe7b5"/><circle cx="60" cy="8" r="6" fill="#ffb36b" opacity=".25"/></g>
</svg>`;

// Codex 這一側：原創的藍紫色小雲朵（軟綿綿的雲、大眼睛、腮紅，旁邊有小星星閃）
export const EMBLEM_CODEX = `<svg class="emb emb-codex" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <linearGradient id="cd-body" gradientUnits="userSpaceOnUse" x1="0" y1="26" x2="0" y2="90"><stop offset="0" stop-color="#f2f8ff"/><stop offset=".55" stop-color="#b9d3ff"/><stop offset="1" stop-color="#8f9cff"/></linearGradient>
    <radialGradient id="cd-halo"><stop offset="0" stop-color="#5b8cff" stop-opacity=".8"/><stop offset="1" stop-color="#5b8cff" stop-opacity="0"/></radialGradient>
  </defs>
  <circle class="halo" cx="60" cy="62" r="50" fill="url(#cd-halo)"/>
  <g class="spin r1"><circle cx="60" cy="60" r="56" fill="none" stroke="#6ee7ff" stroke-opacity=".35" stroke-width="1.1" stroke-dasharray="10 5 2 5"/></g>
  <g class="bob">
    <g class="rim" fill="#6ee7ff" opacity=".35">
      <circle cx="38" cy="66" r="19"/><circle cx="57" cy="49" r="24"/><circle cx="80" cy="58" r="20"/><rect x="21" y="60" width="78" height="30" rx="15"/>
    </g>
    <g class="puffs" fill="url(#cd-body)">
      <circle class="p1" cx="38" cy="66" r="17"/><circle class="p2" cx="57" cy="49" r="22"/><circle class="p3" cx="80" cy="58" r="18"/>
      <rect x="23" y="62" width="74" height="26" rx="13"/>
    </g>
    <ellipse cx="50" cy="38" rx="8" ry="4.5" fill="#fff" opacity=".7" transform="rotate(-18 50 38)"/>
    <g class="eyes">
      <ellipse cx="50" cy="66" rx="4.6" ry="5.6" fill="#1b2350"/><ellipse cx="70" cy="66" rx="4.6" ry="5.6" fill="#1b2350"/>
      <circle cx="51.6" cy="64" r="1.6" fill="#fff"/><circle cx="71.6" cy="64" r="1.6" fill="#fff"/>
    </g>
    <ellipse cx="41" cy="74" rx="4.6" ry="2.8" fill="#ff7fb0" opacity=".5"/><ellipse cx="79" cy="74" rx="4.6" ry="2.8" fill="#ff7fb0" opacity=".5"/>
    <path class="mouth" d="M56.5 74q3.5 3.4 7 0" fill="none" stroke="#1b2350" stroke-width="2" stroke-linecap="round"/>
  </g>
  <g class="twinkles" fill="#bff3ff">
    <path class="tw t1" d="M97 30l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z"/>
    <path class="tw t2" d="M20 36l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z"/>
    <path class="tw t3" d="M101 86l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/>
  </g>
</svg>`;

// 子代理用的迷你版（沒有光環，給分裂動畫用）
export const MINI_CLAUDE = `<svg class="mini-ag mini-claude" viewBox="22 14 76 96" aria-hidden="true"><g class="bob"><g fill="none" stroke="#ff9a5a" stroke-width="7.5" stroke-linecap="round">${octoArms()}</g><path d="M60 20C83 20 94 37 93 55C92 70 80 76 60 76C40 76 28 70 27 55C26 37 37 20 60 20Z" fill="#ff9a5a"/><ellipse cx="47" cy="33" rx="10" ry="6" fill="#fff6ea" opacity=".45" transform="rotate(-24 47 33)"/><g class="eyes"><ellipse cx="48" cy="52" rx="6.4" ry="7.4" fill="#fffaf3"/><ellipse cx="72" cy="52" rx="6.4" ry="7.4" fill="#fffaf3"/><circle cx="49" cy="53.5" r="4" fill="#2b140a"/><circle cx="73" cy="53.5" r="4" fill="#2b140a"/></g><ellipse cx="39" cy="63" rx="5" ry="3" fill="#ff5d7a" opacity=".5"/><ellipse cx="81" cy="63" rx="5" ry="3" fill="#ff5d7a" opacity=".5"/><path d="M55.5 63.5q4.5 4.5 9 0" fill="none" stroke="#7a2a12" stroke-width="2.4" stroke-linecap="round"/></g></svg>`;
export const MINI_CODEX = `<svg class="mini-ag mini-codex" viewBox="16 22 90 72" aria-hidden="true"><g class="bob"><g fill="#cfe0ff"><circle cx="38" cy="66" r="17"/><circle cx="57" cy="49" r="22"/><circle cx="80" cy="58" r="18"/><rect x="23" y="62" width="74" height="26" rx="13"/></g><g class="eyes"><ellipse cx="50" cy="66" rx="4.6" ry="5.6" fill="#1b2350"/><ellipse cx="70" cy="66" rx="4.6" ry="5.6" fill="#1b2350"/></g><ellipse cx="41" cy="74" rx="4.6" ry="2.8" fill="#ff7fb0" opacity=".55"/><ellipse cx="79" cy="74" rx="4.6" ry="2.8" fill="#ff7fb0" opacity=".55"/><path d="M56.5 74q3.5 3.4 7 0" fill="none" stroke="#1b2350" stroke-width="2.4" stroke-linecap="round"/></g></svg>`;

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

// 依階段變化的粒子特效（整頁背景一層、不擋滑鼠）。自己寫的 2D canvas，參考深色背景＋即時粒子流場的氛圍。
// 規劃：思緒流場＋連成星座；實作：從實作者身上噴出的程式碼小方塊；審查：掃描線掃過、亮起綠點；
// 修正：琥珀色小火花；網站測試：雷達波；冷卻：雪花；沒額度：Zzz 泡泡；規格書：問號泡泡；
// 階段成果：金色亮片；通過：彩帶煙火；出錯：紅色雜訊。動態關掉（或系統要求減少動態）時完全不畫。
export const PHASE_FX_JS = `
function startPhaseFx(canvas, getPhase, isOn) {
  const ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) return { burst: function () {} };
  const P = [];
  let W = 0, H = 0, dpr = 1, last = 0, cleared = false, scanX = -1, kindNow = "", t0 = 0;
  const COL = { Claude: [255, 154, 90], Codex: [110, 150, 255], cyan: [110, 231, 255], green: [74, 222, 128], amber: [255, 196, 87], red: [255, 92, 92], ice: [200, 236, 255], gold: [255, 214, 110], pink: [255, 127, 176], white: [255, 255, 255] };
  const MAX = 160;
  function size() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")"; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function centerOf(r) { return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r } : { x: W / 2, y: H * 0.3, r: null }; }
  function add(p) { if (P.length < MAX) P.push(Object.assign({ age: 0, life: 2, vx: 0, vy: 0, s: 2, a: 1, shape: "dot", spin: 0, rot: 0 }, p)); }
  // 一次性的爆發：通過時的彩帶、出錯時的雜訊
  function burst(kind, at) {
    if (!isOn()) return;
    const c = at || { x: W / 2, y: H * 0.35 };
    if (kind === "confetti") {
      const cols = [COL.Claude, COL.Codex, COL.cyan, COL.gold, COL.pink, COL.green];
      for (let i = 0; i < 90; i++) {
        const ang = rnd(-Math.PI, 0), sp = rnd(220, 620);
        add({ x: c.x, y: c.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 520, drag: 1.6, life: rnd(1.6, 2.8), s: rnd(3, 6), c: cols[i % cols.length], shape: "rect", spin: rnd(-12, 12) });
      }
    } else if (kind === "pop") {
      for (let i = 0; i < 26; i++) { const ang = rnd(0, 6.283), sp = rnd(60, 220); add({ x: c.x, y: c.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, drag: 2.4, life: rnd(.5, 1), s: rnd(1.5, 3), c: COL.white }); }
    } else if (kind === "error") {
      for (let i = 0; i < 40; i++) add({ x: rnd(0, W), y: rnd(0, H * 0.6), vx: rnd(-30, 30), vy: rnd(40, 140), life: rnd(.6, 1.4), s: rnd(2, 10), h: rnd(1, 2.5), c: COL.red, shape: "glitch" });
    }
  }
  function emit(ph, dt) {
    const kind = ph.kind;
    const src = centerOf(ph.from), dst = centerOf(ph.to);
    const aiC = COL[ph.ai] || COL.cyan;
    const rate = function (n) { return Math.random() < n * dt; };
    if (kind === "plan") {
      if (rate(22)) add({ x: src.x + rnd(-90, 90), y: src.y + rnd(-60, 60), life: rnd(3, 5), s: rnd(1.2, 2.6), c: aiC, flow: 1, link: 1 });
    } else if (kind === "code" || kind === "fix") {
      const c = kind === "fix" ? COL.amber : aiC;
      if (rate(kind === "fix" ? 26 : 34)) {
        const ang = rnd(-2.7, -0.45), sp = rnd(90, 240);
        add({ x: src.x + rnd(-40, 40), y: src.y + rnd(-30, 20), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 60, drag: 0.6, life: rnd(1.4, 2.6), s: rnd(2.5, 4.5), c: Math.random() < 0.25 ? COL.cyan : c, shape: kind === "fix" ? "spark" : "bit", spin: rnd(-4, 4) });
      }
      if (ph.workers && rate(ph.workers * 4)) add({ x: src.x + rnd(-120, 120), y: src.y + rnd(30, 70), vy: rnd(-40, -10), life: 1.6, s: 1.6, c: COL.pink });
    } else if (kind === "review") {
      if (scanX < 0) scanX = 0;
      if (rate(18)) add({ x: rnd(0, W), y: rnd(H * 0.12, H * 0.9), life: rnd(1.5, 3), s: rnd(1, 2.2), c: COL.green, wait: 1 });
    } else if (kind === "site") {
      if (rate(1.1)) add({ x: src.x, y: src.y, life: 2.4, s: 6, c: COL.cyan, shape: "ring", grow: 260 });
      if (rate(10)) add({ x: src.x + rnd(-260, 260), y: src.y + rnd(-160, 160), life: 1.2, s: 1.6, c: COL.cyan });
    } else if (kind === "paused") {
      if (rate(9)) add({ x: rnd(0, W), y: -10, vx: rnd(-12, 12), vy: rnd(18, 42), life: rnd(8, 14), s: rnd(1.5, 3.6), c: COL.ice, shape: "flake", sway: rnd(0.5, 1.5), spin: rnd(-1, 1) });
    } else if (kind === "quota") {
      if (rate(1.6)) add({ x: src.x + rnd(-20, 30), y: src.y - 20, vx: rnd(8, 20), vy: rnd(-34, -18), life: 3.2, s: rnd(12, 18), c: COL.ice, shape: "z", sway: 1 });
    } else if (kind === "clarify") {
      if (rate(2.2)) add({ x: rnd(W * 0.15, W * 0.85), y: H + 10, vy: rnd(-60, -30), life: rnd(5, 8), s: rnd(14, 22), c: Math.random() < 0.5 ? COL.Claude : COL.Codex, shape: "q", sway: rnd(0.6, 1.4) });
    } else if (kind === "milestone") {
      if (rate(14)) add({ x: rnd(0, W), y: -6, vy: rnd(30, 70), life: rnd(5, 8), s: rnd(1.5, 3), c: COL.gold, shape: "star", sway: rnd(0.3, 1), spin: rnd(-2, 2) });
    } else if (kind === "idle") {
      if (rate(1.2)) add({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-6, 6), vy: rnd(-8, -2), life: rnd(6, 10), s: rnd(0.8, 1.6), c: COL.cyan, a: 0.5 });
    }
    // 交棒時：一串光點從一邊飛到另一邊
    if (ph.handoff && ph.to) {
      for (let i = 0; i < 16; i++) add({ x: src.x, y: src.y, tx: dst.x, ty: dst.y, life: rnd(.7, 1.1), s: rnd(1.5, 3), c: aiC, seek: 1, delay: i * 0.03 });
    }
  }
  function flowAngle(x, y, t) { return Math.sin(x * 0.006 + t * 0.4) * 1.6 + Math.cos(y * 0.008 - t * 0.3) * 1.6; }
  function draw(p) {
    const k = p.age / p.life, fade = k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.6) / 0.4);
    const a = p.a * fade;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.rot) ctx.rotate(p.rot);
    if (p.shape === "rect") { ctx.fillStyle = rgba(p.c, a); ctx.fillRect(-p.s, -p.s * 0.45, p.s * 2, p.s * 0.9); }
    else if (p.shape === "bit") { ctx.strokeStyle = rgba(p.c, a); ctx.lineWidth = 1.3; ctx.strokeRect(-p.s / 2, -p.s / 2, p.s, p.s); }
    else if (p.shape === "spark") { ctx.strokeStyle = rgba(p.c, a); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-p.vx * 0.03, -p.vy * 0.03); ctx.lineTo(0, 0); ctx.stroke(); }
    else if (p.shape === "ring") { ctx.strokeStyle = rgba(p.c, a * 0.6); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, p.s + p.age * p.grow, 0, 6.283); ctx.stroke(); }
    else if (p.shape === "flake") { ctx.strokeStyle = rgba(p.c, a * 0.85); ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { ctx.rotate(1.047); ctx.beginPath(); ctx.moveTo(-p.s, 0); ctx.lineTo(p.s, 0); ctx.stroke(); } }
    else if (p.shape === "z" || p.shape === "q") { ctx.fillStyle = rgba(p.c, a * 0.85); ctx.font = "700 " + p.s.toFixed(0) + "px ui-rounded, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText(p.shape === "z" ? "z" : "?", 0, 0); }
    else if (p.shape === "star") { ctx.fillStyle = rgba(p.c, a); ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.rotate(1.5708); ctx.lineTo(0, -p.s * 2); ctx.lineTo(p.s * 0.45, -p.s * 0.45); } ctx.fill(); }
    else if (p.shape === "glitch") { ctx.fillStyle = rgba(p.c, a * 0.7); ctx.fillRect(-p.s, 0, p.s * 2, p.h); }
    else { ctx.fillStyle = rgba(p.c, a); ctx.beginPath(); ctx.arc(0, 0, p.s, 0, 6.283); ctx.fill(); }
    ctx.restore();
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = 0; return; }
    if (!isOn()) { if (!cleared) { ctx.clearRect(0, 0, W, H); P.length = 0; cleared = true; } last = 0; return; }
    cleared = false;
    if (W !== window.innerWidth || H !== window.innerHeight) size();
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t;
    const ts = t / 1000;
    const ph = getPhase() || { kind: "idle" };
    if (ph.kind !== kindNow) { kindNow = ph.kind; t0 = ts; scanX = -1; }
    emit(ph, dt);
    ph.handoff = false;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    // 審查：一條掃描光從左掃到右，掃過的綠點才亮
    if (kindNow === "review") {
      scanX = ((ts - t0) * 220) % (W + 200) - 100;
      const g = ctx.createLinearGradient(scanX - 80, 0, scanX + 6, 0);
      g.addColorStop(0, "rgba(74,222,128,0)"); g.addColorStop(1, "rgba(74,222,128,.10)");
      ctx.fillStyle = g; ctx.fillRect(scanX - 80, 0, 86, H);
      ctx.fillStyle = "rgba(74,222,128,.35)"; ctx.fillRect(scanX, 0, 1.2, H);
    }
    const links = [];
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      if (p.delay) { p.delay -= dt; if (p.delay > 0) continue; p.delay = 0; }
      p.age += dt;
      if (p.age >= p.life) { P.splice(i, 1); continue; }
      if (p.flow) { const an = flowAngle(p.x, p.y, ts); p.vx += (Math.cos(an) * 40 - p.vx) * dt * 2; p.vy += (Math.sin(an) * 40 - p.vy) * dt * 2; }
      if (p.seek) { const k = Math.min(1, p.age / p.life); const e = k * k * (3 - 2 * k); p.x = p.x + (p.tx - p.x) * Math.min(1, e * 0.25 + dt * 3); p.y = p.y + (p.ty - p.y) * Math.min(1, e * 0.25 + dt * 3) - Math.sin(k * 3.14) * 2; }
      if (p.g) p.vy += p.g * dt;
      if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; }
      if (p.sway) p.x += Math.sin(ts * 2 * p.sway + i) * 12 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.spin) p.rot += p.spin * dt;
      if (p.wait && Math.abs(p.x - scanX) > 60 && p.age < p.life * 0.5) continue;
      if (p.link) links.push(p);
      draw(p);
    }
    // 規劃：靠近的思緒點連成星座
    if (links.length > 1) {
      ctx.lineWidth = 0.7;
      for (let i = 0; i < links.length; i++) for (let j = i + 1; j < links.length && j < i + 8; j++) {
        const a = links[i], b = links[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < 5200) { ctx.strokeStyle = rgba(a.c, 0.22 * (1 - d2 / 5200)); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }
  window.addEventListener("resize", size);
  size();
  requestAnimationFrame(frame);
  return { burst: burst };
}
`;

// 全息玻璃儀表板（原創樣式）：毛玻璃、細細發光的邊、四角括號、淡淡的掃描線和網格。
// 放在各頁樣式的最後面，蓋過原本的卡片外觀；文字對比照舊，動態關掉時不會動。
export const HUD_CSS = `
  :root { --hud: rgba(110, 231, 255, .85); --hud-dim: rgba(110, 231, 255, .18); --glass: linear-gradient(150deg, rgba(26, 40, 74, .58), rgba(9, 14, 30, .5) 60%, rgba(14, 22, 44, .55));
    --corners:
      linear-gradient(var(--hud-c, var(--hud)) 0 0) 0 0 / 16px 1.5px no-repeat, linear-gradient(var(--hud-c, var(--hud)) 0 0) 0 0 / 1.5px 16px no-repeat,
      linear-gradient(var(--hud-c, var(--hud)) 0 0) 100% 0 / 16px 1.5px no-repeat, linear-gradient(var(--hud-c, var(--hud)) 0 0) 100% 0 / 1.5px 16px no-repeat,
      linear-gradient(var(--hud-c, var(--hud)) 0 0) 0 100% / 16px 1.5px no-repeat, linear-gradient(var(--hud-c, var(--hud)) 0 0) 0 100% / 1.5px 16px no-repeat,
      linear-gradient(var(--hud-c, var(--hud)) 0 0) 100% 100% / 16px 1.5px no-repeat, linear-gradient(var(--hud-c, var(--hud)) 0 0) 100% 100% / 1.5px 16px no-repeat; }
  /* 掃描線：很淡，只是質感 */
  html::after { content: ""; position: fixed; inset: 0; z-index: 90; pointer-events: none; opacity: .5;
    background: repeating-linear-gradient(180deg, rgba(255, 255, 255, .018) 0 1px, transparent 1px 3px); mix-blend-mode: overlay; }
  .panel, .card, .agent, .stat {
    background: var(--corners), var(--glass);
    border: 1px solid var(--hud-dim);
    -webkit-backdrop-filter: blur(16px) saturate(150%); backdrop-filter: blur(16px) saturate(150%);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .07), inset 0 0 24px rgba(110, 231, 255, .035), 0 0 0 1px rgba(110, 231, 255, .03), 0 24px 60px -32px rgba(0, 0, 0, .9);
  }
  .panel h2, .card h2 { letter-spacing: .08em; }
  .panel > h2::before { content: ""; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle; border: 1.5px solid var(--hud); transform: rotate(45deg); box-shadow: 0 0 8px var(--hud); }
  .agent.claude { --hud-c: rgba(255, 154, 90, .9); }
  .agent.codex { --hud-c: rgba(110, 200, 255, .9); }
  .agent.claude { border-color: rgba(255, 154, 90, .22); }
  .agent.codex { border-color: rgba(110, 160, 255, .24); }
  .agent.claude.active { background: var(--corners), linear-gradient(115deg, rgba(255, 140, 70, .2), rgba(20, 28, 52, .5) 62%); border-color: rgba(255, 154, 90, .6); box-shadow: 0 0 0 1px rgba(255, 154, 90, .25), 0 0 34px -8px rgba(255, 154, 90, .55), inset 0 0 30px rgba(255, 154, 90, .08); }
  .agent.codex.active { background: var(--corners), linear-gradient(245deg, rgba(91, 120, 255, .24), rgba(20, 28, 52, .5) 62%); border-color: rgba(110, 160, 255, .65); box-shadow: 0 0 0 1px rgba(91, 140, 255, .28), 0 0 34px -8px rgba(91, 140, 255, .6), inset 0 0 30px rgba(91, 140, 255, .09); }
  /* 角色後面的全息底座：柔光圓盤＋一圈虛線刻度 */
  .agent .emb-wrap { border-radius: 50%; background: radial-gradient(circle at 50% 58%, color-mix(in srgb, var(--hud-c, var(--hud)) 16%, transparent), transparent 66%);
    box-shadow: inset 0 0 26px color-mix(in srgb, var(--hud-c, var(--hud)) 14%, transparent), 0 0 0 1px color-mix(in srgb, var(--hud-c, var(--hud)) 22%, transparent);
    outline: 1px dashed color-mix(in srgb, var(--hud-c, var(--hud)) 35%, transparent); outline-offset: 5px; }
  /* 輪數做成環狀儀表 */
  .gauge { --p: 0; position: relative; display: grid; place-items: center; width: 118px; height: 118px; border-radius: 50%;
    background: conic-gradient(from -120deg, var(--claude) 0, var(--codex-hi) calc(var(--p) * 2.4deg), rgba(255, 255, 255, .07) 0 240deg, transparent 0);
    -webkit-mask: radial-gradient(circle, transparent 50px, #000 51px); mask: radial-gradient(circle, transparent 50px, #000 51px); }
  .gauge-wrap { position: relative; display: grid; place-items: center; }
  .gauge-wrap > .round { position: absolute; inset: 0; display: grid; place-items: center; line-height: 1; text-align: center; }
  .gauge-wrap::after { content: ""; position: absolute; inset: -8px; border-radius: 50%; border: 1px dashed var(--hud-dim); animation: spin 40s linear infinite; pointer-events: none; }
  .btn, .tbtn { box-shadow: inset 0 1px 0 rgba(255, 255, 255, .06); }
  .btn.primary, .btn.go { box-shadow: 0 0 18px -4px currentColor, inset 0 1px 0 rgba(255, 255, 255, .2); }
  textarea, input[type=text], input[type=url], input:not([type]) { background: rgba(8, 14, 30, .55) !important; border-color: var(--hud-dim) !important; }
  textarea:focus, input:focus { border-color: var(--hud) !important; box-shadow: 0 0 0 3px rgba(110, 231, 255, .14) !important; outline: none; }
  @media (prefers-reduced-motion: reduce) { .gauge-wrap::after { animation: none; } }
`;
