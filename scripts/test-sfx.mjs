#!/usr/bin/env node
// 音效測試（不用任何套件）：用假的 AudioContext 跑 lib/sfx.mjs 的音效引擎，檢查
//   1. 還沒點過畫面前不出聲（瀏覽器規定），點過後才會響
//   2. 關掉音效、音量 0、重播閘門關著時都不出聲；切到別的分頁只播重要的聲音
//   3. 同一個聲音不會連續狂響；每一種聲音都能合成、不會出錯
//   4. 開關和音量存在 localStorage，伺服器給的設定優先
//   node scripts/test-sfx.mjs
import vm from "node:vm";
import { SFX_HTML, SFX_JS } from "../lib/sfx.mjs";

let failed = 0;
const ok = (cond, name, extra = "") => {
  console.log(`${cond ? "✔" : "✖"} ${name}${!cond && extra ? "\n  " + extra : ""}`);
  if (!cond) failed++;
};

function fakeWorld({ server, stored } = {}) {
  const made = { ctx: 0, osc: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v) { if (!(v > 0)) throw new Error("exponential ramp to " + v); }, setTargetAtTime() {} });
  const node = () => ({ connect() {}, gain: param(), pan: param() });
  class AC {
    constructor() { made.ctx++; this.state = "suspended"; this.currentTime = 0; this.destination = {}; }
    resume() { this.state = "running"; return Promise.resolve(); }
    createGain() { return node(); }
    createStereoPanner() { return node(); }
    createDynamicsCompressor() { return node(); }
    get sampleRate() { return 48000; }
    createBuffer(ch, n) { return { getChannelData: () => new Float32Array(n) }; }
    createBufferSource() { return { buffer: null, connect() {}, start() {}, stop() {} }; }
    createBiquadFilter() { return { type: "", frequency: param(), Q: param(), connect() {} }; }
    createOscillator() {
      made.osc++;
      return { type: "", frequency: param(), connect() {}, start() {}, stop() {} };
    }
  }
  const store = new Map(stored ? [["collab-sound", JSON.stringify(stored)]] : []);
  const listeners = {};
  const els = {};
  const el = (id) => (els[id] ||= {
    id, textContent: "", value: "50", disabled: false, attrs: {}, handlers: {},
    classList: { toggle() {} }, setAttribute(k, v) { this.attrs[k] = v; },
    addEventListener(ev, fn) { (this.handlers[ev] ||= []).push(fn); },
    fire(ev) { for (const fn of this.handlers[ev] || []) fn({}); },
  });
  const log = [];
  const window = {
    AudioContext: AC, __SFX_LOG__: log, __SOUND__: server,
    addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
  };
  const document = { hidden: false, getElementById: el };
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  const sandbox = { window, document, localStorage, Date, Math, Number, JSON, Object, isFinite };
  vm.createContext(sandbox);
  vm.runInContext(SFX_JS + "\nwindow.SFX = SFX;", sandbox);
  const gesture = () => { for (const fn of listeners.pointerdown || []) fn({}); };
  return { SFX: window.SFX, made, log, gesture, document, store, el, window };
}

// 頁面上的 JS 不能有反引號或 ${（會打斷外層的樣板字串）
ok(!/[`]|\$\{/.test(SFX_JS), "音效的頁面程式沒有反引號或 ${");
ok(/id="sfx-btn"/.test(SFX_HTML) && /id="sfx-vol"/.test(SFX_HTML), "有音效開關和音量條");

{
  const w = fakeWorld();
  ok(w.SFX.play("transmit") === false && w.made.ctx === 0, "點過畫面之前不出聲，也不先建立音訊");
  w.gesture();
  ok(w.SFX.play("transmit") === true && w.made.osc > 0, "點過之後，傳輸聲會響");
  ok(w.SFX.play("transmit") === false, "同一個聲音不會馬上又響一次");
  const bad = [];
  let skip = 0;
  for (const n of w.SFX.names()) {
    const before = w.made.osc;
    const t = Date.now;
    skip += 10000;
    Date.now = () => t() + skip; // 跳過間隔限制
    let r = false;
    try { r = w.SFX.play(n, { count: 3, dir: 1 }); } catch { r = false; }
    Date.now = t;
    if (!r || w.made.osc === before) bad.push(n);
  }
  ok(!bad.length && w.SFX.names().length >= 10, `每一種聲音都能合成（${w.SFX.names().join(", ")}）`, "失敗：" + bad.join(", "));
  w.document.hidden = true;
  const t = Date.now; Date.now = () => t() + 900000;
  ok(w.SFX.play("msg") === false && w.SFX.play("approve") === true, "切到別的分頁：只播重要的聲音");
  Date.now = t;
  w.document.hidden = false;
}

{
  const w = fakeWorld();
  w.gesture();
  w.SFX.hold(true);
  ok(w.SFX.play("transmit") === false, "重播閘門關著時不出聲");
  w.SFX.hold(false);
  ok(w.SFX.play("transmit") === true, "按了播放（閘門打開）就會響");
}

{
  const w = fakeWorld();
  const saved = [];
  w.SFX.bind("sfx-btn", "sfx-vol", (c) => saved.push(c));
  const btn = w.el("sfx-btn");
  ok(/音效：開/.test(btn.textContent) && w.el("sfx-vol").value === "50", "預設：音效開、音量 50");
  btn.fire("click");
  ok(/音效：關/.test(btn.textContent) && w.el("sfx-vol").disabled, "按一下就關掉，音量條變灰");
  ok(saved.length === 1 && saved[0].on === false && JSON.parse(w.store.get("collab-sound")).on === false, "關掉的設定有存起來（localStorage 和伺服器）");
  ok(w.SFX.play("transmit") === false, "關掉後不出聲");
  btn.fire("click");
  w.el("sfx-vol").value = "0";
  w.el("sfx-vol").fire("change");
  ok(w.SFX.get().vol === 0 && w.SFX.play("ding") === false, "音量 0 也不出聲");
}

{
  const w = fakeWorld({ server: { on: false, vol: 0.3 }, stored: { on: true, vol: 0.9 } });
  ok(w.SFX.get().on === false && w.SFX.get().vol === 0.3, "伺服器存的設定優先（和語言設定一樣）");
  const w2 = fakeWorld({ stored: { on: true, vol: 0.8 } });
  ok(w2.SFX.get().vol === 0.8, "沒有伺服器時用 localStorage 存的音量");
  const w3 = fakeWorld({ stored: { on: "x", vol: 7 } });
  ok(w3.SFX.get().on === true && w3.SFX.get().vol === 1, "亂掉的設定不會壞掉（自動修正）");
}

console.log(failed ? `\n✖ ${failed} 項沒通過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
