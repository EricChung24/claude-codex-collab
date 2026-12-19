// 控制台的「分支圖」視窗：一列一個提交，左邊是彩色的分支線和圓點，右邊是提交訊息、作者、時間。
// 分支名、tag、HEAD 用膠囊／子彈形的小名牌標在訊息前面；點一列展開看改了哪些檔案，再點檔名看逐行差異。
// 資料由 lib/gitgraph.mjs 用「只讀」的 git 指令讀出來，不會切分支、提交或推送。
// 這段程式會放進控制台網頁（String.raw 樣板），所以裡面不能用反引號和錢字號加大括號。

import { FONT_UI } from "./theme.mjs";

export const GIT_CSS = String.raw`
  /* ── 分支圖 ── */
  .gg-wrap { padding: 12px 14px 16px; font: 14px/1.5 ${FONT_UI}; }
  .gg-wrap code, .gg-row .gg-h { font-family: ui-monospace, Consolas, monospace; }
  .gg-top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin: 0 0 10px; }
  .gg-src { display: inline-flex; padding: 3px; gap: 3px; border-radius: 999px; border: 1px solid var(--line2, var(--line)); background: color-mix(in srgb, var(--line) 30%, transparent); }
  .gg-src button { border: 0; background: transparent; color: var(--muted); font: inherit; font-size: 12px; padding: 4px 12px; border-radius: 999px; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }
  .gg-src button.on { background: var(--card-solid, var(--card)); color: var(--ink); box-shadow: 0 0 0 1px var(--line2, var(--line)); }
  .gg-meta { color: var(--muted); font-size: 12px; display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .gg-tip { color: var(--muted); font-size: 12px; margin: 0 0 8px; line-height: 1.6; }
  .gg-list { border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
  .gg-row { display: grid; grid-template-columns: var(--gw, 28px) minmax(0, 1fr) minmax(70px, 120px) 86px 64px; align-items: center; min-height: 30px; padding-right: 10px; cursor: pointer; border-top: 1px solid color-mix(in srgb, var(--line) 45%, transparent); }
  .gg-row:first-child { border-top: 0; }
  .gg-row:hover { background: color-mix(in srgb, var(--line) 30%, transparent); }
  .gg-row.open { background: color-mix(in srgb, var(--code) 10%, transparent); }
  .gg-row:focus-visible { outline: 2px solid var(--code); outline-offset: -2px; }
  .gg-row svg { display: block; height: 30px; overflow: visible; }
  .gg-row .gg-m { min-width: 0; display: flex; align-items: center; gap: 6px; padding: 0 8px 0 2px; }
  .gg-row .gg-s { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
  .gg-row.wt .gg-s { color: var(--muted); font-style: italic; }
  .gg-row .gg-an, .gg-row .gg-at { color: var(--muted); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .gg-row .gg-h { font: 12px/1 var(--mono, ui-monospace, monospace); color: var(--muted); text-align: right; }
  .gg-refs { display: inline-flex; gap: 4px; flex: 0 0 auto; }
  .gg-det .gg-cont { position: absolute; left: 0; top: 0; height: 100%; pointer-events: none; }
  .gg-det { position: relative; padding: 10px 14px 12px calc(var(--gw, 28px) + 2px); border-top: 1px dashed var(--line); background: color-mix(in srgb, var(--code) 5%, transparent); }
  .gg-det .gg-msg { white-space: pre-wrap; font-size: 13px; line-height: 1.6; margin: 0 0 8px; }
  .gg-det .gg-kv { display: flex; flex-wrap: wrap; gap: 6px 14px; color: var(--muted); font-size: 12px; margin: 0 0 8px; }
  .gg-det .gg-kv code { font-size: 12px; }
  .gg-det .gg-par { cursor: pointer; text-decoration: underline dotted; }
  .gg-det .files { display: flex; flex-wrap: wrap; gap: 6px; }
  .gg-more { padding: 8px 12px; color: var(--muted); font-size: 12px; border-top: 1px solid var(--line); }
  .gg-back { margin: 10px 14px; }

  /* 名牌：膠囊（全圓角）和子彈形（左邊圓、右邊尖） */
  .gpill { --c: var(--code); position: relative; display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; line-height: 1; white-space: nowrap; color: color-mix(in srgb, var(--c) 78%, var(--ink)); border: 1px solid color-mix(in srgb, var(--c) 55%, transparent); background: color-mix(in srgb, var(--c) 14%, transparent); max-width: 220px; overflow: hidden; text-overflow: ellipsis; }
  .gpill .ico { width: 12px; height: 12px; }
  .gpill.head { color: var(--card-solid); background: var(--c); border-color: var(--c); }
  .gpill.remote { border-style: dashed; }
  .gpill.bullet, .lb.lb-mod, .lb.lb-wave { border: 0; isolation: isolate; padding-right: 15px; border-radius: 999px 0 0 999px; background: color-mix(in srgb, var(--c, var(--mc, var(--line2))) 60%, transparent); clip-path: polygon(0 0, calc(100% - 9px) 0, 100% 50%, calc(100% - 9px) 100%, 0 100%); }
  .gpill.bullet::before, .lb.lb-mod::before, .lb.lb-wave::before { content: ""; position: absolute; inset: 1px; z-index: -1; border-radius: 999px 0 0 999px; background: linear-gradient(color-mix(in srgb, var(--c, var(--mc, var(--line2))) 16%, transparent), color-mix(in srgb, var(--c, var(--mc, var(--line2))) 16%, transparent)), var(--card-solid, var(--bg)); clip-path: polygon(0 0, calc(100% - 9.4px) 0, calc(100% - 0.6px) 50%, calc(100% - 9.4px) 100%, 0 100%); }
  .lb.lb-mod, .lb.lb-wave { position: relative; }
  .lb.lb-wave { --c: var(--muted); }

  /* 其他標籤也統一成膠囊 */
  .role, .badge, .tasks .mhead .ml, .tasks li .tid, .wt-tag { border-radius: 999px; }
  .tasks li .tid { padding: 3px 8px; }
  /* 子彈形被裁成尖角，外框（outline）會被切掉：選到的篩選改用底色加深 */
  .lbf button.lb.lb-mod.on, .tasks .mtools button.lb.lb-mod.on { outline: 0; }
  .lbf button.lb.lb-mod.on::before, .tasks .mtools button.lb.lb-mod.on::before { background: linear-gradient(color-mix(in srgb, var(--mc) 42%, transparent), color-mix(in srgb, var(--mc) 42%, transparent)), var(--card-solid, var(--bg)); }
  .role, .badge { padding: 2px 10px; }

  @media (max-width: 680px) {
    .gg-row { grid-template-columns: var(--gw, 28px) minmax(0, 1fr) 56px; }
    .gg-row .gg-an { display: none; }
    .gg-row .gg-at { display: none; }
    .gpill { max-width: 140px; }
  }
`;

export const GIT_JS = String.raw`
// ── 分支圖 ──
const GG = { src: "project", cache: {}, det: {}, open: "", scroll: 0 };
// 分支線：跟模組同一組 8 色
const GG_COLORS = ["var(--cat-7)", "var(--cat-1)", "var(--cat-3)", "var(--cat-4)", "var(--cat-6)", "var(--cat-5)", "var(--cat-2)", "var(--cat-8)"];
const GG_W = 14, GG_H = 30;
function ggEn() { return window.SoLang && SoLang.lang === "en"; }
function ggTime(at) {
  const d = new Date(at);
  if (isNaN(d)) return "";
  const p = (x) => String(x).padStart(2, "0");
  return d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}
function ggAgo(at) {
  const en = ggEn(), s = Math.max(0, (Date.now() - at) / 1000);
  if (s < 60) return en ? "just now" : "剛剛";
  if (s < 3600) return Math.floor(s / 60) + (en ? " min ago" : " 分鐘前");
  if (s < 86400) return Math.floor(s / 3600) + (en ? " h ago" : " 小時前");
  if (s < 86400 * 30) return Math.floor(s / 86400) + (en ? " d ago" : " 天前");
  return ggTime(at).split(" ")[0];
}
function ggUrl(q) {
  return "/api/git?t=" + encodeURIComponent(token) + Object.keys(q).map((k) => "&" + k + "=" + encodeURIComponent(q[k])).join("");
}
async function ggGet(q) {
  if (SNAP) {
    const g = SNAP.git || {};
    if (q.op === "graph") return (g.graphs || {})[q.src] || { ok: false, reason: "not-saved" };
    if (q.op === "commit") return (g.commits || {})[q.src + "|" + q.sha] || { ok: false, error: "not-saved" };
    const d = (g.diffs || {})[q.src + "|" + q.sha + "|" + q.f];
    return d ? Object.assign({ ok: true }, d) : { ok: false, note: ggEn() ? "This file's changes weren't saved in the report." : "這份報告沒有存這個檔案的差異。" };
  }
  try {
    const r = await fetch(ggUrl(q), { cache: "no-store" });
    return await r.json();
  } catch { return { ok: false, error: ggEn() ? "Lost the connection to the program" : "和程式的連線中斷了" }; }
}
/** 排線道：每個提交放在哪一條線、線怎麼分岔和合併（最新的在上面） */
function ggLayout(commits) {
  const lanes = [], rows = [];
  let width = 1;
  for (const c of commits) {
    const prev = lanes.slice();
    let col = lanes.indexOf(c.h);
    if (col < 0) { col = lanes.indexOf(null); if (col < 0) col = lanes.length; lanes[col] = c.h; }
    for (let i = 0; i < lanes.length; i++) if (i !== col && lanes[i] === c.h) lanes[i] = null;
    const outs = [];
    if (!c.p.length) lanes[col] = null;
    else {
      lanes[col] = c.p[0];
      for (let j = 1; j < c.p.length; j++) {
        let k = lanes.indexOf(c.p[j]);
        if (k < 0) { k = lanes.indexOf(null); if (k < 0) k = lanes.length; lanes[k] = c.p[j]; }
        outs.push(k);
      }
    }
    while (lanes.length && lanes[lanes.length - 1] == null) lanes.pop();
    width = Math.max(width, prev.length, lanes.length, col + 1);
    rows.push({ col, prev, next: lanes.slice(), outs, h: c.h });
  }
  return { rows, width };
}
function ggColor(i) { return GG_COLORS[i % GG_COLORS.length]; }
function ggSvg(r, width, c, isHead) {
  const x = (i) => GG_W / 2 + i * GG_W, mid = GG_H / 2;
  let p = "";
  const line = (d, col) => { p += '<path d="' + d + '" stroke="' + ggColor(col) + '" stroke-width="2" fill="none" stroke-linecap="round"/>'; };
  // 上半段：從上面下來的線
  for (let i = 0; i < r.prev.length; i++) {
    if (r.prev[i] == null) continue;
    if (r.prev[i] === r.h) line(i === r.col ? "M" + x(i) + " 0V" + mid : "M" + x(i) + " 0C" + x(i) + " " + mid * 0.8 + " " + x(r.col) + " " + mid * 0.5 + " " + x(r.col) + " " + mid, i);
    else if (r.next[i] === r.prev[i]) line("M" + x(i) + " 0V" + GG_H, i);
    else line("M" + x(i) + " 0V" + mid, i);
  }
  // 下半段：往上一版（parent）去的線
  for (let i = 0; i < r.next.length; i++) {
    if (r.next[i] == null) continue;
    if (i === r.col) line("M" + x(i) + " " + mid + "V" + GG_H, i);
    else if (r.outs.indexOf(i) >= 0) line("M" + x(r.col) + " " + mid + "C" + x(r.col) + " " + (mid + mid * 0.5) + " " + x(i) + " " + (mid + mid * 0.2) + " " + x(i) + " " + GG_H, i);
    else if (r.prev[i] !== r.next[i]) line("M" + x(i) + " " + mid + "V" + GG_H, i);
  }
  const col = ggColor(r.col), merge = c.p && c.p.length > 1;
  if (c.wt) p += '<circle cx="' + x(r.col) + '" cy="' + mid + '" r="4.5" fill="var(--card-solid)" stroke="' + col + '" stroke-width="2" stroke-dasharray="2 2"/>';
  else if (merge) p += '<circle cx="' + x(r.col) + '" cy="' + mid + '" r="5" fill="var(--card-solid)" stroke="' + col + '" stroke-width="2.5"/>';
  else p += '<circle cx="' + x(r.col) + '" cy="' + mid + '" r="4" fill="' + col + '"/>';
  if (isHead) p += '<circle cx="' + x(r.col) + '" cy="' + mid + '" r="8" fill="none" stroke="' + col + '" stroke-opacity=".45" stroke-width="2"/>';
  return '<svg width="' + (width * GG_W + 6) + '" height="' + GG_H + '" aria-hidden="true">' + p + "</svg>";
}
function ggPills(c, col) {
  const en = ggEn();
  return (c.refs || []).map((r) => {
    const style = ' style="--c:' + col + '"';
    if (r.t === "head") return '<span class="gpill head"' + style + ' title="' + (en ? "Where you are now" : "你現在在這裡") + '">HEAD</span>';
    if (r.t === "tag") return '<span class="gpill tag" style="--c:var(--warning)" title="tag"><i class="ico ico-tag"></i>' + esc(r.n) + "</span>";
    if (r.t === "remote") return '<span class="gpill remote bullet"' + style + ' title="' + (en ? "Remote branch" : "遠端分支") + '"><i class="ico ico-cloud"></i>' + esc(r.n) + "</span>";
    return '<span class="gpill bullet' + (r.cur ? " cur" : "") + '"' + style + ' title="' + (en ? "Branch" : "分支") + '"><i class="ico ico-git-branch"></i>' + esc(r.n) + "</span>";
  }).join("");
}
function ggReason(g) {
  const en = ggEn();
  const R = {
    "no-git": en ? "git wasn't found on this computer, so there's no branch graph. Install git (Windows: winget install Git.Git) and open this again." : "這台電腦找不到 git，所以畫不出分支圖。裝好 git（Windows：winget install Git.Git）再打開一次。",
    "not-repo": en ? "This work folder isn't a git project yet, so there are no branches to show. Switch to \"SoCollab versions\" above to see the version points of each turn." : "這個工作資料夾還不是 git 專案，沒有分支可以畫。可以切到上面的「SoCollab 版本點」看每一棒存的版本。",
    "no-versions": en ? "No SoCollab version points yet. They appear after a turn changes files." : "還沒有 SoCollab 版本點。等某一棒改了檔案就會出現。",
    "not-saved": en ? "This report didn't save the branch graph." : "這份報告沒有存分支圖。",
  };
  return R[g.reason] || g.error || (en ? "Couldn't read the history." : "讀不到紀錄。");
}
function ggRender() {
  const en = ggEn(), src = GG.src, g = GG.cache[src];
  const tab = (k, ic, zh, e) => '<button type="button" data-ggsrc="' + k + '" class="' + (src === k ? "on" : "") + '"><i class="ico ico-' + ic + '"></i>' + (en ? e : zh) + "</button>";
  let html = '<div class="gg-wrap"><div class="gg-top"><span class="gg-src" role="group">' + tab("project", "git-branch", "專案的 git", "Project git") + tab("versions", "history", "SoCollab 版本點", "SoCollab versions") + "</span>";
  if (g && g.ok) {
    const cur = g.branch ? '<span class="gpill bullet" style="--c:' + ggColor(0) + '"><i class="ico ico-git-branch"></i>' + esc(g.branch) + "</span>" : "";
    html += '<span class="gg-meta" translate="no"><b>' + esc(g.repo || "") + "</b>" + cur + "<span>" + g.commits.length + (g.more ? "+" : "") + (en ? " commits" : " 個提交") + "</span></span>";
  }
  html += "</div>";
  html += '<p class="gg-tip">' + (src === "versions"
    ? (en ? "Version points SoCollab saves after each turn, in this project's .collab folder. Click a row to see what changed." : "SoCollab 每一棒存的版本點，放在這個專案的 .collab 資料夾。點一列看改了什麼。")
    : (en ? "Read-only: this only looks at your git. It never switches branches, commits or pushes. Click a row to see the files it changed." : "只看不改：只讀你的 git，不會切分支、提交或推送。點一列看那次改了哪些檔案。")) + "</p>";
  if (!g) html += '<div class="note">' + (en ? "Loading…" : "讀取中…") + "</div>";
  else if (!g.ok) html += '<div class="note">' + esc(ggReason(g)) + "</div>";
  else if (!g.commits.length && !g.dirty) html += '<div class="note">' + (en ? "No commits yet." : "還沒有任何提交。") + "</div>";
  else {
    const list = (g.dirty ? [{ h: "WORKTREE", p: g.head ? [g.head] : [], wt: true, refs: [], s: en ? "Uncommitted changes (" + g.dirty + " files)" : "還沒提交的改動（" + g.dirty + " 個檔案）", an: "", at: 0 }] : []).concat(g.commits);
    const lay = ggLayout(list);
    const gw = Math.min(lay.width, 12) * GG_W + 10;
    html += '<div class="gg-list" style="--gw:' + gw + 'px">';
    list.forEach((c, i) => {
      const r = lay.rows[i], col = ggColor(r.col), open = GG.open === c.h;
      html += '<div class="gg-row' + (c.wt ? " wt" : "") + (open ? " open" : "") + '" tabindex="0" role="button" aria-expanded="' + open + '" data-ggsha="' + esc(c.wt ? "" : c.h) + '">' + ggSvg(r, lay.width, c, c.h === g.head) +
        '<span class="gg-m"><span class="gg-refs">' + ggPills(c, col) + '</span><span class="gg-s" translate="no" title="' + esc(c.s) + '">' + esc(c.s) + "</span></span>" +
        '<span class="gg-an" translate="no">' + esc(c.an) + '</span><span class="gg-at" title="' + esc(c.at ? ggTime(c.at) : "") + '">' + (c.at ? esc(ggAgo(c.at)) : "") + '</span><code class="gg-h">' + (c.wt ? "" : esc(c.h.slice(0, 7))) + "</code></div>";
      if (open) html += ggDetail(src, c.h, ggCont(r, lay.width));
    });
    if (g.more) html += '<div class="gg-more">' + (en ? "Showing the newest " + g.commits.length + ". For older ones, use git log in a terminal." : "只列出最新的 " + g.commits.length + " 個。更早的可以在終端機用 git log 看。") + "</div>";
    html += "</div>";
  }
  html += "</div>";
  const body = $("diff-body"), keep = body && !$("diffbox").hidden && GG.shown ? body.scrollTop : GG.scroll;
  openModal(en ? "🌿 Branches" : "🌿 分支圖", "", html);
  GG.shown = true;
  if (body) body.scrollTop = keep || 0;
}
/** 展開的那一列下面：分支線照樣往下畫，看起來沒有斷掉 */
function ggCont(r, width) {
  const w = width * GG_W + 6;
  let p = "";
  for (let i = 0; i < r.next.length; i++) if (r.next[i] != null) p += '<path d="M' + (GG_W / 2 + i * GG_W) + ' 0V10" stroke="' + ggColor(i) + '" stroke-width="2" vector-effect="non-scaling-stroke"/>';
  return '<svg class="gg-cont" width="' + w + '" viewBox="0 0 ' + w + ' 10" preserveAspectRatio="none" aria-hidden="true">' + p + "</svg>";
}
function ggDetail(src, sha, cont) {
  const en = ggEn(), d = GG.det[src + "|" + sha];
  cont = cont || "";
  if (!d) return '<div class="gg-det">' + cont + (en ? "Loading…" : "讀取中…") + "</div>";
  if (!d.ok) return '<div class="gg-det">' + cont + '<div class="note">' + esc(d.error || (en ? "Couldn't read this commit." : "讀不到這個提交。")) + "</div></div>";
  const cls = { A: "f-add", M: "f-mod", D: "f-del", R: "f-mod", C: "f-add", T: "f-mod" }, sign = { A: "+", M: "~", D: "−", R: "→", C: "+", T: "~" };
  const files = d.files.map((f) => '<button type="button" class="f ' + (cls[f.st] || "f-mod") + '" data-ggf="' + esc(f.path) + '" data-ggsha="' + esc(d.h) + '" title="' + esc(f.old ? f.old + " → " + f.path : f.path) + '">' + (sign[f.st] || "~") + " " + esc(f.path) + (f.add != null ? ' <small><span class="pa">+' + f.add + '</span> <span class="pd">−' + f.del + "</span></small>" : "") + "</button>").join("");
  const pars = d.p.map((p) => '<code class="gg-par" data-ggjump="' + esc(p) + '">' + esc(p.slice(0, 7)) + "</code>").join(" ");
  return '<div class="gg-det" translate="no">' + cont + '<p class="gg-msg">' + esc(d.msg || "") + '</p><div class="gg-kv"><span>' + (en ? "Author " : "作者 ") + "<b>" + esc(d.an) + "</b></span><span>" + esc(ggTime(d.at)) + "</span><span>" + (en ? "Commit " : "提交 ") + "<code>" + esc(d.h.slice(0, 12)) + "</code></span>" + (pars ? "<span>" + (d.p.length > 1 ? (en ? "Merge of " : "合併自 ") : (en ? "Parent " : "上一版 ")) + pars + "</span>" : "") + "</div>" +
    (d.files.length ? '<div class="files">' + files + "</div>" : '<div class="gg-kv">' + (en ? "No file changes." : "沒有改檔案。") + "</div>") +
    (d.more ? '<div class="gg-kv">' + (en ? "and " + d.more + " more files" : "還有 " + d.more + " 個檔案") + "</div>" : "") +
    (d.p.length > 1 ? '<div class="gg-kv">' + (en ? "Changes are shown against the first parent." : "差異是跟第一個上一版比。") + "</div>" : "") + "</div>";
}
async function openGit(src) {
  if (src) GG.src = src;
  GG.shown = false;
  ggRender();
  if (!GG.cache[GG.src] || !SNAP) {
    const g = await ggGet({ op: "graph", src: GG.src });
    GG.cache[GG.src] = g;
    ggRender();
  }
}
async function ggToggle(sha) {
  if (!sha) return;
  GG.open = GG.open === sha ? "" : sha;
  ggRender();
  const key = GG.src + "|" + sha;
  if (GG.open && !GG.det[key]) { GG.det[key] = await ggGet({ op: "commit", src: GG.src, sha }); ggRender(); }
}
async function ggDiff(sha, f) {
  const en = ggEn();
  GG.scroll = $("diff-body").scrollTop;
  const title = (en ? "Commit " + sha.slice(0, 7) + ": " : "提交 " + sha.slice(0, 7) + "：") + f;
  showDiff({ note: en ? "Loading…" : "讀取中…" }, title);
  const d = await ggGet({ op: "diff", src: GG.src, sha, f });
  showDiff(d && d.ok ? d : { error: (d && (d.error || d.note)) || (en ? "Couldn't read the changes." : "讀不到差異。") }, title, null);
  $("diff-body").insertAdjacentHTML("afterbegin", '<button type="button" class="btn gg-back" data-ggback="1">' + (en ? "← Back to branches" : "← 回分支圖") + "</button>");
}
document.addEventListener("click", (e) => {
  const t = e.target.closest ? e.target : null;
  if (!t) return;
  if (t.closest("#git-open")) { GG.open = ""; openGit(); return; }
  const s = t.closest("[data-ggsrc]");
  if (s) { GG.open = ""; openGit(s.getAttribute("data-ggsrc")); return; }
  const f = t.closest("[data-ggf]");
  if (f) { ggDiff(f.getAttribute("data-ggsha"), f.getAttribute("data-ggf")); return; }
  const j = t.closest("[data-ggjump]");
  if (j) {
    const sha = j.getAttribute("data-ggjump");
    const row = document.querySelector('.gg-row[data-ggsha="' + sha + '"]');
    if (row) { ggToggle(sha).then(() => { const r2 = document.querySelector('.gg-row[data-ggsha="' + sha + '"]'); if (r2) r2.scrollIntoView({ block: "center" }); }); }
    return;
  }
  if (t.closest("[data-ggback]")) { GG.shown = false; ggRender(); return; }
  const r = t.closest(".gg-row");
  if (r && !t.closest(".gg-det")) ggToggle(r.getAttribute("data-ggsha"));
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target && e.target.classList && e.target.classList.contains("gg-row")) { e.preventDefault(); ggToggle(e.target.getAttribute("data-ggsha")); }
});
`;
