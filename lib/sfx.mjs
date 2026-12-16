// ── 可愛音效（瀏覽器即時合成，不用任何音效檔）──────────────────
// 每一個聲音都是用 Web Audio 當場「彈」出來的：幾個短短的音、滑音、小嗶嗶聲，聲音是原創的，也不會多下載檔案。
// - transmit：傳輸聲。工作或訊息在 AI 之間傳過去時播（接棒、PM 轉達、插話送出、分派子代理）
// - pop／merge：子代理分裂出去／回到身體裡
// - stamp：結案蓋章
// - ding：任務打勾；msg：PM 回話；approve：驗收通過或做到一個段落
// - warn：沒額度、等你批准；stop：停止／出錯；cool：暫停冷卻；swap：換 AI；click：按鈕
// 規則：
// - 瀏覽器規定要先有一次點擊或按鍵才能出聲，所以一開始不會響
// - 開關和音量存在 localStorage，有伺服器時也存到 settings.json（和語言設定一樣）
// - 切到別的分頁時只播重要的聲音（通過、等你、停止、出錯）
// - 同一個聲音不會連續狂響；任何錯誤都吞掉，絕不影響畫面

export const SFX_CSS = String.raw`
  .sfx { display: inline-flex; align-items: center; gap: 6px; vertical-align: middle; }
  .sfx .sfxvol { width: 78px; height: 18px; margin: 0; accent-color: var(--codex-hi, #6ee7ff); cursor: pointer; flex: 0 0 auto; }
  .sfx .sfxvol:disabled { opacity: .35; cursor: default; }
  .sfx #sfx-btn { min-width: 9.2em; }
  @media (max-width: 560px) { .sfx .sfxvol { width: 60px; } .sfx #sfx-btn { min-width: 0; } }
`;

export const SFX_HTML = String.raw`<span class="sfx"><button class="tbtn" id="sfx-btn" title="可愛音效：接棒、傳話時會有傳輸聲">🔊 音效：開</button><input class="sfxvol" id="sfx-vol" type="range" min="0" max="100" step="5" value="50" title="音量" aria-label="音量"></span>`;

export const SFX_JS = String.raw`
const SFX = (function () {
  var KEY = "collab-sound";
  var conf = { on: true, vol: 0.5 };
  var ctx = null, master = null, unlocked = false, gate = true, saver = null;
  var last = {}, recent = [];
  var IMPORTANT = { approve: 1, stamp: 1, warn: 1, stop: 1, error: 1 };
  var GAP = { transmit: 260, pop: 70, merge: 300, ding: 120, msg: 200, approve: 1500, warn: 900, stop: 600, error: 600, cool: 600, swap: 500, click: 50, beam: 160, stamp: 800 };
  function clamp(v) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5; }
  function load() {
    try {
      var s = window.__SOUND__;
      if (!s) { var r = localStorage.getItem(KEY); if (r) s = JSON.parse(r); }
      if (s && typeof s === "object") { if (typeof s.on === "boolean") conf.on = s.on; if (s.vol != null) conf.vol = clamp(s.vol); }
    } catch (e) {}
  }
  load();
  function setup() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = conf.vol * 0.55;
      var comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function unlock() {
    unlocked = true;
    try { if (conf.on && setup() && ctx.state === "suspended") ctx.resume(); } catch (e) {}
  }
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { try { window.addEventListener(ev, unlock, { capture: true, passive: true }); } catch (e) {} });

  // 一個音：頻率可以滑動（f0 → f1），音量很快起來、慢慢收掉
  function tone(t, f0, f1, dur, type, g, pan) {
    var o = ctx.createOscillator(), a = ctx.createGain(), out = a;
    o.type = type || "sine";
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.85);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.linearRampToValueAtTime(g, t + Math.min(0.012, dur / 4));
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a);
    if (pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = pan; a.connect(p); out = p; }
    out.connect(master);
    o.start(t); o.stop(t + dur + 0.03);
  }
  // 抖一下的音（換 AI 時的「啵～嗡」）
  function wobble(t, f, dur, g) {
    var o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur);
    l.frequency.value = 14; lg.gain.value = f * 0.06; l.connect(lg); lg.connect(o.frequency);
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a); a.connect(master);
    o.start(t); l.start(t); o.stop(t + dur + 0.03); l.stop(t + dur + 0.03);
  }
  // 一小段雜音（蓋章時紙被壓到的「啪」）
  function noise(t, dur, g, f) {
    if (!ctx.createBuffer || !ctx.createBufferSource) return;
    var n = Math.max(1, Math.floor(ctx.sampleRate * dur)), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    var src = ctx.createBufferSource(), a = ctx.createGain(), out = a;
    src.buffer = buf;
    a.gain.value = g;
    src.connect(a);
    if (ctx.createBiquadFilter) { var bq = ctx.createBiquadFilter(); bq.type = "bandpass"; bq.frequency.value = f || 1400; bq.Q.value = 0.8; a.connect(bq); out = bq; }
    out.connect(master);
    src.start(t); src.stop(t + dur + 0.02);
  }
  var SOUNDS = {
    // 傳輸聲：一串小小的資料嗶嗶聲，最後「叮咚叮」往上跳，像訊息咻一下送出去
    transmit: function (t, o) {
      var dir = o && o.dir ? o.dir : 0;
      var blips = [1850, 2350, 1650, 2650, 2050];
      for (var i = 0; i < blips.length; i++) tone(t + i * 0.034, blips[i], blips[i] * 1.18, 0.028, "square", 0.028, dir * (-0.6 + i * 0.3));
      var t2 = t + 0.19;
      tone(t2, 784, 784, 0.11, "triangle", 0.16, dir * 0.3);
      tone(t2 + 0.07, 1047, 1047, 0.11, "triangle", 0.15, dir * 0.5);
      tone(t2 + 0.14, 1568, 1760, 0.2, "sine", 0.13, dir * 0.7);
    },
    // 短一點的傳輸聲（PM 轉話給 AI）
    beam: function (t, o) {
      var dir = o && o.dir ? o.dir : 0;
      for (var i = 0; i < 3; i++) tone(t + i * 0.03, 2100 + i * 260, 2600 + i * 260, 0.026, "square", 0.022, dir * 0.4);
      tone(t + 0.1, 1175, 1760, 0.16, "sine", 0.12, dir * 0.6);
    },
    // 噗：泡泡冒出來
    pop: function (t, o) {
      var n = Math.max(1, Math.min(5, (o && o.count) || 1));
      for (var k = 0; k < n; k++) {
        var at = t + k * 0.09;
        tone(at, 320 + k * 60, 980 + k * 120, 0.09, "sine", 0.22);
        tone(at + 0.05, 1900 + k * 150, 1900 + k * 150, 0.05, "triangle", 0.05);
      }
    },
    // 咕嚕：分身回到身體裡
    merge: function (t) {
      tone(t, 1100, 300, 0.22, "sine", 0.18);
      tone(t + 0.18, 260, 180, 0.16, "triangle", 0.16);
      tone(t + 0.26, 880, 1320, 0.1, "sine", 0.07);
    },
    // 碰：結案蓋章（低沉的一聲，加一點紙的啪聲）
    stamp: function (t) {
      tone(t, 170, 52, 0.2, "sine", 0.42);
      tone(t, 96, 58, 0.14, "triangle", 0.24);
      noise(t, 0.07, 0.35, 1600);
      tone(t + 0.1, 2300, 2300, 0.025, "square", 0.018);
    },
    // 叮：任務打勾
    ding: function (t) {
      tone(t, 1568, 1568, 0.45, "triangle", 0.13);
      tone(t, 3136, 3136, 0.28, "sine", 0.04);
    },
    // 嗶啵：PM 回話
    msg: function (t) {
      tone(t, 988, 988, 0.08, "sine", 0.14);
      tone(t + 0.085, 1319, 1319, 0.12, "sine", 0.13);
    },
    // 小號角：驗收通過、做到一個段落
    approve: function (t) {
      var n = [523, 659, 784, 1047];
      for (var i = 0; i < n.length; i++) tone(t + i * 0.1, n[i], n[i], i === 3 ? 0.55 : 0.16, "triangle", 0.17);
      for (var j = 0; j < 4; j++) tone(t + 0.42 + j * 0.06, 2093 + j * 330, 2093 + j * 330, 0.08, "sine", 0.045);
    },
    // 叮咚（往下）：需要你、沒額度了
    warn: function (t) {
      tone(t, 880, 880, 0.16, "triangle", 0.15);
      tone(t + 0.17, 660, 660, 0.24, "triangle", 0.15);
    },
    // 往下滑：停止
    stop: function (t) {
      tone(t, 700, 170, 0.38, "triangle", 0.18);
    },
    // 低低的嗡：出錯
    error: function (t) {
      tone(t, 260, 190, 0.2, "triangle", 0.17);
      tone(t + 0.2, 220, 150, 0.28, "triangle", 0.15);
    },
    // 慢慢放下：暫停冷卻
    cool: function (t) {
      tone(t, 1047, 784, 0.3, "sine", 0.12);
      tone(t + 0.22, 784, 523, 0.42, "sine", 0.1);
    },
    // 啵～：換另一位 AI
    swap: function (t) { wobble(t, 420, 0.32, 0.15); tone(t + 0.3, 1319, 1319, 0.12, "sine", 0.08); },
    // 按鈕的小「滴」
    click: function (t) { tone(t, 1700, 2100, 0.035, "sine", 0.06); },
  };
  function play(name, o) {
    try {
      if (!conf.on || !gate || !unlocked || conf.vol <= 0) return false;
      if (document.hidden && !IMPORTANT[name]) return false;
      var fn = SOUNDS[name];
      if (!fn || !setup()) return false;
      var now = Date.now();
      if (last[name] && now - last[name] < (GAP[name] || 100)) return false;
      recent = recent.filter(function (x) { return now - x < 1000; });
      if (recent.length >= 8) return false;
      last[name] = now; recent.push(now);
      if (ctx.state === "suspended") ctx.resume();
      if (window.__SFX_LOG__ && window.__SFX_LOG__.push) window.__SFX_LOG__.push(name); // 測試用：記下播了哪些
      fn(ctx.currentTime + 0.02 + (o && o.delay ? o.delay : 0), o || {});
      return true;
    } catch (e) { return false; }
  }
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(conf)); } catch (e) {}
    try { if (saver) saver({ on: conf.on, vol: conf.vol }); } catch (e) {}
  }
  function set(p) {
    if (p && typeof p.on === "boolean") conf.on = p.on;
    if (p && p.vol != null) conf.vol = clamp(p.vol);
    try { if (master) master.gain.setTargetAtTime(conf.vol * 0.55, ctx.currentTime, 0.02); } catch (e) {}
    paint();
  }
  var btn = null, vol = null;
  function paint() {
    if (!btn) return;
    btn.textContent = conf.on ? "🔊 音效：開" : "🔇 音效：關";
    btn.classList.toggle("on", conf.on);
    btn.setAttribute("aria-pressed", conf.on ? "true" : "false");
    if (vol) { vol.value = String(Math.round(conf.vol * 100)); vol.disabled = !conf.on; }
  }
  // 把開關按鈕和音量條接起來；onSave 是「存到伺服器」（沒有伺服器就不用給）
  function bind(btnId, volId, onSave) {
    btn = document.getElementById(btnId); vol = document.getElementById(volId); saver = onSave || null;
    if (!btn) return;
    paint();
    btn.addEventListener("click", function () {
      unlock(); gate = true;
      set({ on: !conf.on }); store();
      if (conf.on) play("msg");
    });
    if (vol) {
      vol.addEventListener("input", function () { set({ vol: Number(vol.value) / 100 }); });
      vol.addEventListener("change", function () { unlock(); gate = true; set({ vol: Number(vol.value) / 100 }); store(); last.ding = 0; play("ding"); });
    }
    try { window.addEventListener("solang", paint); } catch (e) {}
  }
  return {
    play: play, set: set, bind: bind,
    get: function () { return { on: conf.on, vol: conf.vol }; },
    // 關上閘門：重播自己開始播的時候先不出聲，等使用者按了播放才響
    hold: function (closed) { gate = !closed; },
    ready: function () { return conf.on && gate && unlocked; },
    names: function () { return Object.keys(SOUNDS); },
  };
})();
`;
