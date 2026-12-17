#!/usr/bin/env node
// 畫面測試（選用）：用 jsdom 打開展示頁和啟動頁，檢查
//   1. 英文模式下，介面上沒有漏翻的中文（使用者和 AI 寫的內容不算）
//   2. 重播時，任務清單、PM 對話、「沒額度先休息」照時間出現，不會一開始就是最後的樣子
//   3. 音效：展示頁自己重播時不出聲，按了「從頭」才有傳輸聲、打勾、通過的聲音
// SoCollab 本身不需要任何套件；這個測試要 jsdom，沒裝就跳過：
//   npm i --no-save jsdom && node scripts/test-ui.mjs
// 展示頁（docs/demo.html、docs/demo-en.html）改了介面後要先重新產生：node scripts/build-pages.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let JSDOM, VirtualConsole;
try {
  ({ JSDOM, VirtualConsole } = await import(process.env.JSDOM_DIR ? path.join(process.env.JSDOM_DIR, "node_modules/jsdom/lib/api.js") : "jsdom"));
} catch {
  console.log("↷ 沒有安裝 jsdom，跳過畫面測試（要跑：npm i --no-save jsdom）");
  process.exit(0);
}

let failed = 0;
const ok = (cond, name, extra = "") => {
  console.log(`${cond ? "✔" : "✖"} ${name}${!cond && extra ? "\n  " + extra : ""}`);
  if (!cond) failed++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 假的喇叭：記下播了哪些音效（jsdom 沒有 Web Audio）
function fakeAudio(w) {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = () => ({ connect() {}, gain: param(), pan: param() });
  w.AudioContext = class {
    constructor() { this.state = "running"; this.currentTime = 0; this.destination = {}; }
    resume() { return Promise.resolve(); }
    createGain() { return node(); }
    createStereoPanner() { return node(); }
    createDynamicsCompressor() { return node(); }
    createOscillator() { return { type: "", frequency: param(), connect() {}, start() {}, stop() {} }; }
  };
  w.__SFX_LOG__ = [];
}

function open(html, { url = "http://127.0.0.1/", lang, base, audio } = {}) {
  const vc = new VirtualConsole();
  const errors = [];
  vc.on("jsdomError", (e) => errors.push(String(e.message || e).slice(0, 200)));
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    pretendToBeVisual: true,
    url,
    virtualConsole: vc,
    beforeParse(w) {
      if (lang) w.localStorage.setItem("socollab.lang", lang);
      w.HTMLCanvasElement.prototype.getContext = () => null;
      w.Element.prototype.scrollTo = () => {};
      w.Element.prototype.scrollIntoView = () => {};
      w.scrollTo = () => {};
      w.matchMedia = () => ({ matches: false, addListener() {}, addEventListener() {} });
      if (base) w.fetch = (u, o) => fetch(new URL(u, base), o);
      if (audio) fakeAudio(w);
    },
  });
  return { dom, errors, doc: dom.window.document };
}

// 畫面上還留著的中文（translate="no" 裡的是使用者或 AI 寫的，不算）
function leaks(doc) {
  const HAS = /[㐀-鿿]/;
  const SKIP = "script,style,code,pre,kbd,[translate=no],[data-noi18n],[hidden]";
  const out = new Set();
  const w = doc.createTreeWalker(doc.body, 5);
  let n;
  while ((n = w.nextNode())) {
    if (n.nodeType === 3) {
      const p = n.parentElement;
      if (!p || p.closest(SKIP) || p.closest("textarea")) continue;
      if (HAS.test(n.data)) out.add(n.data.trim().slice(0, 80));
    } else {
      if (n.closest(SKIP)) continue;
      for (const a of ["title", "placeholder", "aria-label", "alt"]) {
        const v = n.getAttribute(a);
        if (v && HAS.test(v)) out.add(`${a}="${v.slice(0, 80)}"`);
      }
    }
  }
  return [...out];
}

// 英文模式看英文展示頁（docs/demo-en.html，整個用英文跑出來的）
const demo = readFileSync(path.join(ROOT, "docs", "demo-en.html"), "utf8");

// 1. 展示頁：結束的畫面（英文）
{
  const { doc, errors, dom } = open(demo.replace(/window\.__AUTOPLAY__ = true;\n?/, ""), { lang: "en" });
  await sleep(1500);
  const l = leaks(doc);
  ok(l.length === 0, `展示頁（英文、結束畫面）沒有漏翻（${l.length} 處）`, l.join("\n  "));
  ok(errors.length === 0, "展示頁沒有程式錯誤", errors.join("\n  "));
  dom.window.close();
}

// 2. 展示頁：重播的時間軸
{
  const { doc, errors, dom } = open(demo, { lang: "en" });
  const seen = [];
  const t0 = Date.now();
  let leaked = new Set();
  while (Date.now() - t0 < 33000) {
    await sleep(1000);
    const time = doc.getElementById("rp-time")?.textContent ?? "";
    const tasks = [...doc.querySelectorAll("#task-list li .tid")].length;
    const done = doc.querySelectorAll("#task-list li.done").length;
    const pm = doc.querySelectorAll("#pm-log > li").length;
    const bench = !doc.getElementById("benchpanel")?.hidden;
    seen.push({ time, tasks, done, pm, bench });
    for (const x of leaks(doc)) leaked.add(x);
    if (/^0:30 \/ 0:30/.test(time) && seen.length > 3) break;
  }
  const first = seen[0], last = seen.at(-1);
  ok(first.tasks === 0 && first.pm === 0 && !first.bench, "重播一開始：任務清單、PM 對話、沒額度通知都還沒出現", JSON.stringify(first));
  ok(seen.some((x) => x.tasks > 0 && x.done < x.tasks), "重播中間：任務清單先出現、還沒全部打勾", JSON.stringify(seen));
  ok(seen.some((x) => x.pm > 0 && x.pm < last.pm), "重播中間：PM 對話一則一則出現", JSON.stringify(seen.map((x) => x.pm)));
  ok(last.tasks > 0 && last.done === last.tasks && last.bench, "重播結束：全部打勾、沒額度通知也在", JSON.stringify(last));
  ok(leaked.size === 0, `重播過程（英文）沒有漏翻（${leaked.size} 處）`, [...leaked].join("\n  "));
  ok(errors.length === 0, "重播沒有程式錯誤", errors.join("\n  "));
  dom.window.close();
}

// 2b. 音效：展示頁自己開始重播時不出聲；按了「從頭」之後，接棒有傳輸聲、PM 回話、打勾…
{
  const { doc, errors, dom } = open(demo, { lang: "en", audio: true });
  const w = dom.window;
  await sleep(4000);
  w.document.body.dispatchEvent(new w.Event("pointerdown", { bubbles: true }));
  await sleep(2000);
  ok(w.__SFX_LOG__.length === 0, "自己開始的重播：還沒按播放前不出聲", w.__SFX_LOG__.join(","));
  const again = doc.getElementById("rp-again");
  again.dispatchEvent(new w.Event("pointerdown", { bubbles: true }));
  again.click();
  await sleep(31000);
  const log = w.__SFX_LOG__;
  ok(log.includes("transmit"), "按了「從頭」：接棒時有傳輸聲", log.join(","));
  ok(log.includes("stamp") && !log.includes("approve") && log.includes("ding") && log.includes("msg"), "結案蓋章、打勾、PM 回話都有聲音（結案是蓋章聲，不是歡呼）", log.join(","));
  const btn = doc.getElementById("sfx-btn");
  ok(!!btn && /Sound: on/.test(btn.textContent), "音效開關是英文（" + (btn && btn.textContent) + "）");
  ok(errors.length === 0, "音效沒有造成程式錯誤", errors.join("\n  "));
  dom.window.close();
}

// 3. 啟動頁（英文）
{
  const tmp = mkdtempSync(path.join(os.tmpdir(), "socollab-ui-"));
  const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "ui", "--no-open", "--port", "0"], {
    cwd: tmp,
    env: { ...process.env, COLLAB_ACCOUNTS_DIR: path.join(tmp, "acc", "accounts"), NO_COLOR: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let out = "";
  child.stdout.on("data", (b) => (out += b));
  let url = null;
  for (let i = 0; i < 50 && !url; i++) {
    await sleep(200);
    url = /http:\/\/127\.0\.0\.1:\d+\/\?t=[0-9a-f]+/.exec(out)?.[0] ?? null;
  }
  ok(!!url, "啟動頁開起來了");
  if (url) {
    const html = await (await fetch(url)).text();
    const { doc, errors, dom } = open(html, { url, lang: "en", base: url });
    await sleep(2500);
    const l = leaks(doc);
    ok(l.length === 0, `啟動頁（英文）沒有漏翻（${l.length} 處）`, l.join("\n  "));
    const ph = doc.getElementById("goal")?.getAttribute("placeholder") ?? "";
    ok(/^[\x00-\x7f…]*$/.test(ph) && ph.length > 5, `輸入框的提示字也翻了（${ph.slice(0, 40)}）`);
    ok(errors.length === 0, "啟動頁沒有程式錯誤", errors.join("\n  "));
    dom.window.close();
  }
  child.kill();
}

console.log(failed ? `\n✖ ${failed} 項沒通過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
