// ── 語言切換（繁中／English）──────────────────────────────────
// 介面的中文是寫在程式裡的；選 English 時，用翻譯表（i18n-en.mjs）把畫面上的字換成英文。
// - 網頁：I18N_JS 放進頁面，它會掃畫面上的文字、按鈕提示、輸入框提示，換成英文；
//   之後畫面更新也會跟著換（MutationObserver）。切回繁中就把原本的字放回去。
//   使用者和 AI 寫的內容（目標、AI 回覆、檔名…）放在 translate="no" 的區塊裡，不會被換。
// - 終端機和 PDF：makeTr() 給一個翻譯函式，lang 是 en 才會換。
// 選的語言存在 ~/.claude-codex-collab/settings.json，下次打開沿用；網頁也會記在 localStorage。

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { EN_DICT } from "./i18n-en.mjs";
import { ICON_EMOJI, iconCss } from "./icons.mjs";

export const LANGS = ["zh", "en"];
export const normLang = (x) => {
  const s = String(x ?? "").trim().toLowerCase();
  if (!s) return null;
  if (s === "en" || s.startsWith("en-") || s === "english") return "en";
  if (s === "zh" || s.startsWith("zh") || s === "繁中" || s === "tw") return "zh";
  return null;
};

function settingsFile(env = process.env) {
  const base = env.COLLAB_ACCOUNTS_DIR ? path.dirname(path.resolve(env.COLLAB_ACCOUNTS_DIR)) : path.join(os.homedir(), ".claude-codex-collab");
  return path.join(base, "settings.json");
}
function readSettings() {
  try {
    const s = JSON.parse(readFileSync(settingsFile(), "utf8"));
    return s && typeof s === "object" ? s : {};
  } catch {
    return {};
  }
}
/** 存下來的語言（沒存過就是 null） */
export function savedLang() {
  return normLang(readSettings().lang);
}
/** 存語言；失敗不要緊（下次就用預設） */
export function saveLang(lang) {
  const l = normLang(lang);
  if (!l) return { ok: false, error: "lang 要是 zh 或 en" };
  try {
    const f = settingsFile();
    mkdirSync(path.dirname(f), { recursive: true });
    const s = readSettings();
    s.lang = l;
    writeFileSync(f, JSON.stringify(s, null, 2) + "\n", "utf8");
    return { ok: true, lang: l };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}
/** 存下來的音效設定 { on, vol }（沒存過就是 null） */
export function savedSound() {
  const x = readSettings().sound;
  if (!x || typeof x !== "object") return null;
  const vol = Number(x.vol);
  return { on: x.on !== false, vol: Number.isFinite(vol) ? Math.max(0, Math.min(1, vol)) : 0.5 };
}
/** 存音效設定：on 是開關，vol 是 0～1 的音量 */
export function saveSound(body) {
  const on = body?.on;
  const vol = Number(body?.vol);
  if (typeof on !== "boolean" || !Number.isFinite(vol) || vol < 0 || vol > 1) return { ok: false, error: "sound 要有 on（true/false）和 vol（0～1）" };
  try {
    const f = settingsFile();
    mkdirSync(path.dirname(f), { recursive: true });
    const s = readSettings();
    s.sound = { on, vol: Math.round(vol * 100) / 100 };
    writeFileSync(f, JSON.stringify(s, null, 2) + "\n", "utf8");
    return { ok: true, sound: s.sound };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}
/** 頁面一開始用的音效設定（放進 <!--SOSOUND--> 的位置；沒存過就讓頁面看 localStorage） */
export function soundScript() {
  const s = savedSound();
  return s ? "<script>window.__SOUND__=" + JSON.stringify(s) + "</script>" : "";
}
/** 終端機用：--lang、存的設定、系統語言，依序 */
export function pickLang(flag, env = process.env) {
  const f = normLang(flag);
  if (f) return f;
  const s = savedLang();
  if (s) return s;
  const sys = normLang(env.COLLAB_LANG) || normLang(String(env.LC_ALL || env.LC_MESSAGES || env.LANG || "").split(".")[0].replace("_", "-"));
  return sys === "en" ? "en" : "zh";
}

/** 把翻譯表的文字拆成 { exact, frag } */
export function parseDict(text) {
  const exact = {};
  const frag = {};
  for (const raw of String(text).split("\n")) {
    if (!raw.trim() || raw.trimStart().startsWith("#")) continue;
    const i = raw.indexOf(" => ");
    if (i < 0) continue;
    let zh = raw.slice(0, i);
    const en = raw.slice(i + 4);
    const isExact = zh.startsWith("=");
    if (isExact) zh = zh.slice(1);
    zh = zh.trim();
    if (!zh) continue;
    if (isExact) exact[zh] = en.trim();
    else frag[zh] = en;
    if (!isExact && !(zh in exact)) exact[zh] = en.trim();
  }
  // 畫面上的 emoji 圖示會換成 Lucide 圖示，文字裡就沒有 emoji 了：把「📄 文件」也記成「文件」
  const lead = new RegExp("^(?:" + Object.keys(ICON_EMOJI).join("|") + ")\\uFE0F?\\s*");
  for (const [map, trim] of [[exact, true], [frag, false]]) {
    for (const [zh, en] of Object.entries(map)) {
      if (!lead.test(zh)) continue;
      const k = zh.replace(lead, "");
      if (k && !(k in map)) map[k] = trim ? en.replace(lead, "").trim() : en.replace(lead, "");
    }
  }
  return { exact, frag };
}

// 這個函式也會原封不動放進網頁裡執行，所以只能用它自己的參數，不能用外面的變數
function makeTranslator(dict) {
  const exact = dict.exact, frag = dict.frag;
  const keys = Object.keys(frag).sort((a, b) => b.length - a.length);
  const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const big = keys.length ? new RegExp(keys.map(esc).join("|"), "g") : null;
  const HAS = /[　-〿㐀-鿿豈-﫿＀-￯]/;
  const CJK = /[㐀-鿿豈-﫿]/g;
  const PAT = [
    [/^目標：\s*/g, "Goal: "],
    [/^第\s*(\d+)\s*$/g, "Round $1"],
    [/第\s*(\d+)\s*輪審查通過，之前被退回\s*(\d+)\s*次。/g, "Passed review in round $1, after being sent back $2×."],
    [/第\s*(\d+)\s*輪審查通過，一次就過。/g, "Passed review in round $1, on the first try."],
    [/總共\s*(\d+)\s*棒，AI 工作\s*/g, "$1 turns in total, AI work "],
    [/最久的是第\s*(\d+)\s*棒（([^，）]+)，([^）]+)），/g, "The longest was turn $1 ($2, $3), "],
    [/程式碼一共\s*\+(\d+)\s*−(\d+)\s*行，動到\s*(\d+)\s*個檔案。/g, "Code: +$1 −$2 lines in total, $3 files touched."],
    [/有\s*(\d+)\s*棒失敗：/g, "$1 turns failed: "],
    [/第\s*(\d+)\s*輪：通過/g, "Round $1: passed"],
    [/第\s*(\d+)\s*輪：退回/g, "Round $1: sent back"],
    [/本專案已通過\s*(\S+?)\s*的驗收/g, "This project passed $1's acceptance"],
    [/變更\s*(\d+)\s*個檔案/g, "changed $1 files"],
    [/以下摘自第\s*(\d+)\s*棒\s*(\S+?)\s*的規劃（AI 的陳述）：/g, "From $2's plan in turn $1 (the AI's own words):"],
    [/(\S+?)\s*於第\s*(\d+)\s*棒確認符合驗收標準。/g, "$1 confirmed in turn $2 that it meets the acceptance criteria."],
    [/（示範）/g, " (demo)"],
    [/由\s*(Claude|Codex|Gemini)\s*擔任/g, "$1 is the PM"],
    [/共\s*(\d+)\s*筆/g, "$1 entries"],
    [/（大約\s*([^（）]+?)\s*恢復）/g, " (back around $1)"],
    [/大約\s*(\S+?)\s*恢復/g, "back around $1"],
    [/第\s*(\d+)\s*頁／共\s*(\d+)\s*頁/g, "Page $1 of $2"],
    [/第\s*(\d+)\s*\/\s*(\d+)\s*次/g, "Round $1 of $2"],
    [/第\s*(\d+)\s*批/g, "wave $1"],
    [/第\s*(\d+)\s*棒/g, "turn $1"],
    [/第\s*(\d+)\s*輪/g, "round $1"],
    [/第\s*(\d+)\s*章/g, "section $1"],
    [/第\s*(\d+)\s*頁/g, "page $1"],
    [/(\d+)\s*分\s*(\d+)\s*秒/g, "$1m $2s"],
    [/(\d+)\s*小時\s*(\d+)\s*分/g, "$1h $2m"],
    [/(\d+(?:\.\d+)?)\s*秒/g, "$1s"],
    [/(\d+)\s*分鐘/g, "$1 min"],
    [/(\d+)\s*小時/g, "$1 h"],
    [/(\d+)\s*個子代理/g, "$1 sub-agents"],
    [/(\d+)\s*個檔案/g, "$1 files"],
    [/(\d+)\s*個問題/g, "$1 problems"],
    [/(\d+)\s*棒/g, "$1 turns"],
    [/(\d+)\s*輪/g, "$1 rounds"],
    [/(\d+)\s*次/g, "$1×"],
    [/(\d+)\s*則/g, "$1 notes"],
    [/(\d+)\s*筆/g, "$1 entries"],
    [/(\d+)\s*項/g, "$1 items"],
    [/(\d+)\s*行/g, "$1 lines"],
    [/(\d+)\s*字/g, "$1 chars"],
    [/(\d+)\s*個/g, "$1"],
    [/(\d+)\s*號/g, "#$1"],
  ];
  const cache = new Map();
  // 換成英文時，前後是字母、數字或中文才補空白（括號、標點旁邊不補）
  const NOSP_BEFORE = /[\s(\[{（「『“"'·/\-]/;
  const NOSP_AFTER = /[\s)\]}）」』”"',.;:!?、，。：；！？·/%\-]/;
  function pad(en, off, str, len) {
    const a = str[off - 1], b = str[off + len];
    return (a && !NOSP_BEFORE.test(a) && !/^[\s,.;:!?)]/.test(en) ? " " : "") + en + (b && !NOSP_AFTER.test(b) && !/\s$/.test(en) ? " " : "");
  }
  function punct(s) {
    return s
      .replace(/，/g, ", ").replace(/、/g, ", ").replace(/。/g, ". ").replace(/：/g, ": ").replace(/；/g, "; ")
      .replace(/！/g, "! ").replace(/？/g, "? ").replace(/（/g, " (").replace(/）/g, ") ")
      .replace(/[「『“]/g, " \u0002").replace(/[」』”]/g, "\u0003 ")
      .replace(/／/g, " / ").replace(/～/g, "~").replace(/　/g, " ").replace(/＋/g, "+").replace(/．/g, " · ").replace(/｜/g, " | ")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\s*\u0002\s*/g, " \"").replace(/\s*\u0003/g, "\"")
      .replace(/ +([,.;:!?)%])(?!\w)/g, "$1").replace(/\( +/g, "(")
      .replace(/([,;:]) *([,.;:])/g, "$2").replace(/\. *\./g, ".")
      .replace(/ *\n */g, "\n").replace(/^ +| +$/g, "")
      .replace(/\(\s*\)/g, "").replace(/[ \t]{2,}/g, " ");
  }
  function tr(s) {
    if (s == null) return s;
    s = String(s);
    if (!HAS.test(s)) return s;
    const hit = cache.get(s);
    if (hit !== undefined) return hit;
    const lead = /^\s*/.exec(s)[0];
    const tail = /\s*$/.exec(s)[0];
    const core = s.slice(lead.length, s.length - tail.length);
    let out;
    if (Object.prototype.hasOwnProperty.call(exact, core)) out = exact[core];
    else {
      out = core;
      for (const [re, rep] of PAT) out = out.replace(re, (...m) => pad(rep.replace(/\$(\d)/g, (_, i) => m[+i]), m[m.length - 2], m[m.length - 1], m[0].length));
      if (big) out = out.replace(big, (m, off, str) => pad(frag[m], off, str, m.length));
      out = punct(out);
      // 大部分還是中文（多半是使用者或 AI 寫的內容）：保留原文，不要換成中英夾雜
      const before = (core.match(CJK) || []).length;
      const after = (out.match(CJK) || []).length;
      if (after && before >= 4 && after / before > 0.35) out = core;
    }
    out = lead + out + tail;
    if (cache.size > 4000) cache.clear();
    cache.set(s, out);
    return out;
  }
  return tr;
}

let dictCache = null;
const dict = () => (dictCache ??= parseDict(EN_DICT));
/** Node 這邊用：lang 不是 en 就原樣回傳 */
export function makeTr(lang) {
  if (normLang(lang) !== "en") return (s) => s;
  return makeTranslator(dict());
}
/** 終端機輸出也翻成英文（console.log 之類的字串參數） */
export function translateConsole() {
  if (console.__soTr) return;
  console.__soTr = true;
  let tr = null;
  for (const k of ["log", "error", "warn", "info"]) {
    const orig = console[k].bind(console);
    // 每次輸出時才看語言：中途切換也跟著變
    console[k] = (...args) => {
      if (process.env.SOCOLLAB_LANG !== "en") return orig(...args);
      tr ??= makeTr("en");
      return orig(...args.map((a) => (typeof a === "string" ? tr(a) : a)));
    };
  }
}
/** AI 工單前面加的語言說明 */
export function langNote(lang) {
  return normLang(lang) === "en"
    ? "【Language / 語言】The user reads English. Write everything people will read in English: replies, plans, reviews, PM messages, summaries, task lists, and files you write for people (README, notes, reports). Translate the Chinese section headings in this ticket into English too. Keep exact keywords the program looks for (APPROVED, case IDs like A01, JSON keys, \"- [ ]\") unchanged.\n\n"
    : "";
}

/**
 * 放進網頁的語言切換程式。
 * - window.__LANG__（伺服器填的）→ localStorage → window.__LANG_DEFAULT__（離線報告當時的語言）→ 瀏覽器語言，決定一開始用哪個
 * - window.SoLang.set("en"|"zh") 切換；.t(文字) 翻一段字；.lang 目前語言
 * - 頁面可以設 window.__LANG_SAVE__ = (lang) => {...} 把選擇存到伺服器
 * - 有 id="lang-toggle" 的按鈕會自動變成切換按鈕
 */
export function i18nScript(initial) {
  const d = dict();
  const init = normLang(initial);
  return `(function(){
var DICT=${JSON.stringify(d).replace(/</g, "\\u003c")};
var tr=(${makeTranslator.toString()})(DICT);
var ICO=${JSON.stringify(ICON_EMOJI)};
var ICO_RE=new RegExp("("+Object.keys(ICO).join("|")+")\\uFE0F?","g");
var ICO_SKIP="script,style,textarea,code,pre,kbd,svg,title,[data-noicon],.md-doc,.md,[contenteditable=true]";
(function(){try{var st=document.createElement("style");st.id="so-icons";st.textContent=${JSON.stringify(iconCss()).replace(/</g, "\\u003c")};(document.head||document.documentElement).appendChild(st);}catch(e){}})();
// 介面上的 emoji 換成 Lucide 圖示（使用者和 AI 寫的內容不換）
function icoSkip(p){if(!p||!p.closest)return true;if(p.closest(ICO_SKIP))return true;var t=p.closest("[translate]");return !!(t&&t.getAttribute("translate")==="no"&&t.id!=="lang-toggle");}
function icoText(n){
  var d=n.data;if(!d)return false;ICO_RE.lastIndex=0;if(!ICO_RE.test(d))return false;
  var p=n.parentNode;if(!p||p.nodeType!==1)return false;
  if(p.closest&&p.closest("option,select")){n.data=d.replace(ICO_RE,"").replace(/^\\s+/,"");return true;}
  if(icoSkip(p))return false;
  var en=p.childNodes.length===1&&p.hasAttribute("data-en")?p.getAttribute("data-en").replace(ICO_RE,"").replace(/^\\s+/,""):null;
  if(en!==null)p.removeAttribute("data-en");
  var f=document.createDocumentFragment(),last=0,m;ICO_RE.lastIndex=0;
  var txt=function(t){if(!t)return;if(en!==null&&/\\S/.test(t)){var sp=document.createElement("span");sp.setAttribute("data-en",en);sp.textContent=t;f.appendChild(sp);en=null;}else f.appendChild(document.createTextNode(t));};
  while((m=ICO_RE.exec(d))){txt(d.slice(last,m.index));var i=document.createElement("i");i.className="ico ico-"+ICO[m[1]];i.setAttribute("aria-hidden","true");f.appendChild(i);last=ICO_RE.lastIndex;}
  txt(d.slice(last));
  p.replaceChild(f,n);return true;
}
function ico(root){
  if(!root)return;
  if(root.nodeType===3){icoText(root);return;}
  if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
  var w=document.createTreeWalker(root,4,null),n,list=[];
  while((n=w.nextNode())){ICO_RE.lastIndex=0;if(ICO_RE.test(n.data))list.push(n);}
  for(var k=0;k<list.length;k++)icoText(list[k]);
}
var KEY="socollab.lang";
function norm(x){x=String(x||"").toLowerCase();return x.indexOf("en")===0?"en":x.indexOf("zh")===0?"zh":null;}
var lang=${init ? JSON.stringify(init) : "null"}||norm(window.__LANG__);
if(!lang){try{lang=norm(localStorage.getItem(KEY));}catch(e){}}
if(!lang)lang=norm(window.__LANG_DEFAULT__);
if(!lang)lang=norm(navigator.language)==="en"?"en":"zh";
// translate="no" 裡面還能用 translate="yes" 標出系統自己寫的字（例如 AI 回覆裡排好的表頭），最近的那個說了算
var SKIP="script,style,textarea,code,pre,kbd,[data-noi18n],[contenteditable=true]";
function tno(el){var c=el.closest("[translate]");return !!(c&&c.getAttribute("translate")==="no");}
// 屬性（提示字、說明）只略過使用者/AI 的內容；輸入框本身的提示字還是要翻
var SKIPA="script,style,code,pre,kbd,[data-noi18n],[contenteditable=true]";
var ATTRS=["title","placeholder","aria-label","alt"];
var orig={confirm:window.confirm,alert:window.alert,prompt:window.prompt};
function skip(el){return !el||!el.closest||!!el.closest(SKIP)||tno(el);}
function skipA(el){return !el||!el.closest||!!el.closest(SKIPA)||tno(el);}
function doText(n){
  if(n.__en!==undefined&&n.data===n.__en)return;
  var p=n.parentElement;
  if(skip(p))return;
  // 程式組出來的句子可以直接附英文：<li data-en="English">中文</li>；屬性用 data-en-title、data-en-placeholder…
  var t=p&&p.childNodes.length===1&&p.hasAttribute&&p.hasAttribute("data-en")?p.getAttribute("data-en"):tr(n.data);
  if(t!==n.data){n.__zh=n.data;n.__en=t;n.data=t;}else{n.__zh=undefined;n.__en=undefined;}
}
function doAttrs(el){
  if(skipA(el))return;
  for(var i=0;i<ATTRS.length;i++){var a=ATTRS[i];if(!el.hasAttribute(a))continue;var v=el.getAttribute(a);
    var m=el.__i18n||(el.__i18n={});var r=m[a];if(r&&r.en===v)continue;
    var t=el.hasAttribute("data-en-"+a)?el.getAttribute("data-en-"+a):tr(v);if(t!==v){m[a]={zh:v,en:t};el.setAttribute(a,t);}else delete m[a];}
  if(el.tagName==="INPUT"&&/^(button|submit|reset)$/i.test(el.type)){var vv=el.value,m2=el.__i18n||(el.__i18n={});if(!(m2.value&&m2.value.en===vv)){var tv=tr(vv);if(tv!==vv){m2.value={zh:vv,en:tv};el.value=tv;}}}
}
function walk(root){
  if(!root)return;
  if(root.nodeType===3){doText(root);return;}
  if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
  if(root.nodeType===1){doAttrs(root);if(skip(root)&&!root.querySelector("[translate=yes]"))return;}
  var w=document.createTreeWalker(root,5,null),n;
  while((n=w.nextNode())){if(n.nodeType===3)doText(n);else doAttrs(n);}
}
function unwalk(root){
  var w=document.createTreeWalker(root,5,null),n;
  while((n=w.nextNode())){
    if(n.nodeType===3){if(n.__en!==undefined&&n.data===n.__en)n.data=n.__zh;n.__en=undefined;n.__zh=undefined;}
    else if(n.__i18n){var m=n.__i18n;for(var a in m){if(a==="value"){if(n.value===m[a].en)n.value=m[a].zh;}else if(n.getAttribute(a)===m[a].en)n.setAttribute(a,m[a].zh);}n.__i18n=undefined;}
  }
}
var mo=null,busy=false;
function observe(){
  if(mo)return;
  mo=new MutationObserver(function(list){
    if(busy)return;busy=true;
    var en=lang==="en";
    try{for(var i=0;i<list.length;i++){var r=list[i];
      if(r.type==="characterData"){if(r.target.parentNode&&icoText(r.target))continue;if(en)doText(r.target);}
      else if(r.type==="attributes"){if(en)doAttrs(r.target);}
      else for(var j=0;j<r.addedNodes.length;j++){var a=r.addedNodes[j];ico(a);if(en&&a.parentNode)walk(a);else if(en&&a.nodeType===1)walk(a);}}
    }finally{busy=false;}
  });
  mo.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS.concat(["value"])});
}
function patch(on){
  if(on){
    window.confirm=function(m){return orig.confirm.call(window,tr(m));};
    window.alert=function(m){return orig.alert.call(window,tr(m));};
    window.prompt=function(m,d){return orig.prompt.call(window,tr(m),d);};
  }else{window.confirm=orig.confirm;window.alert=orig.alert;window.prompt=orig.prompt;}
}
if(window.Notification&&!window.Notification.__so){var N=window.Notification;var W=function(t,o){if(lang==="en"){t=tr(t);if(o&&o.body)o=Object.assign({},o,{body:tr(o.body)});}return new N(t,o);};
  W.__so=true;try{Object.defineProperty(W,"permission",{get:function(){return N.permission;}});}catch(e){}W.requestPermission=function(){return N.requestPermission.apply(N,arguments);};window.Notification=W;}
function button(){
  var b=document.getElementById("lang-toggle");if(!b)return;
  b.setAttribute("translate","no");
  b.textContent=lang==="en"?"🌐 Chinese":"🌐 English";
  b.title=lang==="en"?"Switch to Traditional Chinese":"Switch to English";
  b.setAttribute("aria-label",b.title);
}
function apply(){
  document.documentElement.lang=lang==="en"?"en":"zh-Hant";
  busy=true;try{ico(document.documentElement);}finally{busy=false;}
  if(lang==="en"){patch(true);busy=true;try{walk(document.documentElement);}finally{busy=false;}}
  else{patch(false);unwalk(document.documentElement);}
  observe();
  button();
}
window.SoLang={get lang(){return lang;},t:function(s){return lang==="en"?tr(s):s;},tr:tr,
  set:function(l){l=norm(l)||"zh";if(l===lang)return;lang=l;try{localStorage.setItem(KEY,l);}catch(e){}
    var go=function(){apply();try{window.dispatchEvent(new CustomEvent("solang",{detail:l}));}catch(e){}};
    // 切換語言時整頁交叉淡入淡出（瀏覽器支援、動態沒關才有）
    var calm=(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)||(document.body&&document.body.classList.contains("still"));
    if(document.startViewTransition&&!calm){try{document.startViewTransition(go);}catch(e){go();}}else go();
    try{if(window.__LANG_SAVE__)window.__LANG_SAVE__(l);}catch(e){}}};
function start(){
  var b=document.getElementById("lang-toggle");
  if(b&&!b.__so){b.__so=true;b.addEventListener("click",function(){window.SoLang.set(lang==="en"?"zh":"en");});}
  apply();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();`;
}
