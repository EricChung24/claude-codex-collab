// ── 背景：星空和銀河（原創，全部用程式畫，沒有圖檔）─────────
// 啟動頁和儀表板共用。
//
// 怎麼畫：
//   - 一張「底圖」只畫一次：斜斜一條銀河（很多小星點＋淡淡的星雲光，中間一條暗暗的塵埃帶）、滿天的小星星
//   - 每一格畫面只做兩件事：把底圖貼上去（慢慢漂移，90 秒一個來回），再畫一百顆左右會閃的星星
//   - 偶爾一顆流星劃過（十幾二十秒一次）
//   - 每秒最多畫 30 次、解析度最多 1.5 倍、分頁看不到時不畫，所以很省電
//   - 「動態：關」或系統設定「減少動態效果」時只畫一張靜止的，不閃也不漂
//   - 亮度刻意壓低，卡片是毛玻璃，星星在後面會被柔化，字一定看得清楚
//   - 畫布在最底層、不接收滑鼠，不會擋到任何東西
//
// 注意：這些字串會被塞進 String.raw 的頁面樣板，裡面不能出現反引號和「錢字號加大括號」。

export const SKY_HTML = `<canvas id="sky" aria-hidden="true"></canvas>`;

export const SKY_CSS = `
  /* ── 星空（lib/sky.mjs）── */
  /* body 的底色要透明，不然它會蓋在背景圖層（星空、光暈、網格）上面；底色交給 html */
  html { background: var(--bg); }
  body { background: transparent !important; }
  body::before { background:
      radial-gradient(110vmax 70vmax at 78% -12%, color-mix(in oklab, var(--border) 32%, transparent), transparent 62%),
      radial-gradient(70vmax 50vmax at -8% 4%, color-mix(in oklab, var(--claude) 6%, transparent), transparent 60%),
      radial-gradient(90vmax 60vmax at 40% 120%, color-mix(in oklab, var(--accent) 16%, transparent), transparent 62%),
      linear-gradient(180deg, var(--bg), var(--bg) 55%, var(--bg)) !important; }
  #sky { position: fixed; inset: 0; width: 100vw; height: 100vh; display: block; z-index: -2; pointer-events: none; opacity: 1; }
  body::after { opacity: .12 !important; }
`;

export const SKY_JS = `
(function () {
  var cv = document.getElementById("sky");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  if (!ctx) return;
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var PAD = 70, W = 0, H = 0, dpr = 1, base = null, glow = null, tw = [], shoot = null, nextShoot = 0, last = 0, raf = 0, timer = 0;
  function still() { return document.body.classList.contains("still") || !!(mq && mq.matches); }
  function seeded(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(R) { return (R() + R() + R() - 1.5) / 1.5; }
  function makeGlow() {
    var g = document.createElement("canvas"); g.width = g.height = 32;
    var c = g.getContext("2d");
    var rg = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.18, "rgba(220,232,255,.55)"); rg.addColorStop(1, "rgba(200,220,255,0)");
    c.fillStyle = rg; c.fillRect(0, 0, 32, 32);
    c.fillStyle = "rgba(220,235,255,.35)"; c.fillRect(15.5, 3, 1, 26); c.fillRect(3, 15.5, 26, 1);
    return g;
  }
  function build() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var bw = W + PAD * 2, bh = H + PAD * 2;
    base = document.createElement("canvas");
    base.width = Math.round(bw * dpr); base.height = Math.round(bh * dpr);
    var b = base.getContext("2d");
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    var R = seeded(20261216);
    var area = bw * bh;
    // 銀河：從左下斜到右上的一條帶子
    var x0 = -0.08 * bw, y0 = 0.92 * bh, x1 = 1.08 * bw, y1 = 0.02 * bh;
    var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L, ny = dx / L;
    var band = Math.max(110, Math.min(bw, bh) * 0.24);
    b.globalCompositeOperation = "lighter";
    var neb = ["120,140,255", "165,120,255", "255,150,115", "105,195,255", "200,130,230"];
    for (var i = 0; i < 44; i++) {
      var t = R(), off = gauss(R) * band * 0.55;
      var cx = x0 + dx * t + nx * off, cy = y0 + dy * t + ny * off, r = band * (0.45 + R() * 0.9);
      var g = b.createRadialGradient(cx, cy, 0, cx, cy, r);
      var col = neb[(R() * neb.length) | 0], a = 0.045 + R() * 0.06;
      g.addColorStop(0, "rgba(" + col + "," + a.toFixed(3) + ")"); g.addColorStop(1, "rgba(" + col + ",0)");
      b.fillStyle = g; b.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    var dense = Math.round(L * band / 32);
    for (i = 0; i < dense; i++) {
      t = R(); off = gauss(R) * band * 0.7;
      var sx = x0 + dx * t + nx * off, sy = y0 + dy * t + ny * off;
      var near = 1 - Math.min(1, Math.abs(off) / (band * 0.8));
      b.fillStyle = "rgba(225,232,255," + (0.1 + near * 0.5 * R()).toFixed(3) + ")";
      var s = 0.35 + R() * 0.6; b.fillRect(sx, sy, s, s);
    }
    // 中間一條塵埃帶：把光擦暗一點，銀河才有層次
    b.globalCompositeOperation = "destination-out";
    for (i = 0; i < 40; i++) {
      t = i / 40 + R() * 0.02; off = (Math.sin(t * 9) * 0.18 + gauss(R) * 0.08) * band;
      cx = x0 + dx * t + nx * off; cy = y0 + dy * t + ny * off; r = band * (0.18 + R() * 0.22);
      g = b.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, "rgba(0,0,0,.28)"); g.addColorStop(1, "rgba(0,0,0,0)");
      b.fillStyle = g; b.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    // 滿天的小星星
    b.globalCompositeOperation = "source-over";
    var tints = ["232,238,255", "255,236,214", "205,220,255", "255,255,255"];
    var n = Math.round(area / 1500);
    for (i = 0; i < n; i++) {
      var size = R() < 0.92 ? 0.4 + R() * 0.6 : 1 + R() * 0.7;
      b.globalAlpha = 0.18 + R() * 0.55;
      b.fillStyle = "rgb(" + tints[(R() * tints.length) | 0] + ")";
      b.beginPath(); b.arc(R() * bw, R() * bh, size / 2, 0, 6.2832); b.fill();
    }
    b.globalAlpha = 1;
    // 會閃的星星
    tw = [];
    var m = Math.min(130, Math.round(area / 11000));
    for (i = 0; i < m; i++) {
      var inBand = R() < 0.35, px, py;
      if (inBand) { t = R(); off = gauss(R) * band * 0.6; px = x0 + dx * t + nx * off; py = y0 + dy * t + ny * off; }
      else { px = R() * bw; py = R() * bh; }
      tw.push({ x: px, y: py, a: 0.35 + R() * 0.5, s: 0.6 + R() * 1.6, ph: R() * 6.2832, r: 1 + R() * 1.4, big: R() < 0.12, c: tints[(R() * tints.length) | 0] });
    }
    if (!glow) glow = makeGlow();
  }
  function draw(ts, moving) {
    var sec = ts / 1000;
    var ox = moving ? -PAD + Math.sin(sec / 90 * 6.2832) * PAD * 0.55 : -PAD;
    var oy = moving ? -PAD + Math.cos(sec / 120 * 6.2832) * PAD * 0.35 : -PAD;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(base, ox * dpr, oy * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (var i = 0; i < tw.length; i++) {
      var p = tw[i], x = p.x + ox, y = p.y + oy;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      var a = moving ? p.a * (0.5 + 0.5 * Math.sin(sec * p.s + p.ph)) : p.a * 0.8;
      if (p.big) { ctx.globalAlpha = a * 0.75; var gs = 9 + p.r * 4; ctx.drawImage(glow, x - gs / 2, y - gs / 2, gs, gs); }
      ctx.globalAlpha = Math.min(1, a + 0.1);
      ctx.fillStyle = "rgb(" + p.c + ")";
      ctx.beginPath(); ctx.arc(x, y, p.r * 0.55, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!moving) return;
    if (!shoot && sec > nextShoot) {
      var ang = 0.35 + Math.random() * 0.35;
      shoot = { x: W * (0.15 + Math.random() * 0.7), y: H * (0.05 + Math.random() * 0.35), vx: Math.cos(ang) * 620, vy: Math.sin(ang) * 620, t: sec, life: 0.9 };
      nextShoot = sec + 14 + Math.random() * 14;
    }
    if (shoot) {
      var k = (sec - shoot.t) / shoot.life;
      if (k >= 1) { shoot = null; return; }
      var hx = shoot.x + shoot.vx * (sec - shoot.t), hy = shoot.y + shoot.vy * (sec - shoot.t);
      var tx = hx - shoot.vx * 0.16, ty = hy - shoot.vy * 0.16;
      var lg = ctx.createLinearGradient(tx, ty, hx, hy);
      var fade = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
      lg.addColorStop(0, "rgba(200,225,255,0)"); lg.addColorStop(1, "rgba(235,245,255," + (0.75 * fade).toFixed(3) + ")");
      ctx.strokeStyle = lg; ctx.lineWidth = 1.2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    }
  }
  function loop(ts) {
    raf = 0;
    if (still()) { draw(0, false); return; }
    raf = requestAnimationFrame(loop);
    if (document.hidden || ts - last < 33) return;
    last = ts;
    draw(ts, true);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  // 手機捲動時網址列會縮放、高度一直變：寬度沒變、高度只差一點就不重畫底圖
  function rebuild() {
    var nw = window.innerWidth, nh = window.innerHeight;
    if (nw === W && Math.abs(nh - H) < 140 && nh <= H + PAD) return;
    clearTimeout(timer); timer = setTimeout(function () { build(); if (still()) draw(0, false); kick(); }, 150);
  }
  build();
  nextShoot = 6 + Math.random() * 6;
  kick();
  window.addEventListener("resize", rebuild);
  if (mq && mq.addEventListener) mq.addEventListener("change", kick);
  document.addEventListener("visibilitychange", kick);
  try { new MutationObserver(kick).observe(document.body, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
})();
`;
