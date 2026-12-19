// 不用瀏覽器、不用裝套件，把頁面裡的 <script> 跑一遍，抓「一打開就壞掉」的程式錯誤
// （例如 const 宣告前就被呼叫、打錯變數名）。DOM 用一個什麼都接受的假物件代替，
// 所以只能抓 ReferenceError 這一類，不能檢查畫面對不對。

import vm from "node:vm";

const fn = function () {};
/** 什麼屬性都有、怎麼呼叫都可以的假物件 */
export function makeAny() {
  const handler = {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => "";
      if (k === Symbol.iterator) return function* () {};
      if (k === "then") return undefined;
      if (k === "length" || k === "scrollTop" || k === "offsetWidth" || k === "clientWidth" || k === "clientHeight") return 0;
      if (k === "value" || k === "textContent" || k === "innerHTML" || k === "className" || k === "id") return "";
      if (k === "dataset") return t[k] || (t[k] = {});
      if (k === "style") return t[k] || (t[k] = { setProperty() {}, removeProperty() {}, getPropertyValue: () => "" });
      if (["parentElement", "parentNode", "nextSibling", "previousSibling", "firstChild", "lastChild", "nextElementSibling", "previousElementSibling", "offsetParent", "firstElementChild", "lastElementChild", "shadowRoot"].includes(k)) return null;
      if (k === "closest") return () => null;
      if (k === "nextNode" || k === "previousNode" || k === "item") return () => null;
      if (k === "classList") return { add() {}, remove() {}, toggle() {}, contains: () => false };
      if (k === "options" || k === "children" || k === "childNodes") return [];
      if (k === "querySelectorAll" || k === "getElementsByTagName" || k === "getElementsByClassName") return () => [];
      if (k === "getBoundingClientRect") return () => ({ top: 0, left: 0, width: 0, height: 0, right: 0, bottom: 0 });
      if (k === "getAttribute") return () => null;
      if (k === "hasAttribute" || k === "contains" || k === "matches") return () => false;
      if (k in t) return t[k];
      return any;
    },
    set(t, k, v) { t[k] = v; return true; },
    apply() { return any; },
    construct() { return any; },
    has() { return true; },
  };
  const any = new Proxy(fn.bind(null), handler);
  return any;
}

export async function runPageScripts(html, { fetchJson = () => ({}), search = "?t=demo", lang = "zh" } = {}) {
  const errors = [];
  const any = makeAny();
  const store = new Map([["socollab.lang", lang], ["collab-lang", lang]]);
  const doc = new Proxy({}, {
    get(t, k) {
      if (k === "createTreeWalker" || k === "createNodeIterator") return () => ({ nextNode: () => null, currentNode: null });
      if (k === "getElementById" || k === "querySelector" || k === "createElement" || k === "createElementNS" || k === "createTextNode" || k === "createDocumentFragment") return () => makeAny();
      if (k === "querySelectorAll" || k === "getElementsByTagName") return () => [];
      if (k === "documentElement" || k === "body" || k === "head") return makeAny();
      if (k === "visibilityState") return "visible";
      if (k === "hidden") return false;
      if (k === "title" || k === "cookie" || k === "readyState") return t[k] ?? (k === "readyState" ? "complete" : "");
      if (k === "addEventListener" || k === "removeEventListener" || k === "dispatchEvent") return () => {};
      return t[k] ?? any;
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  const res = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => "application/json" } });
  const sandbox = {
    console: { log() {}, warn() {}, error: (...a) => errors.push(a.map(String).join(" ")), info() {} },
    document: doc,
    location: { search, pathname: "/", href: "http://127.0.0.1/" + search, hash: "", origin: "http://127.0.0.1", protocol: "http:", host: "127.0.0.1" },
    navigator: { language: lang === "en" ? "en-US" : "zh-TW", userAgent: "node", clipboard: any, vibrate() {} },
    history: { replaceState() {}, pushState() {} },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    fetch: async (u) => res(fetchJson(String(u).split("?")[0])),
    setTimeout: (f, ms) => (ms > 3000 ? 0 : setTimeout(() => { try { f(); } catch (e) { errors.push(String(e && e.stack || e)); } }, 0)),
    clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    getComputedStyle: () => makeAny(),
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    ResizeObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { observe() {} disconnect() {} unobserve() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    EventSource: class { addEventListener() {} close() {} },
    AudioContext: undefined, webkitAudioContext: undefined,
    Event: class { constructor(t) { this.type = t; } },
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
    URL, URLSearchParams, TextDecoder, TextEncoder, Blob: class {}, FormData: class { append() {} },
    Response: class { constructor(b) { this.b = b; } async json() { return JSON.parse(this.b); } async text() { return this.b; } },
    confirm: () => false, alert() {}, prompt: () => null, open() {},
    devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800, scrollY: 0, scrollBy() {}, scrollTo() {},
    performance: { now: () => Date.now() },
    Notification: undefined, CSS: { supports: () => false },
    queueMicrotask,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  const scripts = [...String(html).matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  for (const [i, code] of scripts.entries()) {
    if (process.env.SB_DEBUG) console.log("script", i, code.slice(0, 80).replace(/\s+/g, " "));
    try {
      vm.runInContext(code, ctx, { timeout: 5000 });
    } catch (e) {
      errors.push(`${e?.name ?? "Error"}: ${e?.message ?? e} | ${String(e?.stack ?? "").split("\n").slice(0, 2).join(" ")}`);
    }
  }
  await new Promise((r) => setTimeout(r, 300));
  return { errors, ctx };
}

/** 只留「程式寫錯」這一類（變數還沒宣告、名字打錯） */
export const codeErrors = (errors) => errors.filter((e) => /ReferenceError|before initialization|is not defined|SyntaxError/.test(e));
