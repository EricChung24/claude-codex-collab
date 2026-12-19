// ── 檔案架構節點圖 ─────────────────────────────────────────────
// 比喻：把工作資料夾畫成一張地鐵路線圖。資料夾和檔案是一個個「站」（節點），
// 實線是「誰裝在誰裡面」，虛線是「這個檔案引用了那個檔案」（import、require、<script src>…）。
// 這次任務新增的站是綠色、改過的是橘色、刪掉的是紅色虛框；最新一棒動到的會一閃一閃。
// 可以拖節點、拖背景移動、滾輪或按鈕縮放，點一下看細節。
//
// 伺服器端：scanTree() 掃資料夾（只看檔名和大小，引用只讀小的程式檔），不碰 .git、node_modules、.collab。
// 頁面端：FILEMAP_CSS / FILEMAP_HTML / FILEMAP_JS 放進儀表板。

import { lstatSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { ICON_SVG } from "./icons.mjs";

const SKIP_DIRS = new Set([".git", "node_modules", ".collab", "__pycache__", ".venv", "venv", ".next", ".nuxt", ".cache", ".turbo", ".svelte-kit", ".idea", ".vscode"]);
const CODE_EXT = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".vue", ".svelte", ".html", ".htm", ".css", ".scss", ".less", ".py"]);
const RESOLVE_EXT = ["", ".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".json", ".vue", ".svelte", ".css", ".scss", ".py"];
export const TREE_LIMITS = { maxNodes: 600, perDir: 80, maxDepth: 12, maxEdges: 1500, readMax: 200 * 1024 };

/** 從一段程式碼找出它引用的路徑（只找相對路徑和網頁裡的本機檔案；套件名稱不算） */
export function findRefs(text, ext) {
  const out = new Set();
  const add = (x) => { if (x && x.length < 300 && !/^(https?:|data:|mailto:|#|\/\/)/i.test(x)) out.add(x.split(/[?#]/)[0]); };
  const t = String(text);
  if ([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".vue", ".svelte", ".html", ".htm"].includes(ext)) {
    for (const m of t.matchAll(/\b(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]/g)) if (/^[./]/.test(m[1])) add(m[1]);
    for (const m of t.matchAll(/\bimport\s*\(?\s*['"]([^'"]+)['"]/g)) if (/^[./]/.test(m[1])) add(m[1]);
    for (const m of t.matchAll(/\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) if (/^[./]/.test(m[1])) add(m[1]);
  }
  if ([".html", ".htm", ".vue", ".svelte"].includes(ext)) {
    for (const m of t.matchAll(/<(?:script|img|source|iframe)\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)) add(m[1]);
    for (const m of t.matchAll(/<link\b[^>]*?\bhref\s*=\s*["']([^"']+)["']/gi)) add(m[1]);
    for (const m of t.matchAll(/<a\b[^>]*?\bhref\s*=\s*["']([^"']+\.html?)["']/gi)) add(m[1]);
  }
  if ([".css", ".scss", ".less", ".html", ".htm", ".vue", ".svelte"].includes(ext)) {
    for (const m of t.matchAll(/@import\s+(?:url\()?\s*['"]?([^'")\s;]+)/g)) add(m[1]);
    for (const m of t.matchAll(/url\(\s*['"]?([^'")]+\.(?:png|jpe?g|gif|svg|webp|woff2?|ttf|otf))['"]?\s*\)/gi)) add(m[1]);
  }
  if (ext === ".py") {
    for (const m of t.matchAll(/^\s*from\s+(\.+[\w.]*|[\w.]+)\s+import\b/gm)) out.add("py:" + m[1]);
    for (const m of t.matchAll(/^\s*import\s+([\w.]+)/gm)) out.add("py:" + m[1]);
  }
  return [...out];
}

/** 把一個引用變成工作資料夾裡的路徑（找不到就回 null） */
function resolveRef(ref, fromRel, has) {
  const dir = path.posix.dirname(fromRel);
  let cands = [];
  if (ref.startsWith("py:")) {
    const r = ref.slice(3);
    const dots = /^\.+/.exec(r)?.[0].length ?? 0;
    const mod = r.slice(dots).replace(/\./g, "/");
    let base = dots ? dir : "";
    for (let i = 1; i < dots; i++) base = path.posix.dirname(base);
    const p = path.posix.join(base === "." ? "" : base, mod);
    cands = [p + ".py", p + "/__init__.py"];
    if (!dots) cands.push(path.posix.join(dir, mod) + ".py");
  } else {
    const p = ref.startsWith("/") ? ref.slice(1) : path.posix.join(dir, ref);
    for (const e of RESOLVE_EXT) cands.push(p + e);
    for (const e of RESOLVE_EXT.slice(1)) cands.push(p + "/index" + e);
  }
  for (let c of cands) {
    c = path.posix.normalize(c).replace(/^\.\//, "");
    if (c.startsWith("..")) continue;
    if (has.has(c) && c !== fromRel) return c;
  }
  return null;
}

/**
 * 掃工作資料夾，回傳節點和連線：
 * { name, nodes: [{ id, name, dir, parent, size, depth, more? }], edges: [[from, to]], files, dirs, truncated }
 * id 是相對路徑（用 / 分隔），根資料夾的 id 是 ""。
 */
export function scanTree(root, limits = {}) {
  const L = { ...TREE_LIMITS, ...limits };
  const nodes = [{ id: "", name: path.basename(path.resolve(root)) || "/", dir: true, parent: null, depth: 0 }];
  let files = 0, dirs = 0, truncated = false;
  const queue = [["", 0]];
  while (queue.length) {
    const [rel, depth] = queue.shift();
    if (depth >= L.maxDepth) continue;
    let names;
    try { names = readdirSync(path.join(root, rel)); } catch { continue; }
    const entries = [];
    for (const n of names) {
      if (SKIP_DIRS.has(n)) continue;
      const r = rel ? rel + "/" + n : n;
      let st;
      try { st = lstatSync(path.join(root, r)); } catch { continue; }
      if (st.isSymbolicLink()) continue; // 不跟著捷徑走，免得跑出資料夾
      entries.push({ n, r, dir: st.isDirectory(), size: st.isFile() ? st.size : 0 });
    }
    entries.sort((a, b) => (a.dir === b.dir ? a.n.localeCompare(b.n) : a.dir ? -1 : 1));
    let shown = 0;
    for (const e of entries) {
      if (nodes.length >= L.maxNodes || shown >= L.perDir) {
        const left = entries.length - shown;
        nodes.push({ id: (rel ? rel + "/" : "") + "…", name: "…", dir: false, parent: rel, depth: depth + 1, more: left });
        truncated = true;
        break;
      }
      shown++;
      nodes.push({ id: e.r, name: e.n, dir: e.dir, parent: rel, depth: depth + 1, size: e.size });
      if (e.dir) { dirs++; queue.push([e.r, depth + 1]); } else files++;
    }
  }
  // 引用：只讀小的程式檔
  const has = new Set(nodes.filter((x) => !x.dir && !x.more).map((x) => x.id));
  const edges = [];
  const seen = new Set();
  for (const nd of nodes) {
    if (nd.dir || nd.more || edges.length >= L.maxEdges) continue;
    const ext = path.extname(nd.name).toLowerCase();
    if (!CODE_EXT.has(ext) || nd.size > L.readMax) continue;
    let text;
    try { text = readFileSync(path.join(root, nd.id), "utf8"); } catch { continue; }
    for (const ref of findRefs(text, ext)) {
      const to = resolveRef(ref, nd.id, has);
      const k = nd.id + "\n" + to;
      if (to && !seen.has(k)) { seen.add(k); edges.push([nd.id, to]); }
      if (edges.length >= L.maxEdges) break;
    }
  }
  return { name: nodes[0].name, nodes, edges, files, dirs, truncated };
}

const svgIcon = (name) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICON_SVG[name] || "") + "</svg>";

export const FILEMAP_CSS = String.raw`
  .fmbox .modal-in.fm { width: min(1280px, 96vw); height: min(860px, 92vh); display: flex; flex-direction: column; padding: 0; overflow: hidden; }
  .fm-head { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 10px 14px; border-bottom: 1px solid var(--line); }
  .fm-head b { font-size: 16px; }
  .fm-head .msg { flex: 1 1 200px; }
  .fm-tools { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; padding: 8px 14px; border-bottom: 1px solid var(--line); font-size: 13px; }
  .fm-tools input[type=search] { font: inherit; padding: 6px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg, transparent); color: var(--ink); width: 200px; }
  .fm-tools label { display: inline-flex; gap: 5px; align-items: center; cursor: pointer; color: var(--muted); }
  .fm-tools .sp { flex: 1; }
  .fm-tools .ib { width: 32px; height: 32px; padding: 0; display: inline-grid; place-items: center; }
  .fm-tools .ib svg { width: 16px; height: 16px; }
  .fm-main { position: relative; flex: 1; min-height: 0; display: flex; }
  .fm-canvas { flex: 1; min-width: 0; position: relative; overflow: hidden; touch-action: none; cursor: grab; background:
    radial-gradient(circle, color-mix(in srgb, var(--ink) 10%, transparent) 1px, transparent 1.2px) 0 0 / 22px 22px; }
  .fm-canvas.panning { cursor: grabbing; }
  .fm-canvas svg { width: 100%; height: 100%; display: block; user-select: none; }
  .fm-link { fill: none; stroke: color-mix(in srgb, var(--ink) 28%, transparent); stroke-width: 1.4; }
  .fm-ref { fill: none; stroke: var(--fm-ref); stroke-width: 1.3; stroke-dasharray: 5 4; opacity: .55; }
  .fm-ref.hot { opacity: 1; stroke-width: 2; }
  .fm-link.hot { stroke: color-mix(in srgb, var(--ink) 60%, transparent); stroke-width: 2; }
  .fm.no-refs .fm-ref { display: none; }
  .fm-node { cursor: pointer; }
  .fm-node rect.box { fill: var(--card); stroke: color-mix(in srgb, var(--ink) 30%, transparent); stroke-width: 1.2; }
  .fm-node.dir rect.box { fill: color-mix(in srgb, var(--ink) 7%, var(--card)); stroke-width: 1.6; }
  .fm-node text { font: 12.5px/1 ui-monospace, Consolas, "Noto Sans Mono CJK TC", monospace; fill: var(--ink); dominant-baseline: central; pointer-events: none; }
  .fm-node .ico { color: var(--muted); }
  .fm-node.dir .ico { color: var(--warning); }
  .fm-node .tog { fill: var(--muted); font-size: 11px; }
  .fm-node.st-add rect.box { stroke: var(--success); stroke-width: 2.2; fill: color-mix(in srgb, var(--success) 16%, var(--card)); }
  .fm-node.st-mod rect.box { stroke: var(--warning); stroke-width: 2.2; fill: color-mix(in srgb, var(--warning) 14%, var(--card)); }
  .fm-node.st-del rect.box { stroke: var(--danger); stroke-width: 2; stroke-dasharray: 5 3; fill: color-mix(in srgb, var(--danger) 10%, var(--card)); }
  .fm-node.st-del text { text-decoration: line-through; opacity: .75; }
  .fm-node.has-st rect.box { filter: drop-shadow(0 0 6px color-mix(in srgb, var(--ink) 18%, transparent)); }
  .fm-node.fresh rect.box { animation: fm-pulse 1.4s ease-in-out infinite; }
  .fm-node.sel rect.box { stroke: var(--codex-hi); stroke-width: 2.6; }
  .fm-node.hit rect.box { stroke: var(--warning); stroke-width: 2.6; }
  .fm-node.dim, .fm-link.dim, .fm-ref.dim { opacity: .22; }
  .fm-node.more rect.box { stroke-dasharray: 3 3; }
  .fm-node.dragging { cursor: grabbing; }
  @keyframes fm-pulse { 50% { filter: drop-shadow(0 0 10px var(--warning)); } }
  @media (prefers-reduced-motion: reduce) { .fm-node.fresh rect.box { animation: none; } }
  body.still .fm-node.fresh rect.box { animation: none; }
  .fm-side { width: 290px; flex: 0 0 auto; border-left: 1px solid var(--line); padding: 12px 14px; overflow: auto; font-size: 13px; }
  .fm-side[hidden] { display: none; }
  .fm-side h3 { margin: 0 0 6px; font-size: 15px; word-break: break-all; }
  .fm-side .path { color: var(--muted); word-break: break-all; margin-bottom: 8px; font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
  .fm-side .tag { display: inline-block; font-size: 12px; padding: 2px 8px; border-radius: 999px; margin: 0 4px 6px 0; border: 1px solid var(--line); }
  .fm-side .tag.add { color: var(--success); border-color: var(--success); } .fm-side .tag.mod { color: var(--warning); border-color: var(--warning); } .fm-side .tag.del { color: var(--danger); border-color: var(--danger); } .fm-side .tag.fresh { color: var(--warning); border-color: var(--warning); }
  .fm-side h4 { margin: 10px 0 4px; font-size: 13px; color: var(--muted); font-weight: 600; }
  .fm-side ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 3px; }
  .fm-side li button { all: unset; cursor: pointer; font-family: ui-monospace, Consolas, monospace; font-size: 12px; color: var(--ink); word-break: break-all; }
  .fm-side li button:hover, .fm-side li button:focus-visible { text-decoration: underline; }
  .fm-side .btn { margin-top: 10px; }
  .fm-legend { display: flex; gap: 12px; flex-wrap: wrap; padding: 6px 14px; border-top: 1px solid var(--line); font-size: 12px; color: var(--muted); }
  .fm-legend i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; vertical-align: -2px; margin-right: 4px; border: 2px solid; }
  .fm-legend .l-add { border-color: var(--success); } .fm-legend .l-mod { border-color: var(--warning); } .fm-legend .l-del { border-color: var(--danger); border-style: dashed; } .fm-legend .l-fresh { border-color: var(--warning); }
  .fm-legend .l-mdot { width: 8px !important; height: 8px !important; border-radius: 50% !important; border: 0 !important; background: linear-gradient(90deg, var(--claude) 50%, var(--info) 50%); }
  .fm-tools select { font: inherit; font-size: 12px; padding: 3px 6px; border-radius: 8px; border: 1px solid var(--line2, var(--line)); background: var(--panel, transparent); color: inherit; }
  .fm-legend .l-ref { width: 18px; height: 0; border-width: 1px 0 0; border-style: dashed; border-color: var(--fm-ref); border-radius: 0; }
  .fm-empty { position: absolute; inset: 0; display: grid; place-items: center; color: var(--muted); font-size: 14px; pointer-events: none; text-align: center; padding: 20px; }
  @media (max-width: 760px) { .fm-side { position: absolute; right: 0; bottom: 0; left: 0; width: auto; max-height: 45%; border-left: 0; border-top: 1px solid var(--line); background: var(--card); } .fm-tools input[type=search] { width: 140px; } }
`;

export const FILEMAP_HTML = String.raw`<div class="modal fmbox" id="fmbox" hidden role="dialog" aria-modal="true" aria-labelledby="fm-title">
  <div class="modal-in fm" id="fm">
    <div class="fm-head"><b id="fm-title">🕸 檔案架構</b><span class="msg" id="fm-stat"></span><button class="btn" id="fm-refresh" title="重新掃一次工作資料夾">重新整理</button><button class="btn" id="fm-close">關閉</button></div>
    <div class="fm-tools">
      <input type="search" id="fm-q" placeholder="找檔案…" data-en-placeholder="Find a file…" aria-label="找檔案">
      <label><input type="checkbox" id="fm-refs" checked>引用線</label>
      <label><input type="checkbox" id="fm-changed">只看改過的</label>
      <select id="fm-mod" aria-label="只看某個模組" title="只看某個模組動過的檔案（照子代理的標籤、實作回報裡的案號）" hidden><option value="">全部模組</option></select>
      <span class="sp"></span>
      <button class="btn ib" id="fm-zin" title="放大" aria-label="放大">` + svgIcon("zoom-in") + String.raw`</button>
      <button class="btn ib" id="fm-zout" title="縮小" aria-label="縮小">` + svgIcon("zoom-out") + String.raw`</button>
      <button class="btn ib" id="fm-fit" title="整張放進畫面" aria-label="整張放進畫面">` + svgIcon("maximize") + String.raw`</button>
    </div>
    <div class="fm-main">
      <div class="fm-canvas" id="fm-canvas"><svg id="fm-svg" xmlns="http://www.w3.org/2000/svg"><defs><marker id="fm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--fm-ref)"/></marker></defs><g id="fm-view"><g id="fm-links"></g><g id="fm-refl"></g><g id="fm-nodes" translate="no"></g></g></svg><div class="fm-empty" id="fm-empty" hidden></div></div>
      <aside class="fm-side" id="fm-side" hidden></aside>
    </div>
    <div class="fm-legend"><span><i class="l-add"></i>這次新增</span><span><i class="l-mod"></i>這次修改</span><span><i class="l-del"></i>這次刪除</span><span><i class="l-fresh"></i>最新一棒動到的</span><span><i class="l-ref"></i>引用（import、&lt;script src&gt;…）</span><span><i class="l-mdot"></i>右上角的小圓點：哪個模組動過它</span><span>拖節點、拖背景移動，滾輪縮放，點資料夾的 ▸ 收合</span></div>
  </div>
</div>`;

export const FILEMAP_JS = String.raw`
// ─────────── 檔案架構節點圖 ───────────
const FM = (() => {
  const ICO = { dir: ` + JSON.stringify(svgIcon("folder")) + String.raw`, file: ` + JSON.stringify(svgIcon("file-text")) + String.raw` };
  const NODE_H = 26, GAP_X = 56, GAP_Y = 10;
  let data = null, view = { x: 40, y: 40, k: 1 }, pos = new Map(), moved = new Map(), collapsed = new Set(), sel = null, status = new Map(), fresh = new Set();
  let fmods = new Map(), modOnly = ""; // 檔案 → 哪些模組動過它（A、B…）；modOnly：只看哪個模組
  let kids = new Map(), byId = new Map(), refsOut = new Map(), refsIn = new Map(), shown = new Set();
  const en = () => document.documentElement.lang === "en";
  const T = (zh, e) => (en() ? e : zh);
  const textW = (s) => { let w = 0; for (const ch of String(s)) w += /[\u2E80-\uFFFF]/.test(ch) ? 13 : 7.4; return Math.ceil(w); };
  const nodeW = (n) => 44 + textW(n.more ? moreLabel(n) : n.name) + (n.dir ? 14 : 0);
  const moreLabel = (n) => T("還有 " + n.more + " 個", n.more + " more");
  function changes() {
    const s = (typeof lastState !== "undefined" && lastState) || (typeof SNAP !== "undefined" && SNAP) || {};
    status = new Map(); fresh = new Set();
    const ch = (s.summary && s.summary.changes) || {};
    for (const f of ch.added || []) status.set(f, "add");
    for (const f of ch.modified || []) status.set(f, "mod");
    for (const f of ch.deleted || []) status.set(f, "del");
    const last = [...(s.turns || [])].reverse().find((t) => t.role === "code" && t.changes && t.status !== "running");
    if (last) for (const k of ["added", "modified", "deleted"]) for (const f of last.changes[k] || []) fresh.add(f);
    // 檔案屬於哪些模組：子代理的標籤（放回的檔案、負責的檔案），加上實作回報裡同一行寫到的案號和檔名
    fmods = new Map();
    const add = (f, L) => { if (!f || !L) return; if (!fmods.has(f)) fmods.set(f, new Set()); fmods.get(f).add(L); };
    for (const t of s.turns || []) {
      for (const w of t.workers || []) for (const f of (w.put && w.put.length ? w.put : w.files) || []) add(f, w.mod);
      if (t.role !== "code" || !t.changes || !t.text) continue;
      const files = [...(t.changes.added || []), ...(t.changes.modified || [])];
      for (const line of String(t.text).split("\n")) {
        const ids = line.match(/(^|[^A-Za-z0-9])[A-Z]\d{2,3}(?![0-9])/g);
        if (!ids) continue;
        for (const f of files) if (line.includes(f) || line.includes(f.split("/").pop())) for (const id of ids) add(f, id.replace(/^[^A-Z]/, "")[0]);
      }
    }
    const sel2 = $("fm-mod");
    const mods = (s.modules || []).filter((m) => [...fmods.values()].some((set) => set.has(m.letter)));
    sel2.hidden = mods.length < 2;
    sel2.innerHTML = '<option value="">' + T("全部模組", "All modules") + "</option>" + mods.map((m) => '<option value="' + esc(m.letter) + '">' + esc(m.letter + " " + m.name) + "</option>").join("");
    if (modOnly && !mods.some((m) => m.letter === modOnly)) modOnly = "";
    sel2.value = modOnly;
  }
  // 這個節點跟選的模組有沒有關係（資料夾：底下有沒有）
  function inMod(n) {
    if (!modOnly) return true;
    if (!n.dir) return Boolean(fmods.get(n.id) && fmods.get(n.id).has(modOnly));
    const pre = n.id ? n.id + "/" : "";
    for (const [f, set] of fmods) if (f.startsWith(pre) && set.has(modOnly)) return true;
    return false;
  }
  function prepare(tree) {
    data = { ...tree, nodes: tree.nodes.slice() };
    byId = new Map(data.nodes.map((n) => [n.id, n]));
    changes();
    // 刪掉的檔案已經不在資料夾裡：補一個虛框節點，掛在它原本的資料夾下（資料夾也不在了就掛在最上層）
    for (const [f, st] of status) {
      if (st !== "del" || byId.has(f)) continue;
      let parent = f.includes("/") ? f.slice(0, f.lastIndexOf("/")) : "";
      if (!byId.has(parent)) parent = "";
      const n = { id: f, name: f.split("/").pop(), dir: false, parent, ghost: true };
      data.nodes.push(n); byId.set(f, n);
    }
    kids = new Map();
    for (const n of data.nodes) if (n.parent != null) { if (!kids.has(n.parent)) kids.set(n.parent, []); kids.get(n.parent).push(n); }
    refsOut = new Map(); refsIn = new Map();
    for (const [a, b] of data.edges || []) {
      if (!refsOut.has(a)) refsOut.set(a, []); refsOut.get(a).push(b);
      if (!refsIn.has(b)) refsIn.set(b, []); refsIn.get(b).push(a);
    }
  }
  // 資料夾底下有沒有改過的東西（只看改過的時候要留著它）
  function touched(n) {
    if (status.has(n.id)) return true;
    if (!n.dir) return false;
    const pre = n.id ? n.id + "/" : "";
    for (const f of status.keys()) if (f.startsWith(pre)) return true;
    return false;
  }
  // 由左到右的樹狀排列：每個葉子一列，資料夾放在它底下那幾列的中間
  function layout() {
    pos = new Map(); shown = new Set();
    const onlyChanged = $("fm-changed").checked;
    let row = 0;
    const place = (n, x) => {
      shown.add(n.id);
      const list = collapsed.has(n.id) ? [] : (kids.get(n.id) || []).filter((c) => (!onlyChanged || touched(c)) && inMod(c));
      const w = nodeW(n);
      if (!list.length) { pos.set(n.id, { x, y: row * (NODE_H + GAP_Y), w }); row++; return; }
      const cx = x + w + GAP_X;
      const ys = list.map((c) => { place(c, cx); return pos.get(c.id).y; });
      pos.set(n.id, { x, y: (ys[0] + ys[ys.length - 1]) / 2, w });
    };
    place(byId.get(""), 0);
    for (const [id, p] of moved) if (pos.has(id)) Object.assign(pos.get(id), p);
  }
  const P = (id) => pos.get(id);
  function linkPath(a, b) {
    const x1 = a.x + a.w, y1 = a.y + NODE_H / 2, x2 = b.x, y2 = b.y + NODE_H / 2, mx = (x1 + x2) / 2;
    return "M" + x1 + " " + y1 + "C" + mx + " " + y1 + " " + mx + " " + y2 + " " + x2 + " " + y2;
  }
  function refPath(a, b) {
    const x1 = a.x + a.w / 2, y1 = a.y + NODE_H / 2, x2 = b.x + b.w / 2, y2 = b.y + NODE_H / 2;
    const dx = x2 - x1, dy = y2 - y1, bend = Math.max(30, Math.min(140, Math.hypot(dx, dy) / 3));
    const ex = x2 - Math.sign(dx || 1) * Math.min(b.w / 2, Math.abs(dx)), ey = y2;
    return "M" + x1 + " " + (y1 + (dy >= 0 ? 6 : -6)) + "Q" + ((x1 + x2) / 2 + bend) + " " + ((y1 + y2) / 2) + " " + ex + " " + ey;
  }
  function hotSet() {
    const h = new Set();
    if (!sel) return h;
    h.add(sel);
    for (const x of refsOut.get(sel) || []) h.add(x);
    for (const x of refsIn.get(sel) || []) h.add(x);
    return h;
  }
  function drawEdges() {
    const hot = hotSet();
    let L = "", R = "";
    for (const n of data.nodes) {
      if (n.parent == null || !shown.has(n.id) || !shown.has(n.parent)) continue;
      const on = sel && (n.id === sel || n.parent === sel);
      L += '<path class="fm-link' + (on ? " hot" : sel ? " dim" : "") + '" d="' + linkPath(P(n.parent), P(n.id)) + '"/>';
    }
    for (const [a, b] of data.edges || []) {
      if (!shown.has(a) || !shown.has(b)) continue;
      const on = sel && (a === sel || b === sel);
      R += '<path class="fm-ref' + (on ? " hot" : sel ? " dim" : "") + '" marker-end="url(#fm-arrow)" d="' + refPath(P(a), P(b)) + '"/>';
    }
    $("fm-links").innerHTML = L;
    $("fm-refl").innerHTML = R;
    for (const g of $("fm-nodes").children) g.classList.toggle("dim", !!sel && !hot.has(g.dataset.id) && g.dataset.id !== sel);
  }
  function nodeSvg(n) {
    const p = P(n.id), st = status.get(n.id) || (n.ghost ? "del" : "");
    const cls = ["fm-node", n.dir ? "dir" : "file", st ? "st-" + st + " has-st" : "", fresh.has(n.id) ? "fresh" : "", n.more ? "more" : "", sel === n.id ? "sel" : ""].join(" ");
    const label = n.more ? moreLabel(n) : n.name;
    const tog = n.dir && (kids.get(n.id) || []).length ? '<text class="tog" x="' + (p.w - 12) + '" y="' + NODE_H / 2 + '">' + (collapsed.has(n.id) ? "▸" : "▾") + "</text>" : "";
    const ms = n.dir ? [] : [...(fmods.get(n.id) || [])].sort().slice(0, 3);
    const dots = ms.map((L, i) => '<circle class="fm-mdot" cx="' + (p.w - 8 - i * 9) + '" cy="5" r="3.2" fill="' + modColor(L) + '"><title>' + T("模組 ", "Module ") + esc(L) + "</title></circle>").join("");
    return '<g class="' + cls + '" data-id="' + esc(n.id) + '" transform="translate(' + p.x + " " + p.y + ')"><rect class="box" rx="8" width="' + p.w + '" height="' + NODE_H + '"/>' + dots +
      '<svg class="ico" x="9" y="6" width="14" height="14">' + (n.dir ? ICO.dir : ICO.file) + "</svg>" +
      '<text x="30" y="' + NODE_H / 2 + '">' + esc(label) + "</text>" + tog + "<title>" + esc(n.id || data.name) + "</title></g>";
  }
  function drawNodes() {
    let h = "";
    for (const n of data.nodes) if (shown.has(n.id)) h += nodeSvg(n);
    $("fm-nodes").innerHTML = h;
  }
  function applyView() { $("fm-view").setAttribute("transform", "translate(" + view.x + " " + view.y + ") scale(" + view.k + ")"); }
  function draw() {
    if (!data) return;
    layout(); drawNodes(); drawEdges(); applyView();
    const changed = [...status.keys()].length;
    $("fm-stat").textContent = T(data.files + " 個檔案、" + data.dirs + " 個資料夾、" + (data.edges || []).length + " 條引用" + (changed ? "，這次改了 " + changed + " 個" : "") + (data.truncated ? "（檔案太多，只畫一部分）" : ""),
      data.files + " files, " + data.dirs + " folders, " + (data.edges || []).length + " references" + (changed ? ", " + changed + " changed this task" : "") + (data.truncated ? " (too many files; showing part)" : ""));
    const empty = data.nodes.length <= 1;
    $("fm-empty").hidden = !empty;
    if (empty) $("fm-empty").textContent = T("工作資料夾還是空的，AI 開始動手後這裡就會長出節點。", "The work folder is still empty; nodes appear here once the AI starts building.");
  }
  function fit() {
    if (!pos.size) return;
    const box = $("fm-canvas").getBoundingClientRect();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pos.values()) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x + p.w); y1 = Math.max(y1, p.y + NODE_H); }
    const k = Math.max(0.2, Math.min(1.4, Math.min((box.width - 60) / (x1 - x0 || 1), (box.height - 60) / (y1 - y0 || 1))));
    view = { k, x: (box.width - (x1 - x0) * k) / 2 - x0 * k, y: (box.height - (y1 - y0) * k) / 2 - y0 * k };
    applyView();
  }
  function zoomAt(f, cx, cy) {
    const k = Math.max(0.15, Math.min(3, view.k * f));
    const r = k / view.k;
    view = { k, x: cx - (cx - view.x) * r, y: cy - (cy - view.y) * r };
    applyView();
  }
  function center(id) {
    const p = P(id); if (!p) return;
    const box = $("fm-canvas").getBoundingClientRect();
    view.x = box.width / 2 - (p.x + p.w / 2) * view.k; view.y = box.height / 2 - (p.y + NODE_H / 2) * view.k;
    applyView();
  }
  function fmtSize(b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : b >= 1024 ? Math.round(b / 1024) + " KB" : b + " B"; }
  function side() {
    const box = $("fm-side");
    const n = sel != null ? byId.get(sel) : null;
    if (!n) { box.hidden = true; return; }
    const st = status.get(n.id) || (n.ghost ? "del" : "");
    const tags = (st ? '<span class="tag ' + st + '">' + T({ add: "這次新增", mod: "這次修改", del: "這次刪除" }[st], { add: "Added this task", mod: "Changed this task", del: "Deleted this task" }[st]) + "</span>" : "") +
      (fresh.has(n.id) ? '<span class="tag fresh">' + T("最新一棒動到", "Touched in the latest turn") + "</span>" : "") +
      (fmods.get(n.id) ? '<div class="lbs">' + [...fmods.get(n.id)].sort().map((L) => modChip((typeof lastState !== "undefined" && lastState) || (typeof SNAP !== "undefined" && SNAP) || {}, L)).join("") + "</div>" : "");
    const list = (ids) => ids && ids.length ? "<ul>" + ids.map((x) => '<li><button type="button" data-go="' + esc(x) + '">' + esc(x) + "</button></li>").join("") + "</ul>" : '<div class="msg">' + T("沒有", "None") + "</div>";
    let h = "<h3 translate=\"no\">" + esc(n.more ? moreLabel(n) : n.name || data.name) + "</h3>" + '<div class="path" translate="no">' + esc(n.id ? n.id + (n.dir ? "/" : "") : T("（工作資料夾）", "(work folder)")) + "</div>" + tags;
    if (n.dir) {
      const c = kids.get(n.id) || [];
      h += "<h4>" + T("裡面", "Inside") + "</h4><div>" + T(c.filter((x) => x.dir).length + " 個資料夾、" + c.filter((x) => !x.dir && !x.more).length + " 個檔案", c.filter((x) => x.dir).length + " folders, " + c.filter((x) => !x.dir && !x.more).length + " files") + "</div>";
    } else if (!n.more) {
      if (n.size != null) h += "<h4>" + T("大小", "Size") + "</h4><div>" + fmtSize(n.size) + "</div>";
      h += "<h4>" + T("引用了", "References") + "</h4>" + list(refsOut.get(n.id));
      h += "<h4>" + T("被誰引用", "Referenced by") + "</h4>" + list(refsIn.get(n.id));
      if (st) h += '<button class="btn" type="button" id="fm-diff">' + T("看這次改了什麼", "See what changed") + "</button>";
    }
    box.innerHTML = h;
    box.hidden = false;
    for (const b of box.querySelectorAll("[data-go]")) b.addEventListener("click", () => select(b.dataset.go, true));
    const d = $("fm-diff");
    if (d) d.addEventListener("click", () => openDiff("summary", n.id));
  }
  function select(id, go) {
    if (id != null && !shown.has(id)) {
      // 被收起來了：把上面的資料夾都打開
      let p = byId.get(id) && byId.get(id).parent;
      while (p != null) { collapsed.delete(p); p = byId.get(p) ? byId.get(p).parent : null; }
      if ($("fm-changed").checked && !touched(byId.get(id))) $("fm-changed").checked = false;
      draw();
    }
    sel = id;
    for (const g of $("fm-nodes").children) g.classList.toggle("sel", g.dataset.id === sel);
    drawEdges(); side();
    if (go) center(id);
  }
  // ── 拖曳、移動、縮放 ──
  const canvas = $("fm-canvas");
  const pts = new Map();
  let act = null; // { kind: "pan"|"node"|"pinch", ... }
  const local = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, local(e));
    if (pts.size === 2) { const [a, b] = [...pts.values()]; act = { kind: "pinch", d: Math.hypot(a.x - b.x, a.y - b.y), k: view.k }; return; }
    const g = e.target.closest && e.target.closest(".fm-node");
    const p = local(e);
    if (g) { const q = P(g.dataset.id); act = { kind: "node", id: g.dataset.id, g, sx: p.x, sy: p.y, ox: q.x, oy: q.y, moved: false, tog: e.target.classList.contains("tog") || (p.x - view.x) / view.k > q.x + q.w - 22 }; }
    else { act = { kind: "pan", sx: p.x, sy: p.y, vx: view.x, vy: view.y, moved: false }; canvas.classList.add("panning"); }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId) || !act) return;
    const p = local(e);
    pts.set(e.pointerId, p);
    if (act.kind === "pinch" && pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt((act.k * d / act.d) / view.k, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    const dx = p.x - act.sx, dy = p.y - act.sy;
    if (!act.moved && Math.hypot(dx, dy) < 4) return;
    act.moved = true;
    if (act.kind === "pan") { view.x = act.vx + dx; view.y = act.vy + dy; applyView(); }
    else if (act.kind === "node") {
      const q = P(act.id);
      q.x = act.ox + dx / view.k; q.y = act.oy + dy / view.k;
      moved.set(act.id, { x: q.x, y: q.y });
      act.g.setAttribute("transform", "translate(" + q.x + " " + q.y + ")");
      act.g.classList.add("dragging");
      drawEdges();
    }
  });
  const end = (e) => {
    pts.delete(e.pointerId);
    if (!act) return;
    const a = act;
    if (pts.size === 0) act = null;
    canvas.classList.remove("panning");
    if (a.kind === "node") {
      a.g.classList.remove("dragging");
      if (!a.moved) {
        const n = byId.get(a.id);
        if (n && n.dir && a.tog && (kids.get(n.id) || []).length) { if (collapsed.has(n.id)) collapsed.delete(n.id); else collapsed.add(n.id); draw(); select(a.id); }
        else select(a.id);
      }
    } else if (a.kind === "pan" && !a.moved) select(null);
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("dblclick", (e) => {
    const g = e.target.closest && e.target.closest(".fm-node.dir");
    if (!g) return;
    const id = g.dataset.id;
    if (collapsed.has(id)) collapsed.delete(id); else collapsed.add(id);
    draw(); select(id);
  });
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); const p = local(e); zoomAt(Math.exp(-e.deltaY * 0.0015), p.x, p.y); }, { passive: false });
  const mid = () => { const r = canvas.getBoundingClientRect(); return [r.width / 2, r.height / 2]; };
  $("fm-zin").addEventListener("click", () => zoomAt(1.25, ...mid()));
  $("fm-zout").addEventListener("click", () => zoomAt(0.8, ...mid()));
  $("fm-fit").addEventListener("click", fit);
  $("fm-refs").addEventListener("change", () => $("fm").classList.toggle("no-refs", !$("fm-refs").checked));
  $("fm-changed").addEventListener("change", () => { moved.clear(); draw(); fit(); });
  $("fm-q").addEventListener("input", () => {
    const q = $("fm-q").value.trim().toLowerCase();
    for (const g of $("fm-nodes").children) g.classList.toggle("hit", !!q && g.dataset.id.toLowerCase().includes(q));
  });
  $("fm-q").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const q = $("fm-q").value.trim().toLowerCase();
    const n = q && data && data.nodes.find((x) => x.id.toLowerCase().includes(q));
    if (n) select(n.id, true);
  });
  async function load() {
    if (typeof SNAP !== "undefined" && SNAP) return SNAP.tree || null;
    const r = await fetch("/api/tree?t=" + encodeURIComponent(token), { cache: "no-store" });
    const d = await r.json();
    return d && d.ok ? d.tree : null;
  }
  async function open() {
    $("fmbox").hidden = false;
    $("fm-close").focus();
    $("fm-stat").textContent = T("讀取中…", "Loading…");
    let tree = null;
    try { tree = await load(); } catch {}
    if (!tree) { data = null; $("fm-nodes").innerHTML = $("fm-links").innerHTML = $("fm-refl").innerHTML = ""; $("fm-stat").textContent = ""; $("fm-empty").hidden = false; $("fm-empty").textContent = T("這份紀錄沒有附檔案架構。", "This record has no file map."); return; }
    prepare(tree);
    if (sel != null && !byId.has(sel)) sel = null;
    draw();
    fit();
    side();
  }
  $("fm-refresh").addEventListener("click", () => { moved.clear(); open(); });
  $("fm-refresh").hidden = typeof SNAP !== "undefined" && !!SNAP;
  const close = () => { $("fmbox").hidden = true; };
  $("fm-close").addEventListener("click", close);
  $("fmbox").addEventListener("click", (e) => { if (e.target.id === "fmbox") close(); });
  // 用捕捉階段：差異視窗疊在上面時，Esc 只關差異視窗
  document.addEventListener("keydown", (e) => {
    if ($("fmbox").hidden || !$("diffbox").hidden) return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) { if (e.key === "Escape") close(); return; }
    if (e.key === "Escape") close();
    else if (e.key === "+" || e.key === "=") zoomAt(1.25, ...mid());
    else if (e.key === "-") zoomAt(0.8, ...mid());
    else if (e.key === "0") fit();
  }, true);
  // 只看某個模組（下拉選單，或在分工表、任務清單點模組名牌）
  function setModule(L) {
    modOnly = L || "";
    $("fm-mod").value = modOnly;
    if (data && !$("fmbox").hidden) { draw(); fit(); }
  }
  $("fm-mod").addEventListener("change", () => setModule($("fm-mod").value));
  return { open, prepare, setModule, layout: () => { layout(); return pos; }, modulesOf: () => fmods };
})();
$("fm-open").addEventListener("click", () => FM.open());
`;
