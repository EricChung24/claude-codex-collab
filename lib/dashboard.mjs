// ── 本機儀表板 ───────────────────────────────────────────────
// 一個只用 Node 內建 http 的小網頁伺服器：
//   GET  /?t=<通行碼>          儀表板頁面
//   GET  /api/state?t=<通行碼>  目前狀態（JSON，頁面每秒來拿一次）
//   POST /api/stop?t=<通行碼>   緊急停止
//   POST /api/pause?t=<通行碼>  暫停／繼續（body: {"paused": true|false}）
//   POST /api/note?t=<通行碼>   插話給下一棒（body: {"text": "...", "to": "next"|"Claude"|"Codex"|"Gemini"}）
//   GET  /api/diff?t=<通行碼>&n=<第幾棒|summary>&f=<檔名>  某個檔案的逐行差異
//   GET  /api/git?t=<通行碼>&op=graph|commit|diff&src=project|versions&sha=&f=  分支圖（只讀 git）
//   POST /api/approval?t=<通行碼> 受保護的檔案：繼續或還原（body: {"decision": "continue"|"revert"}）
//   POST /api/switch?t=<通行碼>   沒額度時換誰（body: {"decision": "other"|"account:<名字>"|"retry"}）
//   POST /api/switchback?t=<通行碼> 換回被換下來的 AI（body: {"agent": "Claude"|"Codex"|"Gemini"}）
//   GET  /api/prompt?t=<通行碼>&n=<第幾棒>  那一棒實際交給 AI 的完整工單
//   GET  /api/report?t=<通行碼>  下載整份報告（單一 HTML 檔，可離線打開、可重播）
//   GET  /api/report.pdf?t=<通行碼>  正式結案報告（PDF，在本機產生）
//   GET  /api/new-project?t=<通行碼> 回到啟動頁開新專案（從啟動頁開的才有）
//   POST /api/pm?t=<通行碼>      跟 PM 說話（body: {"text": "..."}）
//   POST /api/spec?t=<通行碼>    規格書模式（body: {"action": "answer"|"start"|"skip"|"retry"|"save", "answers": {...}, "markdown": "..."}）
//   GET  /api/doc?t=<通行碼>&key=<prd|spec|project|imported|rules|handoff|log>  文件內容（頁面用 Markdown 排版顯示）
//   POST /api/milestone?t=<通行碼> 階段成果（body: {"action": "close"|"continue", "text": "..."}）
//   GET  /api/tree?t=<通行碼>     工作資料夾的檔案架構（節點和引用線）
//   POST /api/restore?t=<通行碼> 把工作資料夾退回到某個版本點（body: {"sha": "…"}；AI 正在動手時會拒絕）
//   POST /api/module?t=<通行碼>  改模組名稱或加新模組（body: {"letter": "B", "name": "後端與 API"}；letter 空白＝加一個新的）
//   POST /api/attach?t=<通行碼>&name=<檔名>  插話附件（body 是檔案本身，最多 8 MB），存到 .collab/attachments/
// 預設只開在 127.0.0.1（只有這台電腦自己連得到）。
// 通行碼是每次啟動隨機產生的，沒有它就看不到、也按不了停止。

import { FETCH_GUARD_JS } from "./netguard.mjs";
import { THEME_BOOT_JS, THEME_TOGGLE_JS, TOKENS_CSS } from "./tokens.mjs";
import { randomBytes, timingSafeEqual } from "node:crypto";
import http from "node:http";
import os from "node:os";
import { BEAM_JS, HUD_CSS, PHASE_FX_JS, EMBLEM_CLAUDE, EMBLEM_CODEX, EMBLEM_GEMINI, MINI_CLAUDE, MINI_CODEX, MINI_GEMINI, FONT_DISPLAY, FONT_MONO, FONT_UI, THEME_CSS } from "./theme.mjs";
import { TYPE_CSS } from "./type.mjs";
import { POLISH_CSS } from "./polish.mjs";
import { SKY_CSS, SKY_HTML, SKY_JS } from "./sky.mjs";
import { PM_CSS, PM_HTML, PM_JS } from "./pmui.mjs";
import { MD_CSS, MD_JS } from "./mdview.mjs";
import { serveFont } from "./fontserve.mjs";
import { MARK_ICON, logoImg } from "./brand.mjs";
import { i18nScript, normLang, saveLang, saveSound, soundScript } from "./i18n.mjs";
import { GAUGE_CSS, GAUGE_HTML, GAUGE_JS } from "./hud.mjs";
import { SFX_CSS, SFX_HTML, SFX_JS } from "./sfx.mjs";
import { OVERLAP_JS } from "./overlap.mjs";
import { TABS_CSS, TABS_HTML, TABS_JS } from "./tabs.mjs";
import { SMOOTH_CSS, SMOOTH_JS } from "./smooth.mjs";
import { ATTACH_MAX } from "./attach.mjs";
import { EMBLEM_BOT, MINI_BOT } from "./pixel.mjs";
import { FILEMAP_CSS, FILEMAP_HTML, FILEMAP_JS } from "./filemap.mjs";
import { ANNOTATE_CSS, ANNOTATE_HTML, ANNOTATE_JS } from "./annotate.mjs";
import { DESIGN_CSS } from "./design.mjs";
import { LABELS_CSS, LABELS_JS } from "./labels.mjs";
import { VERSIONS_CSS, VERSIONS_JS } from "./versions-ui.mjs";
import { GIT_CSS, GIT_JS } from "./gitgraph-ui.mjs";
import { SKILLS_CSS, SKILLS_JS } from "./skills-ui.mjs";
import { GUARD_CSS, GUARD_JS } from "./guard-ui.mjs";
import { SWARM_CSS, SWARM_JS } from "./swarm-ui.mjs";

// 同一個角色畫在兩個位置時，SVG 裡的 id 不能重複（漸層會抓錯、被藏起來的那份會讓另一份變透明）
const uidSvg = (svg, sfx) => svg.replace(/id="([\w-]+)"/g, `id="$1-${sfx}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-${sfx})`).replace(/href="#([\w-]+)"/g, `href="#$1-${sfx}"`);

export function startDashboard({ port, lan, getState, onStop, onPause, onNote, getDiff, getPrompt, getReport, getReportPdf, onApproval, onSwitch, onSwitchBack, getShot, onPm, onSpec, onMilestone, getDoc, onLang, onLearn, onAttach, getTree, onModule, onRestore, getGit, onSkill }) {
  const token = randomBytes(12).toString("hex");
  const host = lan ? "0.0.0.0" : "127.0.0.1";

  const okToken = (t) => {
    if (typeof t !== "string" || t.length !== token.length) return false;
    return timingSafeEqual(Buffer.from(t), Buffer.from(token));
  };

  // ── 即時推送（Server-Sent Events）──
  // 以前頁面每秒來拿一次全部狀態，AI 吐的字平均晚半秒、最慢晚一秒才出現。
  // 現在一有變化就推給頁面：最快 PUSH_MS 一次（攢在一起送，不會一行推一次）；
  // 狀態很大時自動拉長間隔，讓產生 JSON 的時間不超過主程式的兩成，終端機那邊不會被拖慢。
  const PUSH_MS = 60;
  const clients = new Set();
  let lastSent = "";
  let pushTimer = null;
  let forceNext = false;
  let lastCost = 0;
  let lastPushAt = 0;
  function flush() {
    pushTimer = null;
    if (!clients.size) return;
    const t0 = performance.now();
    let json;
    try {
      json = JSON.stringify(getState());
    } catch {
      return;
    }
    lastCost = performance.now() - t0;
    lastPushAt = Date.now();
    if (json === lastSent && !forceNext) return;
    forceNext = false;
    lastSent = json;
    const msg = "data: " + json + "\n\n";
    for (const r of clients) {
      // 頁面來不及收（例如分頁在背景被瀏覽器暫停）就先不塞，等它收完再送最新的
      if (r.writableNeedDrain) { r.stale = true; continue; }
      try { r.write(msg); } catch {}
    }
  }
  function notify(force) {
    if (force) forceNext = true;
    if (pushTimer || !clients.size) return;
    const gap = Math.max(PUSH_MS, lastCost * 5);
    const wait = Math.max(0, lastPushAt + gap - Date.now());
    pushTimer = setTimeout(flush, Math.max(force ? 30 : 0, wait));
  }
  // 沒有特別通知的變化（例如計時），最慢一秒也會送到；每 15 秒送個空訊息，免得連線被當成斷了
  const slow = setInterval(() => notify(), 1000);
  slow.unref?.();
  const beat = setInterval(() => { for (const r of clients) { try { r.write(": ping\n\n"); } catch {} } }, 15000);
  beat.unref?.();

  const server = http.createServer((req, res) => {
    // 任何一個請求出錯都只回錯誤，不能讓整個協作程式（和正在工作的 AI）跟著掛掉
    try {
      handle(req, res);
    } catch (err) {
      try {
        if (!res.headersSent) res.writeHead(500, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
        res.end(JSON.stringify({ ok: false, error: "儀表板內部錯誤：" + String(err?.message ?? err).slice(0, 200) }));
      } catch {}
    }
  });
  function handle(req, res) {
    let url;
    try {
      url = new URL(req.url ?? "/", "http://x");
    } catch {
      res.writeHead(400);
      return res.end();
    }
    const send = (code, type, body) => {
      if (res.headersSent) return;
      res.writeHead(code, {
        "content-type": type,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
        "content-security-policy": "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:",
      });
      res.end(body);
    };
    // 只開在本機時，網址一定是 127.0.0.1 或 localhost（擋掉用別的網域名稱繞進來的網頁）
    if (!lan) {
      const p = server.address()?.port;
      const h = String(req.headers.host ?? "");
      if (h !== `127.0.0.1:${p}` && h !== `localhost:${p}`) return send(403, "text/plain; charset=utf-8", "只接受本機連線");
    }
    if (serveFont(req, res)) return;
    if (!okToken(url.searchParams.get("t"))) {
      return send(403, "text/plain; charset=utf-8", "需要通行碼：請用終端機上印出的完整網址打開。");
    }
    if (req.method === "GET" && url.pathname === "/") return send(200, "text/html; charset=utf-8", withLang(PAGE, getState().lang).replace("<!--SOSOUND-->", soundScript()));
    if (req.method === "GET" && url.pathname === "/api/events") {
      res.writeHead(200, {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
        connection: "keep-alive",
      });
      res.socket?.setNoDelay?.(true);
      res.write("retry: 2000\n\n");
      let first = "";
      try { first = JSON.stringify(getState()); } catch {}
      if (first) res.write("data: " + first + "\n\n");
      clients.add(res);
      res.on("drain", () => { if (res.stale) { res.stale = false; notify(true); } });
      req.on("close", () => clients.delete(res));
      return;
    }
    // 按了按鈕（POST）之後，馬上把新狀態推給頁面
    if (req.method === "POST") res.on("finish", () => notify(true));
    if (req.method === "GET" && url.pathname === "/api/state") {
      return send(200, "application/json; charset=utf-8", JSON.stringify(getState()));
    }
    if (req.method === "POST" && url.pathname === "/api/stop") {
      onStop(process.env.SOCOLLAB_LANG === "en" ? "dashboard stop button" : "儀表板的緊急停止按鈕");
      return send(200, "application/json; charset=utf-8", '{"ok":true}');
    }
    if (req.method === "GET" && url.pathname === "/api/diff") {
      const n = String(url.searchParams.get("n") ?? "");
      const f = String(url.searchParams.get("f") ?? "");
      if (!/^(\d{1,5}|summary)$/.test(n) || !f || f.length > 1000) return send(400, "application/json; charset=utf-8", '{"ok":false,"error":"參數不對"}');
      const out = getDiff ? getDiff(n, f) : { ok: false, error: "沒有差異紀錄" };
      return send(out.ok ? 200 : 404, "application/json; charset=utf-8", JSON.stringify(out));
    }
    if (req.method === "GET" && url.pathname === "/api/tree") {
      let out;
      try { out = getTree ? { ok: true, tree: getTree() } : { ok: false, error: "不支援" }; }
      catch (e) { out = { ok: false, error: String(e?.message ?? e).slice(0, 200) }; }
      return send(out.ok ? 200 : 404, "application/json; charset=utf-8", JSON.stringify(out));
    }
    if (req.method === "GET" && url.pathname === "/api/git") {
      const q = { op: String(url.searchParams.get("op") ?? ""), src: String(url.searchParams.get("src") ?? "project"), sha: String(url.searchParams.get("sha") ?? ""), f: String(url.searchParams.get("f") ?? "") };
      if (!/^(graph|commit|diff)$/.test(q.op) || !/^(project|versions)$/.test(q.src) || (q.sha && !/^[0-9a-f]{7,40}$/.test(q.sha)) || q.f.length > 1000) return send(400, "application/json; charset=utf-8", '{"ok":false,"error":"參數不對"}');
      let out;
      try { out = getGit ? getGit(q) : { ok: false, error: "不支援" }; }
      catch (e) { out = { ok: false, error: String(e?.message ?? e).slice(0, 200) }; }
      return send(200, "application/json; charset=utf-8", JSON.stringify(out));
    }
    if (req.method === "GET" && url.pathname === "/api/prompt") {
      const n = String(url.searchParams.get("n") ?? "");
      if (!/^\d{1,5}$/.test(n)) return send(400, "application/json; charset=utf-8", '{"ok":false,"error":"參數不對"}');
      const out = getPrompt ? getPrompt(n) : { ok: false, error: "沒有工單紀錄" };
      return send(out.ok ? 200 : 404, "application/json; charset=utf-8", JSON.stringify(out));
    }
    if (req.method === "GET" && url.pathname === "/api/doc") {
      const key = String(url.searchParams.get("key") ?? "");
      if (!/^[a-z]{1,12}$/.test(key)) return send(400, "application/json; charset=utf-8", '{"ok":false,"error":"參數不對"}');
      const out = getDoc ? getDoc(key) : { ok: false, error: "沒有文件" };
      return send(out.ok ? 200 : 404, "application/json; charset=utf-8", JSON.stringify(out));
    }
    if (req.method === "GET" && url.pathname === "/api/shot") {
      const buf = getShot ? getShot(String(url.searchParams.get("name") ?? "")) : null;
      if (!buf) return send(404, "text/plain; charset=utf-8", "沒有這張截圖");
      return send(200, "image/jpeg", buf);
    }
    if (req.method === "GET" && url.pathname === "/api/new-project") {
      // 結案後回到啟動頁開新專案；啟動頁的網址（含它自己的通行碼）只放在這裡，不會進報告
      const to = String(process.env.COLLAB_LAUNCHER_URL ?? "");
      if (!/^http:\/\/127\.0\.0\.1:\d{1,5}\/\?t=[0-9a-f]{8,64}&new=1$/.test(to)) return send(404, "text/plain; charset=utf-8", "找不到啟動頁：請在終端機執行 node collab.mjs ui");
      res.setHeader("location", to);
      return send(302, "text/plain; charset=utf-8", "回到啟動頁");
    }
    if (req.method === "GET" && url.pathname === "/api/report.pdf") {
      const out = getReportPdf ? getReportPdf() : { ok: false, error: "這個版本不能產生 PDF" };
      if (!out.ok) return send(500, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: out.error }));
      const st = getState();
      const fname = `collab-report-${String(st.runId ?? "run").replace(/[^\w-]/g, "")}.pdf`;
      if (url.searchParams.get("inline") === "1") {
        // 在瀏覽器分頁直接打開：瀏覽器內建的 PDF 檢視器不能有網頁的 CSP，所以這個回應不加
        res.writeHead(200, { "content-type": "application/pdf", "content-disposition": `inline; filename="${fname}"`, "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" });
        return res.end(out.pdf);
      }
      res.setHeader("content-disposition", `attachment; filename="${fname}"`);
      return send(200, "application/pdf", out.pdf);
    }
    if (req.method === "GET" && url.pathname === "/api/report") {
      if (!getReport) return send(404, "text/plain; charset=utf-8", "沒有報告");
      const st = getState();
      res.setHeader("content-disposition", `attachment; filename="collab-report-${String(st.runId ?? "run").replace(/[^\w-]/g, "")}.html"`);
      return send(200, "text/html; charset=utf-8", getReport());
    }
    if (req.method === "POST" && url.pathname === "/api/attach") {
      if (!onAttach) return send(404, "application/json; charset=utf-8", '{"ok":false,"error":"不支援"}');
      return readRaw(req, ATTACH_MAX, (err, buf) => {
        if (err) return send(err === "too-big" ? 413 : 400, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: err === "too-big" ? (process.env.SOCOLLAB_LANG === "en" ? "The file is too big (8 MB max)" : "檔案太大（最多 8 MB）") : err }));
        let out;
        try { out = onAttach(String(url.searchParams.get("name") ?? "").slice(0, 300), buf); }
        catch (e) { out = { ok: false, error: "處理失敗：" + String(e?.message ?? e).slice(0, 200) }; }
        send(out?.ok === false ? 400 : 200, "application/json; charset=utf-8", JSON.stringify(out ?? { ok: true }));
      });
    }
    if (req.method === "POST" && ["/api/pause", "/api/note", "/api/approval", "/api/switch", "/api/switchback", "/api/pm", "/api/spec", "/api/milestone", "/api/lang", "/api/sound", "/api/learn", "/api/module", "/api/restore", "/api/skill"].includes(url.pathname)) {
      return readJson(req, (err, body) => {
        if (err) return send(400, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: err }));
        let out;
        try {
          out = url.pathname === "/api/pause" ? onPause(Boolean(body.paused))
          : url.pathname === "/api/approval" ? (onApproval ? onApproval(String(body.decision ?? "")) : { ok: false, error: "不支援" })
          : url.pathname === "/api/switch" ? (onSwitch ? onSwitch(String(body.decision ?? "")) : { ok: false, error: "不支援" })
          : url.pathname === "/api/switchback" ? (onSwitchBack ? onSwitchBack(String(body.agent ?? "")) : { ok: false, error: "不支援" })
          : url.pathname === "/api/pm" ? (onPm ? onPm(String(body.text ?? "")) : { ok: false, error: "不支援" })
          : url.pathname === "/api/spec" ? (onSpec ? onSpec(body) : { ok: false, error: "不支援" })
          : url.pathname === "/api/milestone" ? (onMilestone ? onMilestone(body) : { ok: false, error: "不支援" })
          : url.pathname === "/api/lang" ? (onLang ? onLang(String(body.lang ?? "")) : saveLang(body.lang))
          : url.pathname === "/api/sound" ? saveSound(body)
          : url.pathname === "/api/learn" ? (onLearn ? onLearn(Boolean(body.on)) : { ok: false, error: "不支援" })
          : url.pathname === "/api/restore" ? (onRestore ? onRestore(String(body.sha ?? "")) : { ok: false, error: "不支援" })
          : url.pathname === "/api/module" ? (onModule ? onModule(String(body.letter ?? ""), String(body.name ?? "")) : { ok: false, error: "不支援" })
          : url.pathname === "/api/skill" ? (onSkill ? onSkill({ action: String(body.action ?? ""), id: String(body.id ?? "").slice(0, 400), name: String(body.name ?? "").slice(0, 64), risky: body.risky === true }) : { ok: false, error: "不支援" })
          : onNote(String(body.text ?? ""), String(body.to ?? "next"));
        } catch (e) {
          out = { ok: false, error: "處理失敗：" + String(e?.message ?? e).slice(0, 200) };
        }
        send(out?.ok === false ? 400 : 200, "application/json; charset=utf-8", JSON.stringify(out ?? { ok: true }));
      });
    }
    send(404, "text/plain; charset=utf-8", "not found");
  }

  return new Promise((resolve) => {
    server.on("error", (err) => resolve({ error: err, server: null }));
    server.listen(port, host, () => {
      const actualPort = server.address().port;
      const urls = [`http://127.0.0.1:${actualPort}/?t=${token}`];
      if (lan) {
        for (const list of Object.values(os.networkInterfaces())) {
          for (const a of list ?? []) {
            if (a.family === "IPv4" && !a.internal) urls.push(`http://${a.address}:${actualPort}/?t=${token}`);
          }
        }
      }
      server.on("close", () => { clearInterval(slow); clearInterval(beat); });
      const close = () => { for (const r of clients) { try { r.end(); } catch {} } clients.clear(); server.close(); };
      resolve({ server, urls, token, notify, close });
    });
  });
}

/** 收原始檔案內容（附件用）。超過 max 就不收了，回 "too-big" */
function readRaw(req, max, cb) {
  const len = Number(req.headers["content-length"] ?? 0);
  if (len > max) { req.resume(); return cb("too-big"); }
  const parts = [];
  let size = 0, tooBig = false;
  req.on("data", (d) => {
    if (tooBig) return;
    size += d.length;
    if (size > max) { tooBig = true; parts.length = 0; return; }
    parts.push(d);
  });
  req.on("error", () => {});
  req.on("end", () => (tooBig ? cb("too-big") : cb(null, Buffer.concat(parts))));
}

function readJson(req, cb) {
  let body = "";
  let tooBig = false;
  req.setEncoding("utf8");
  req.on("data", (d) => {
    if (tooBig) return;
    body += d;
    if (body.length > 80000) { tooBig = true; body = ""; }
  });
  req.on("error", () => {});
  req.on("end", () => {
    if (tooBig) return cb("內容太長");
    let data;
    try {
      data = body ? JSON.parse(body) : {};
    } catch {
      return cb("格式不對");
    }
    // 只收 {…}：null、數字、陣列都算格式不對
    if (!data || typeof data !== "object" || Array.isArray(data)) return cb("格式不對");
    cb(null, data);
  });
}

/**
 * 把一份狀態加上每個檔案的逐行差異、每一棒的工單，變成可以離線打開的報告資料。
 * 報告頁面上有「重播」按鈕，可以把整個任務當動畫再看一次。
 */
export function buildSnapshot(state, getDiff, getPrompt, getShot, getDoc, getTree, getGitSnap) {
  const diffs = {};
  const docText = {};
  for (const d of state.docs ?? []) {
    const r = getDoc ? getDoc(d.key) : null;
    if (r && r.ok) docText[d.key] = r.text;
  }
  const prompts = {};
  const shots = {};
  // 一棒最多放 400 個檔案的差異：資料夾裡一次多出幾千個檔（例如虛擬環境）時，報告不會做不完
  const addDiffs = (n, ch) => {
    for (const f of [...(ch?.added ?? []), ...(ch?.modified ?? []), ...(ch?.deleted ?? [])].slice(0, 400)) {
      const d = getDiff ? getDiff(String(n), f) : null;
      if (d && d.ok) {
        const { ok, ...rest } = d;
        diffs[`${n}|${f}`] = rest;
      }
    }
  };
  for (const t of state.turns ?? []) {
    addDiffs(t.n, t.changes);
    const p = getPrompt ? getPrompt(String(t.n)) : null;
    if (p && p.ok) prompts[t.n] = p.text;
    if (t.site?.shot && getShot) {
      const buf = getShot(t.site.shot);
      if (buf) shots[t.site.shot] = `data:image/jpeg;base64,${buf.toString("base64")}`;
    }
  }
  if (state.summary) addDiffs("summary", state.summary.changes);
  let tree = null;
  try { tree = getTree ? getTree() : null; } catch {}
  let git = null;
  try { git = getGitSnap ? getGitSnap() : null; } catch {}
  return { ...state, diffs, prompts, shots, docText, tree, git, exportedAt: Date.now() };
}

/** 頁面一開始用的語言（沒有就讓頁面自己看 localStorage／瀏覽器語言） */
const withLang = (page, lang, key = "__LANG__") => {
  const l = normLang(lang);
  return page.replace("<!--SOLANG-->", l ? `<script>window.${key}=${JSON.stringify(l)}</script>` : "");
};

/** 把頁面和一份狀態包成一個「靜態快照」檔，給 README 截圖或存檔用 */
export function staticSnapshotHtml(state) {
  const json = JSON.stringify(state).replace(/</g, "\\u003c");
  // 離線報告／Pages：看的人自己選過的語言優先，沒選過才用當時的語言
  return withLang(PAGE, state?.lang, "__LANG_DEFAULT__").replace("<!--SOSOUND-->", "").replace("/*__SNAPSHOT__*/", `window.__SNAPSHOT__ = ${json};`);
}

// ─────────────────────────────────────────────────────────
// 頁面（不用任何外部 CDN，手機寬度也能看）
// ─────────────────────────────────────────────────────────
const PAGE = String.raw`<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SoCollab 儀表板</title>
<link rel="icon" href="${MARK_ICON}">
<!--SOLANG--><!--SOSOUND--><script>${THEME_BOOT_JS}</script><script>${FETCH_GUARD_JS}</script><script>${i18nScript(null)}</script>
<style>
  :root {
  }
  @media (prefers-color-scheme: dark) {
    :root { }
  }
  * { box-sizing: border-box; }
  body { margin: 0; font: 15px/1.6 ${FONT_UI}; background: var(--bg); color: var(--ink); }
  .wrap { max-width: 1100px; margin: 0 auto; padding: 18px 16px 120px; }
  header { display: flex; gap: 12px; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .goal { color: var(--muted); max-width: 720px; word-break: break-word; }
  .pill { display: inline-block; padding: 4px 12px; border-radius: 999px; font-weight: 600; font-size: 14px; color: var(--on-accent); white-space: nowrap; }
  .st-running { background: var(--code); } .st-approved { background: var(--ok); }
  .st-stopped { background: var(--stop); } .st-failed { background: var(--bad); } .st-not_approved { background: var(--review); }
  .st-done { background: var(--muted); } .st-paused { background: var(--plan); }

  /* 接力賽道 */
  .track { display: grid; grid-template-columns: 1fr minmax(120px, 220px) 1fr; gap: 14px; align-items: stretch; margin: 18px 0; }
  .agent { background: var(--card); border: 2px solid var(--line); border-radius: 16px; padding: 16px; transition: .25s; }
  .agent.claude.active { border-color: var(--claude); background: var(--claude-soft); box-shadow: 0 0 0 4px color-mix(in srgb, var(--claude) 25%, transparent); }
  .agent.codex.active { border-color: var(--codex); background: var(--codex-soft); box-shadow: 0 0 0 4px color-mix(in srgb, var(--codex) 25%, transparent); }
  .agent .name { font-size: 22px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
  .dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
  .claude .dot { background: var(--claude); } .codex .dot { background: var(--codex); } .gemini .dot { background: var(--gemini); }
  .agent.gemini.active { border-color: var(--gemini); background: var(--gemini-soft); box-shadow: 0 0 0 4px color-mix(in srgb, var(--gemini) 25%, transparent); }
  .agent .job { color: var(--muted); margin-top: 2px; }
  /* 子代理：從身體分裂出來的迷你分身，做完再飛回身體 */
  .agent { position: relative; }
  .brood { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--line); }
  .brood .bhead { flex-basis: 100%; font-size: 12px; color: var(--muted); letter-spacing: .04em; }
  .brood .bhead .bmore { margin-left: 8px; padding: 1px 7px; border-radius: 99px; border: 1px solid var(--line2); font-size: 11px; }
  .kid { --dx: 0px; --dy: -40px; display: flex; align-items: center; gap: 6px; padding: 4px 8px 4px 4px; border-radius: 12px; background: color-mix(in srgb, var(--card) 70%, transparent); border: 1px solid var(--line); font-size: 12px; max-width: 100%; animation: kid-split .7s cubic-bezier(.2,1.6,.4,1) both; animation-delay: calc(var(--k) * 140ms); }
  .kid svg { width: 30px; height: 30px; flex: none; }
  .kid .kt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 15em; }
  .kid .kl { display: block; color: var(--muted); font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 15em; }
  .kid.running svg { animation: kid-work 1.1s ease-in-out infinite; animation-delay: calc(var(--k) * 180ms); }
  .kid.ok { border-color: color-mix(in srgb, var(--ok) 60%, var(--line)); }
  .kid.failed { border-color: var(--claude); }
  .kid .ks { font-size: 12px; }
  .brood.absorb .kid { animation: kid-absorb .8s cubic-bezier(.6,-.4,.7,.2) forwards; animation-delay: calc(var(--k) * 110ms); }
  .agent.gulp .emb-wrap { animation: gulp .5s ease-out 2; }
  @keyframes kid-split { 0% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(.1); } 55% { opacity: 1; transform: translate(0, 0) scale(1.18, .86); } 75% { transform: scale(.94, 1.06); } 100% { opacity: 1; transform: none; } }
  @keyframes kid-absorb { 0% { transform: none; opacity: 1; } 30% { transform: scale(1.1, .9); } 100% { transform: translate(var(--dx), var(--dy)) scale(.08); opacity: 0; } }
  @keyframes kid-work { 0%,100% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-3px) rotate(-6deg); } }
  @keyframes gulp { 0%,100% { transform: scale(1); } 40% { transform: scale(1.12, .9); } 70% { transform: scale(.96, 1.05); } }
  .agent .now { margin-top: 10px; font-weight: 600; min-height: 1.5em; }
  .agent.active .now::before { content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: currentColor; margin-right: 6px; animation: pulse 1s infinite; vertical-align: middle; }
  .agent .ack { margin-top: 6px; font-size: 13px; color: var(--muted); }
  @keyframes pulse { 50% { opacity: .2; } }
  .baton { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 6px; }
  .round { font-size: 30px; font-weight: 800; }
  .round small { font-size: 14px; font-weight: 500; color: var(--muted); }
  .arrow { font-size: 34px; line-height: 1; transition: transform .3s; }
  .arrow.to-left { transform: scaleX(-1); }
  .phase { font-weight: 600; }

  /* 時間軸 */
  .timeline { display: flex; gap: 6px; overflow-x: auto; padding: 6px 2px 12px; }
  .chip { flex: 0 0 auto; border-radius: 10px; padding: 6px 10px; background: var(--card); border: 1px solid var(--line); font-size: 13px; cursor: pointer; text-align: center; min-width: 74px; }
  .chip b { display: block; font-size: 12px; }
  .chip.claude { border-top: 4px solid var(--claude); } .chip.codex { border-top: 4px solid var(--codex); } .chip.gemini { border-top: 4px solid var(--gemini); }
  .chip.running { outline: 2px dashed var(--code); }
  .chip.failed, .chip.stopped { background: color-mix(in srgb, var(--bad) 14%, var(--card)); }
  .chip.approved { background: color-mix(in srgb, var(--ok) 18%, var(--card)); }
  .chip .sep { color: var(--muted); }

  /* 每一棒的卡片 */
  .turn { background: var(--card); border: 1px solid var(--line); border-left: 6px solid var(--line); border-radius: 12px; margin: 12px 0; overflow: hidden; }
  .turn.claude { border-left-color: var(--claude); } .turn.codex { border-left-color: var(--codex); } .turn.gemini { border-left-color: var(--gemini); }
  .turn summary { list-style: none; cursor: pointer; padding: 12px 14px; display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .turn summary::-webkit-details-marker { display: none; }
  .role { font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 6px; color: var(--on-accent); }
  .r-plan { background: var(--plan); } .r-code { background: var(--code); } .r-review { background: var(--review); } .r-ack { background: var(--muted); }
  .meta { color: var(--muted); font-size: 13px; margin-left: auto; }
  .badge { font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 6px; }
  .b-ok { background: color-mix(in srgb, var(--ok) 20%, transparent); color: var(--ok); }
  .b-bad { background: color-mix(in srgb, var(--bad) 20%, transparent); color: var(--bad); }
  .b-run { background: color-mix(in srgb, var(--code) 20%, transparent); color: var(--code); }
  .b-appr { background: var(--ok); color: var(--on-accent); }
  .files { padding: 0 14px 6px; display: flex; flex-wrap: wrap; gap: 6px; }
  .f { font: 12px/1.4 ui-monospace, Consolas, monospace; padding: 2px 8px; border-radius: 6px; }
  .f-add { background: color-mix(in srgb, var(--ok) 18%, transparent); }
  .f-mod { background: color-mix(in srgb, var(--review) 22%, transparent); }
  .f-del { background: color-mix(in srgb, var(--bad) 18%, transparent); text-decoration: line-through; }
  pre { margin: 0; padding: 12px 14px 14px; white-space: pre-wrap; word-break: break-word; font: 13px/1.6 ui-monospace, Consolas, "Noto Sans Mono CJK TC", monospace; max-height: 420px; overflow: auto; border-top: 1px dashed var(--line); }
  .live .tool { color: var(--muted); }
  .empty { color: var(--muted); text-align: center; padding: 30px; }

  /* 插話、總結、歷史 */
  .panel { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 14px; margin: 14px 0; }
  .panel h2 { font-size: 16px; margin: 0 0 8px; }
  .notebox { display: flex; gap: 8px; flex-wrap: wrap; align-items: flex-end; }
  .notebox textarea { flex: 1 1 320px; min-height: 64px; resize: vertical; font: inherit; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); }
  .notebox select, .btn { font: inherit; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); }
  .btn { cursor: pointer; font-weight: 600; }
  .btn.primary { background: var(--plan); color: var(--on-accent); border-color: var(--plan); }
  .btn:disabled { opacity: .5; cursor: default; }
  .notes { list-style: none; padding: 0; margin: 10px 0 0; display: grid; gap: 6px; }
  .notes li { font-size: 14px; padding: 6px 10px; border-radius: 8px; background: var(--bg); word-break: break-word; }
  .notes .tag { font-size: 12px; color: var(--muted); margin-right: 6px; }
  .msg { font-size: 13px; color: var(--muted); min-height: 1.2em; margin-top: 4px; }
  .wtab { margin: 4px 14px 10px; border: 1px solid var(--line); border-radius: 12px; background: color-mix(in srgb, var(--card) 60%, transparent); overflow: hidden; }
  .wtab .wt-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 14px; padding: 8px 12px; font-size: 13px; border-bottom: 1px solid var(--line); }
  .wtab .wt-self { color: var(--muted); font-size: 12px; }
  .wtab .wt-prog { display: inline-flex; align-items: center; gap: 8px; color: var(--muted); font-size: 12px; }
  .wtab .wt-bar { width: 96px; height: 6px; border-radius: 99px; background: color-mix(in srgb, var(--line) 80%, transparent); overflow: hidden; }
  .wtab .wt-bar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--code), var(--ok)); transition: width .5s cubic-bezier(.2,.8,.2,1); }
  .wtab .wt-row { display: grid; grid-template-columns: 28px minmax(110px, .9fr) minmax(140px, 2fr) minmax(110px, 1.3fr) minmax(84px, .8fr); border-top: 1px solid color-mix(in srgb, var(--line) 60%, transparent); }
  .wtab .wt-row:first-child { border-top: 0; }
  .wtab .wt-th > span { padding-top: 6px; padding-bottom: 6px; font-size: 11px; color: var(--muted); letter-spacing: .04em; }
  .wtab .wt-row > span { padding: 8px 10px; font-size: 13px; min-width: 0; }
  .wtab .wt-i { font-weight: 700; color: var(--muted); text-align: center; font-variant-numeric: tabular-nums; }
  .wtab .wt-who { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
  .wtab .wt-row[data-ai="Claude"] .wt-who b { color: var(--claude); } .wtab .wt-row[data-ai="Codex"] .wt-who b { color: var(--codex); } .wtab .wt-row[data-ai="Gemini"] .wt-who b { color: var(--gemini); }
  .wtab .wt-who small, .wtab .wt-what small, .wtab .wt-st small { display: block; flex-basis: 100%; color: var(--muted); font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .wtab .wt-tag { font-size: 11px; padding: 0 6px; border-radius: 99px; border: 1px solid var(--line2, var(--line)); color: var(--muted); line-height: 18px; }
  .wtab .wt-tag.main { border-color: color-mix(in srgb, var(--code) 60%, transparent); color: var(--code); }
  .wtab .wt-what > span { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .wtab .wt-files { display: flex; flex-wrap: wrap; gap: 4px; align-content: flex-start; }
  .wtab .wt-files code { font-size: 11px; padding: 1px 6px; border-radius: 6px; background: color-mix(in srgb, var(--line) 50%, transparent); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .wtab .wt-none { color: var(--muted); font-size: 12px; }
  .wtab .wt-num { font-family: var(--mono, ui-monospace, monospace); font-variant-numeric: tabular-nums; }
  .wtab .wt-head .wt-num { font-weight: 700; color: var(--text, inherit); }
  .wtab .wt-wait { color: var(--muted); }
  .wtab .wt-stat { opacity: .9; }
  .wtab .st-running .wt-st b { color: var(--code); } .wtab .st-ok .wt-st b { color: var(--ok); } .wtab .st-failed .wt-st b, .wtab .wt-lost { color: var(--danger); }
  .wtab .st-running .wt-i { color: var(--code); animation: pulse 1.2s infinite; }
  .wtab .wt-last { grid-column: 2 / -1; padding: 0 10px 8px !important; color: var(--muted); font-size: 12px !important; font-family: var(--mono, ui-monospace, monospace); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .wtab .wt-merge { padding: 8px 12px; border-top: 1px solid var(--line); font-size: 12px; color: var(--muted); }
  @media (max-width: 720px) {
    .wtab .wt-row { grid-template-columns: 28px minmax(0, 1fr) minmax(0, 1fr); }
    .wtab .wt-th { display: none; }
    .wtab .wt-th + .wt-row { border-top: 0; }
    .wtab .wt-what, .wtab .wt-files { grid-column: 2 / -1; padding-top: 0 !important; }
  }
  .turnnote { margin: 0 14px 8px; padding: 6px 10px; border-radius: 8px; background: color-mix(in srgb, var(--plan) 14%, transparent); font-size: 13px; }
  .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
  .stat { border-radius: 12px; padding: 10px 12px; background: var(--bg); }
  .stat .k { font-size: 12px; color: var(--muted); }
  .stat .v { font-size: 20px; font-weight: 700; }
  .bar { height: 10px; border-radius: 6px; overflow: hidden; display: flex; margin-top: 8px; background: var(--line); }
  .bar .c1 { background: var(--claude); } .bar .c2 { background: var(--codex); } .bar .c3 { background: var(--gemini); }
  /* 分析：圖表都是頁面自己畫的 SVG，不用任何外部套件 */
  #analysis h3 { font-size: 14px; margin: 16px 0 6px; color: var(--muted); font-weight: 600; }
  #analysis .charts { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 6px 22px; }
  #analysis svg { width: 100%; height: auto; display: block; overflow: visible; }
  #analysis svg text { fill: var(--muted); font-size: 11px; font-family: inherit; }
  #analysis svg .ax { stroke: var(--line); stroke-width: 1; }
  #analysis svg .c-Claude { fill: var(--claude); } #analysis svg .c-Codex { fill: var(--codex); } #analysis svg .c-Gemini { fill: var(--gemini); }
  #analysis svg .c-fail { fill: var(--bad); } #analysis svg .c-add { fill: var(--ok); } #analysis svg .c-del { fill: var(--bad); }
  #analysis svg .c-pass { fill: var(--ok); } #analysis svg .c-rej { fill: var(--review); }
  #analysis svg rect, #analysis svg circle { transition: opacity .2s; } #analysis svg rect:hover { opacity: .75; }
  #analysis .legend { font-size: 12px; color: var(--muted); display: flex; gap: 12px; flex-wrap: wrap; margin-top: 2px; }
  #analysis .legend i { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; }
  #analysis .insights { margin: 6px 0 0; padding-left: 20px; line-height: 1.7; }
  #analysis .insights li.tip { color: var(--review); }
  #analysis table.top { width: 100%; border-collapse: collapse; font-size: 13px; }
  #analysis table.top td { padding: 3px 6px; border-bottom: 1px solid var(--line); }
  #analysis table.top td.n { text-align: right; white-space: nowrap; color: var(--muted); }
  #analysis table.top td.p { word-break: break-all; }
  .hist { width: 100%; border-collapse: collapse; font-size: 14px; }
  .hist td, .hist th { text-align: left; padding: 6px 8px; border-top: 1px solid var(--line); vertical-align: top; }
  .hist th { font-size: 12px; color: var(--muted); font-weight: 600; border-top: 0; }
  .hist .g { max-width: 420px; word-break: break-word; }
  .hist tr.cur td { background: color-mix(in srgb, var(--plan) 10%, transparent); }

  /* 緊急停止 */
  .stopbar { position: fixed; left: 0; right: 0; bottom: 0; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); background: color-mix(in srgb, var(--bg) 90%, transparent); backdrop-filter: blur(6px); border-top: 1px solid var(--line); display: flex; justify-content: center; gap: 12px; align-items: center; }
  .stop { background: var(--stop); color: var(--on-accent); border: 0; border-radius: 14px; font-size: 18px; font-weight: 800; padding: 14px 28px; cursor: pointer; box-shadow: 0 4px 14px color-mix(in srgb, var(--stop) 40%, transparent); }
  .stop:disabled { background: var(--muted); box-shadow: none; cursor: default; }
  .pause { background: var(--card); color: var(--ink); border: 2px solid var(--plan); border-radius: 14px; font-size: 16px; font-weight: 700; padding: 12px 18px; cursor: pointer; }
  .pause.on { background: var(--plan); color: var(--on-accent); }
  .pause:disabled { opacity: .5; cursor: default; }
  .hint { color: var(--muted); font-size: 13px; }
  .conn { font-size: 12px; color: var(--muted); }

  /* 檔名按鈕、逐行差異 */
  button.f { border: 0; color: var(--ink); cursor: pointer; }
  button.f:hover { outline: 2px solid var(--code); }
  .f small { opacity: .75; margin-left: 4px; }
  .f .pa { color: var(--ok); } .f .pd { color: var(--bad); }
  .modal { position: fixed; inset: 0; background: color-mix(in oklab, var(--shadow-color) 45%, transparent); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 20; }
  .modal[hidden] { display: none; }
  .modal-in { background: var(--card); border-radius: 14px; width: min(1000px, 100%); max-height: 88vh; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--line); }
  .mhead { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--line); }
  .mhead b { font: 600 14px/1.4 ui-monospace, Consolas, monospace; word-break: break-all; flex: 1; }
  .dbody { overflow: auto; font: 13px/1.55 ui-monospace, Consolas, "Noto Sans Mono CJK TC", monospace; }
  .dbody .note { padding: 18px; color: var(--muted); font-family: inherit; }
  .hunk { color: var(--muted); background: color-mix(in srgb, var(--code) 10%, transparent); padding: 3px 10px; }
  .dl { display: grid; grid-template-columns: 4.2em 4.2em 1.4em 1fr; white-space: pre-wrap; word-break: break-word; }
  .dl .ln { color: var(--muted); text-align: right; padding-right: 8px; user-select: none; }
  .dl .sg { user-select: none; text-align: center; }
  .dl.add { background: color-mix(in srgb, var(--ok) 16%, transparent); }
  .dl.del { background: color-mix(in srgb, var(--bad) 14%, transparent); }

  /* 等你批准 */
  .panel.warn { border: 2px solid var(--review); background: color-mix(in srgb, var(--review) 10%, var(--card)); }
  .appr-files { list-style: none; padding: 0; margin: 8px 0; display: grid; gap: 6px; }
  .appr-files li { font-size: 14px; }
  .appr-btns { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
  .btn.ok { background: var(--ok); color: var(--on-accent); border-color: var(--ok); }
  .btn.warn { background: var(--review); color: var(--on-accent); border-color: var(--review); }
  .btn.danger { background: var(--stop); color: var(--on-accent); border-color: var(--stop); }
  .pbtn.sbtn.s-ok { color: var(--ok); } .pbtn.sbtn.s-bad { color: var(--review); }
  .siteshot { display: block; max-width: 100%; border-radius: 10px; border: 1px solid var(--line2); margin: 10px 0; }
  .sitehead { font-size: 13px; color: var(--muted); line-height: 1.6; }
  .sitelist { margin: 4px 0 10px; padding-left: 20px; font-family: inherit; font-size: 13px; }
  .badge.b-warn { background: color-mix(in oklab, var(--warning) 18%, transparent); color: var(--review); border: 1px solid color-mix(in oklab, var(--warning) 40%, transparent); }
  .panel.cool { border-color: color-mix(in oklab, var(--info) 45%, transparent); background: linear-gradient(135deg, color-mix(in oklab, var(--info) 10%, transparent), color-mix(in oklab, var(--accent) 8%, transparent)); }
  .coolrow { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
  .coolrow .snow { font-size: 34px; animation: bob 3s ease-in-out infinite; }
  .cooltext { flex: 1 1 280px; color: var(--muted); line-height: 1.6; } .cooltext b { display: block; color: var(--codex-hi); font-size: 17px; }
  .btn.big { font-size: 17px; padding: 12px 26px; }
  body.cooling .emb .bob, body.cooling .emb .arm, body.cooling .emb .puffs circle { animation-duration: 6s !important; }
  body.cooling .emb .eyes { transform: scaleY(.12); animation: none; }
  body.cooling .agent .emb-wrap { position: relative; }
  body.cooling .agent .emb-wrap::after { content: "z z z"; position: absolute; right: -6px; top: -4px; font-size: 13px; font-weight: 700; letter-spacing: 3px; color: var(--codex-hi); animation: zzz 2.6s ease-in-out infinite; }
  @keyframes zzz { 0% { opacity: 0; transform: translate(0, 6px) scale(.8); } 40% { opacity: 1; } 100% { opacity: 0; transform: translate(10px, -14px) scale(1.1); } }
  .badge.b-cool { background: color-mix(in oklab, var(--info) 14%, transparent); color: var(--codex-hi); border: 1px solid color-mix(in oklab, var(--info) 40%, transparent); }
  .st-needs_approval, .st-needs_switch { background: var(--review); }
  .sw-btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  #benchpanel { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 10px 16px; }
  #benchpanel .bmsg { flex: 1 1 260px; color: var(--muted); }
  .turn.quota .badge, .st-quota { background: var(--review); }

  /* 操作紀錄 */
  .opsbar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
  .opsbar input, .opsbar select { font: inherit; padding: 6px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); }
  .opsbar input { flex: 1 1 200px; }
  .opswrap { max-height: 360px; overflow: auto; }
  .ops { width: 100%; border-collapse: collapse; font-size: 13px; }
  .ops td, .ops th { text-align: left; padding: 4px 8px; border-top: 1px solid var(--line); vertical-align: top; }
  .ops th { font-size: 12px; color: var(--muted); font-weight: 600; border-top: 0; position: sticky; top: 0; background: var(--card); }
  .ops td.t { font-family: ui-monospace, Consolas, monospace; word-break: break-all; }
  .ops .who-Claude { color: var(--claude); font-weight: 600; } .ops .who-Codex { color: var(--codex); font-weight: 600; } .ops .who-Gemini { color: var(--gemini); font-weight: 600; }


  /* ── 動態效果（可以在右上角關掉；系統設定「減少動態效果」時預設關） ── */
  .topbar { position: fixed; top: 0; left: 0; right: 0; height: 4px; z-index: 30; }
  .topbar i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, var(--claude), var(--codex), var(--claude)); background-size: 200% 100%; transition: width .9s cubic-bezier(.2,.8,.2,1); border-radius: 0 4px 4px 0; }
  .topbar.run i { animation: slide 2s linear infinite; }
  .topbar.bad i { background: var(--stop); }
  @keyframes slide { to { background-position: -200% 0; } }
  .agent { position: relative; overflow: hidden; }
  .agent.active { animation: breathe 2.6s ease-in-out infinite; }
  @keyframes breathe { 50% { transform: translateY(-3px); } }
  .agent::after { content: ""; position: absolute; top: 0; left: 0; width: 45%; height: 4px; opacity: 0; transform: translateX(-110%); border-radius: 4px; }
  .agent.claude::after { background: linear-gradient(90deg, transparent, var(--claude), transparent); }
  .agent.codex::after { background: linear-gradient(90deg, transparent, var(--codex), transparent); }
  .agent.gemini::after { background: linear-gradient(90deg, transparent, var(--gemini), transparent); }
  .agent.active::after { opacity: 1; animation: sweep 1.5s linear infinite; }
  @keyframes sweep { to { transform: translateX(240%); } }
  .agent.takeover { animation: takeover .6s cubic-bezier(.2,1.5,.4,1), breathe 2.6s ease-in-out .6s infinite; }
  @keyframes takeover { 0% { transform: scale(.96); } 60% { transform: scale(1.025); } }
  .tm { font-weight: 500; color: var(--muted); font-variant-numeric: tabular-nums; }
  .eq { display: inline-flex; gap: 2px; align-items: flex-end; height: 14px; margin-left: 8px; vertical-align: -1px; }
  .eq i { width: 3px; height: 30%; background: currentColor; border-radius: 2px; animation: eq .7s ease-in-out infinite; }
  .eq i:nth-child(2) { animation-delay: -.2s; } .eq i:nth-child(3) { animation-delay: -.45s; } .eq i:nth-child(4) { animation-delay: -.6s; }
  .eq.idle i { animation-duration: 2.2s; opacity: .45; }
  @keyframes eq { 0%, 100% { height: 25%; } 50% { height: 100%; } }
  .lane { position: relative; width: 100%; max-width: 170px; height: 6px; border-radius: 6px; background: var(--line); margin: 4px 0; }
  .ball { position: absolute; top: 50%; left: 0; width: 18px; height: 18px; margin-top: -9px; border-radius: 50%; background: var(--claude); box-shadow: 0 0 0 5px color-mix(in srgb, var(--claude) 22%, transparent); transition: left .8s cubic-bezier(.6,0,.2,1), background .8s, box-shadow .8s, opacity .4s; }
  .lane.at-right .ball { left: calc(100% - 18px); background: var(--codex); box-shadow: 0 0 0 5px color-mix(in srgb, var(--codex) 22%, transparent); }
  .lane.idle .ball { opacity: .35; }
  .ball.hop { animation: hop .8s cubic-bezier(.4,0,.2,1); }
  @keyframes hop { 45% { transform: translateY(-16px) scale(1.25); } 75% { transform: translateY(2px) scale(.95, 1.05); } }
  .pop { animation: pop .5s cubic-bezier(.2,1.6,.4,1); }
  @keyframes pop { 0% { transform: scale(.6); opacity: .3; } 100% { transform: none; opacity: 1; } }
  .shake { animation: shake .5s; }
  @keyframes shake { 20%, 60% { transform: translateX(-5px); } 40%, 80% { transform: translateX(5px); } }
  .enter { animation: enter .45s cubic-bezier(.2,.8,.2,1) both; animation-delay: calc(var(--i, 0) * 45ms); }
  @keyframes enter { from { opacity: 0; transform: translateY(12px) scale(.985); } }
  .chip.enter { animation-name: chipin; }
  @keyframes chipin { from { opacity: 0; transform: translateX(-14px) scale(.8); } }
  .dl.enter { animation-name: fadein; animation-duration: .3s; animation-delay: calc(var(--i, 0) * 12ms); }
  @keyframes fadein { from { opacity: 0; } }
  .nl { animation: linein .5s ease both; }
  @keyframes linein { from { opacity: 0; background: color-mix(in srgb, var(--code) 22%, transparent); } }
  .caret { display: inline-block; width: 8px; height: 1.1em; vertical-align: text-bottom; background: var(--code); margin-left: 2px; border-radius: 1px; animation: blink 1s steps(1) infinite; }
  @keyframes blink { 50% { opacity: 0; } }
  .chip { transition: transform .15s, box-shadow .15s; }
  .chip:hover { transform: translateY(-2px); box-shadow: 0 4px 12px color-mix(in oklab, var(--shadow-color) 12%, transparent); }
  .chip.running { background-image: repeating-linear-gradient(-45deg, transparent 0 7px, color-mix(in srgb, var(--code) 16%, transparent) 7px 14px); background-size: 40px 40px; animation: stripes 1s linear infinite; }
  @keyframes stripes { to { background-position: 40px 0; } }
  .turn { transition: box-shadow .25s; }
  .turn summary:hover { background: color-mix(in srgb, var(--line) 35%, transparent); }
  .turn.glow { animation: glow 1.4s ease; }
  @keyframes glow { 30% { box-shadow: 0 0 0 4px color-mix(in srgb, var(--plan) 40%, transparent); } }
  .ops tr.flash td { animation: flash 1.8s ease; }
  @keyframes flash { from { background: color-mix(in srgb, var(--review) 32%, transparent); } }
  .notes li { transition: background .4s; }
  .notes li.wait { border-left: 3px solid var(--plan); animation: waitpulse 1.6s ease-in-out infinite; }
  .notes li.got { border-left: 3px solid var(--ok); }
  @keyframes waitpulse { 50% { background: color-mix(in srgb, var(--plan) 14%, var(--bg)); } }
  .btn, .stop, .pause, .tbtn, .pbtn { position: relative; overflow: hidden; transition: transform .12s, box-shadow .15s, background .2s, opacity .2s; }
  .btn:not(:disabled):hover, .pause:not(:disabled):hover, .tbtn:hover, .pbtn:hover { transform: translateY(-1px); box-shadow: 0 3px 10px color-mix(in oklab, var(--shadow-color) 12%, transparent); }
  .stop:not(:disabled):hover { transform: translateY(-2px); box-shadow: 0 8px 22px color-mix(in srgb, var(--stop) 50%, transparent); }
  .btn:not(:disabled):active, .stop:not(:disabled):active, .pause:not(:disabled):active, .tbtn:active, .pbtn:active, button.f:active { transform: scale(.95); }
  button.f { transition: transform .12s, outline-color .15s; }
  .ripple { position: absolute; border-radius: 50%; pointer-events: none; background: currentColor; opacity: .28; transform: scale(0); animation: ripple .6s ease-out forwards; }
  @keyframes ripple { to { transform: scale(2.6); opacity: 0; } }
  .modal:not([hidden]) { animation: fadein .2s ease; }
  .modal:not([hidden]) .modal-in { animation: pop .3s cubic-bezier(.2,1.3,.4,1); }
  pre.prompt { border-top: 0; max-height: none; }
  .bar div { transition: width 1.2s cubic-bezier(.2,.8,.2,1); }
  .panel.warn.attn { animation: attn 1.4s ease-in-out 3; }
  @keyframes attn { 50% { box-shadow: 0 0 0 7px color-mix(in srgb, var(--review) 35%, transparent); } }
  .toasts { position: fixed; right: 16px; bottom: 92px; display: flex; flex-direction: column; gap: 8px; z-index: 40; width: min(340px, calc(100vw - 32px)); pointer-events: none; }
  .toast { background: var(--card); color: var(--ink); border: 1px solid var(--line); border-left: 5px solid var(--code); border-radius: 12px; padding: 10px 14px; box-shadow: 0 8px 24px color-mix(in oklab, var(--shadow-color) 16%, transparent); font-size: 14px; animation: toastin .4s cubic-bezier(.2,1.3,.4,1); }
  .toast.ok { border-left-color: var(--ok); } .toast.bad { border-left-color: var(--bad); } .toast.warn { border-left-color: var(--review); }
  .toast.claude { border-left-color: var(--claude); } .toast.codex { border-left-color: var(--codex); } .toast.gemini { border-left-color: var(--gemini); }
  .toast.out { animation: toastout .3s ease forwards; }
  @keyframes toastin { from { opacity: 0; transform: translateX(40px) scale(.95); } }
  @keyframes toastout { to { opacity: 0; transform: translateX(40px); } }
  #fx { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: -1; }
  body.still #fx { display: none; }
  .confetti { position: fixed; inset: 0; pointer-events: none; z-index: 50; overflow: hidden; }
  .confetti i { position: absolute; top: -14px; width: 8px; height: 13px; border-radius: 2px; animation: fall var(--d, 2s) cubic-bezier(.3,.6,.6,1) forwards; }
  @keyframes fall { to { transform: translate(var(--x, 0), 106vh) rotate(var(--r, 540deg)); } }
  .tools { display: flex; gap: 6px; justify-content: flex-end; margin-top: 8px; flex-wrap: wrap; }
  .tbtn { font: inherit; font-size: 12px; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--line); background: var(--card); color: var(--ink); cursor: pointer; text-decoration: none; }
  .tbtn.on { background: var(--ink); color: var(--bg); border-color: var(--ink); }
  .tbtn.hot { background: var(--plan); color: var(--on-accent); border-color: var(--plan); }
  .brandlogo { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 0; }
  .brandlogo .logo { display: block; height: 34px; width: auto; filter: drop-shadow(0 0 14px color-mix(in oklab, var(--accent) 35%, transparent)); animation: logoIn .7s cubic-bezier(.2, 1.2, .4, 1) both; }
  @keyframes logoIn { from { opacity: 0; transform: translateX(-10px); filter: blur(4px); } }
  /* 讀取中的骨架 */
  .skel { display: block; height: 11px; margin: 7px 0; width: min(420px, 70vw); border-radius: 6px; background: linear-gradient(90deg, color-mix(in oklab, var(--fg) 5%, transparent) 25%, color-mix(in oklab, var(--fg) 16%, transparent) 50%, color-mix(in oklab, var(--fg) 5%, transparent) 75%); background-size: 200% 100%; animation: skel 1.2s linear infinite; }
  .skel.w60 { width: min(250px, 45vw); }
  @keyframes skel { from { background-position: 100% 0; } to { background-position: -100% 0; } }
  /* 卡片跟著滑鼠的光（玻璃儀表板的反光） */
  .agent::before, .panel::before { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: 0; transition: opacity .3s; background: radial-gradient(260px circle at var(--mx, 50%) var(--my, 50%), color-mix(in oklab, var(--info) 10%, transparent), transparent 60%); }
  .agent:hover::before, .panel:hover::before { opacity: 1; }
  .panel { position: relative; }
  /* 冷卻：畫面四周結一層霜，按繼續就退掉 */
  #frost { position: fixed; inset: 0; pointer-events: none; z-index: 5; opacity: 0; transition: opacity 1.2s ease; box-shadow: inset 0 0 120px 30px color-mix(in oklab, var(--codex) 22%, transparent); }
  body.cooling #frost { opacity: 1; }
  body.stopping-fx #frost { opacity: 1; box-shadow: inset 0 0 140px 30px color-mix(in oklab, var(--danger) 25%, transparent); transition: opacity .3s; }
  .tbtn.new { color: var(--ok); border-color: color-mix(in oklab, var(--success) 55%, transparent); box-shadow: 0 0 14px -4px color-mix(in oklab, var(--success) 70%, transparent); animation: newIn .5s cubic-bezier(.2, 1.3, .4, 1) both, newGlow 2.4s ease-in-out .6s 3; }
  @keyframes newIn { from { opacity: 0; transform: translateY(-6px) scale(.9); } }
  @keyframes newGlow { 50% { box-shadow: 0 0 22px 2px color-mix(in oklab, var(--success) 55%, transparent); } }
  /* 結案：印章從上面壓下來，蓋出紅色的「結案」印記（原創，程式畫的），然後印記縮到標題列留著 */
  .stamp2 { position: fixed; left: 50%; top: 40%; z-index: 90; pointer-events: none; width: 0; height: 0; }
  .stamp2 .tool { position: absolute; left: -62px; top: -150px; width: 124px; height: 150px; animation: stampTool .62s cubic-bezier(.55, 0, .3, 1) both; }
  .stamp2 .tool::before { content: ""; position: absolute; left: 44px; top: 0; width: 36px; height: 52px; border-radius: 18px 18px 8px 8px; background: linear-gradient(90deg, var(--border), var(--claude) 45%, var(--claude)); box-shadow: inset 0 -6px 0 color-mix(in oklab, var(--shadow-color) 25%, transparent); }
  .stamp2 .tool::after { content: ""; position: absolute; left: 6px; top: 50px; width: 112px; height: 100px; border-radius: 10px; background: linear-gradient(180deg, var(--surface-2), var(--surface) 70%, var(--claude) 70%, var(--claude)); box-shadow: 0 10px 24px color-mix(in oklab, var(--shadow-color) 45%, transparent), inset 0 2px 0 color-mix(in oklab, var(--fg) 8%, transparent); }
  @keyframes stampTool { 0% { opacity: 0; transform: translateY(-120px) scale(1.25); } 30% { opacity: 1; transform: translateY(0) scale(1); } 38% { transform: translateY(4px) scale(1.04, .94); } 52% { opacity: 1; transform: translateY(-8px); } 100% { opacity: 0; transform: translateY(-160px) scale(1.1); } }
  .imprint { position: absolute; display: grid; place-items: center; gap: 2px; padding: 10px 22px 8px; color: var(--claude); border: 4px double currentColor; border-radius: 12px; transform: translate(-50%, -50%) rotate(-8deg); filter: url(#ink); text-shadow: 0 0 1px currentColor; white-space: nowrap; }
  .imprint b { font-size: 46px; font-weight: 900; letter-spacing: .28em; line-height: 1.05; padding-left: .28em; }
  .imprint small { font: 700 11px/1 var(--mono, monospace); letter-spacing: .3em; }
  .stamp2 .imprint { left: 0; top: 0; opacity: 0; animation: inkIn .5s ease-out .19s both; }
  @keyframes inkIn { 0% { opacity: 0; transform: translate(-50%, -50%) rotate(-8deg) scale(1.12); filter: url(#ink) blur(3px); } 18% { opacity: 1; } 100% { opacity: .95; transform: translate(-50%, -50%) rotate(-8deg) scale(1); filter: url(#ink); } }
  .stamp2 .splat { position: absolute; left: 0; top: 0; width: 6px; height: 6px; border-radius: 50%; background: var(--claude); opacity: 0; animation: splat .45s ease-out .19s both; }
  @keyframes splat { 0% { opacity: .9; transform: translate(-50%, -50%) scale(.4); } 100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) scale(1); } }
  body.thud .wrap { animation: thud .18s steps(3, end); }
  @keyframes thud { 0% { transform: translateY(3px); } 50% { transform: translate(-2px, -1px); } 100% { transform: none; } }
  /* 標題列上留著的小印記：只在已結案時出現，在版面裡佔自己的位置，不蓋到別的東西 */
  .seal { display: inline-grid; place-items: center; vertical-align: middle; margin: 2px 12px 2px 6px; padding: 3px 9px 2px; color: var(--claude); border: 3px double currentColor; border-radius: 8px; transform: rotate(-8deg); filter: url(#ink); line-height: 1; }
  .seal[hidden] { display: none; }
  .seal b { font-size: 17px; font-weight: 900; letter-spacing: .2em; padding-left: .2em; }
  .seal small { font: 700 8px/1.2 var(--mono, monospace); letter-spacing: .12em; }
  .seal.land { animation: sealLand .32s steps(4, end); }
  @keyframes sealLand { 0% { transform: rotate(-8deg) scale(1.6); opacity: .3; } 60% { transform: rotate(-8deg) scale(.92); opacity: 1; } 100% { transform: rotate(-8deg); } }
  .pbtn { font: inherit; font-size: 12px; padding: 2px 8px; border-radius: 6px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); cursor: pointer; }
  .replay { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .replay input[type=range] { flex: 1 1 180px; accent-color: var(--plan); }
  .replay .tc { font-variant-numeric: tabular-nums; color: var(--muted); font-size: 13px; }
  .replay select { font: inherit; padding: 6px 8px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); }
  .stat .v { font-variant-numeric: tabular-nums; }
  .pill { transition: background .3s; }
  .pill.usage { margin-left: 6px; background: transparent; color: var(--muted); border: 1px solid currentColor; box-shadow: none; font-size: 12px; padding: 3px 10px; font-variant-numeric: tabular-nums; }
  .pill.usage.key { color: var(--warning); }
  .pill.usage.hit { color: var(--claude); }
  body.still *, body.still *::before, body.still *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }


  /* ── 科技感主題（深色、兩側發光、動態標誌）── */
${THEME_CSS}
  .wrap { max-width: 1180px; }
  header h1 { font-size: 28px; margin: 0 0 6px; }
  .goal { color: var(--muted); }
  .pill { color: var(--on-bright); font-family: ${FONT_DISPLAY}; letter-spacing: .02em; box-shadow: 0 0 22px -6px currentColor; }
  .st-running { box-shadow: 0 0 22px -4px var(--code); }
  .st-stopped, .st-failed, .st-paused { color: var(--on-accent); }
  .role { color: var(--on-bright); } .r-plan { color: var(--on-accent); }
  .btn.ok, .btn.warn { color: var(--on-bright); }
  .conn { font-family: ${FONT_MONO}; font-size: 12px; }

  .track { grid-template-columns: 1fr minmax(180px, 300px) 1fr; gap: 18px; margin: 22px 0 16px; }
  .agent { display: flex; gap: 16px; align-items: center; background: var(--card); border: 1px solid var(--line); border-radius: 22px; padding: 18px 20px; -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
  .agent { flex-wrap: wrap; }
  .agent .brood { flex-basis: 100%; }
  .agent.right { flex-direction: row-reverse; text-align: right; }
  .agent.right .brood { justify-content: flex-end; }
  .agent .emb-wrap { flex: 0 0 auto; width: 108px; height: 108px; filter: saturate(.45) brightness(.75); transition: filter .6s; }
  .agent.active .emb-wrap { filter: none; }
  .agent .info { flex: 1; min-width: 0; }
  .agent .name { font-family: ${FONT_DISPLAY}; font-size: 28px; font-weight: 600; letter-spacing: .01em; }
  .agent.right .name { justify-content: flex-end; }
  .agent .dot { display: none; }
  .agent.claude .name { color: var(--claude); } .agent.codex .name { color: var(--codex); } .agent.gemini .name { color: var(--gemini); }
  .agent.claude.active { border-color: color-mix(in oklab, var(--claude) 55%, transparent); background: linear-gradient(115deg, color-mix(in oklab, var(--claude) 16%, transparent), var(--card) 62%); box-shadow: 0 0 0 1px color-mix(in oklab, var(--claude) 20%, transparent), 0 18px 50px -18px color-mix(in oklab, var(--claude) 60%, transparent); }
  .agent.codex.active { border-color: color-mix(in oklab, var(--accent) 60%, transparent); background: linear-gradient(245deg, color-mix(in oklab, var(--accent) 20%, transparent), var(--card) 62%); box-shadow: 0 0 0 1px color-mix(in oklab, var(--accent) 22%, transparent), 0 18px 50px -18px color-mix(in oklab, var(--accent) 70%, transparent); }
  .agent.gemini.active { border-color: color-mix(in oklab, var(--accent) 60%, transparent); background: linear-gradient(245deg, color-mix(in oklab, var(--accent) 20%, transparent), var(--card) 62%); box-shadow: 0 0 0 1px color-mix(in oklab, var(--accent) 22%, transparent), 0 18px 50px -18px color-mix(in oklab, var(--accent) 70%, transparent); }
  .agent.right .now, .agent.right .ack, .agent.right .job { direction: ltr; }
  /* 角色跟著 AI 走：Claude 是橘色小章魚，Codex 是小雲朵，Gemini 是紫色小星星 */
  .agent:not(.codex) .emb-codex, .agent:not(.claude) .emb-claude, .agent:not(.gemini) .emb-gemini { display: none; }
  .agent .emb-wrap { position: relative; }
  .agent .hat { display: inline-block; font-size: 12px; letter-spacing: .06em; padding: 2px 10px; border-radius: 999px; border: 1px solid var(--line2, var(--line)); color: var(--muted); margin-bottom: 4px; }
  .agent.claude .hat { border-color: color-mix(in srgb, var(--claude) 45%, transparent); }
  .agent.codex .hat { border-color: color-mix(in srgb, var(--codex) 45%, transparent); }
  .agent.gemini .hat { border-color: color-mix(in srgb, var(--gemini) 45%, transparent); }
  .agent .twin-no { display: none; position: absolute; right: 2px; bottom: 4px; min-width: 24px; height: 24px; padding: 0 6px; border-radius: 12px; font: 700 13px/24px ${FONT_MONO}; text-align: center; color: var(--bg); background: var(--claude); box-shadow: 0 0 10px color-mix(in srgb, var(--claude) 60%, transparent); }
  .agent.codex .twin-no { background: var(--codex); box-shadow: 0 0 10px color-mix(in srgb, var(--codex) 60%, transparent); }
  .agent.gemini .twin-no { background: var(--gemini); box-shadow: 0 0 10px color-mix(in srgb, var(--gemini) 60%, transparent); }
  .agent.twin .twin-no { display: block; }
  .agent.twin.right .emb { filter: hue-rotate(-22deg) saturate(1.15); }
  .agent.morph .emb-wrap { animation: morph .95s cubic-bezier(.5,-.3,.4,1.4); }
  .agent.morph .emb-wrap::before { content: ""; position: absolute; inset: 8%; border-radius: 50%; background: radial-gradient(circle, color-mix(in oklab, var(--fg) 90%, transparent), transparent 65%); opacity: 0; animation: poof .95s ease-out; pointer-events: none; }
  @keyframes morph { 0% { transform: none; filter: none; } 40% { transform: scale(.25) rotate(200deg); filter: blur(3px) brightness(2); } 55% { transform: scale(.2) rotate(240deg); filter: blur(4px) brightness(2.4); } 80% { transform: scale(1.15) rotate(355deg); filter: none; } 100% { transform: none; } }
  @keyframes poof { 0%, 30% { opacity: 0; transform: scale(.3); } 50% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1.8); } }
  .agent .acct { margin-top: 6px; font-size: 13px; color: var(--muted); }
  .agent .acct b { color: var(--ink); font-weight: 600; }
  .agent .acct .subm { opacity: .8; }
  .agent .acct .fell { color: var(--warn, var(--warning)); }
  .baton { gap: 2px; }
  .round { font-family: ${FONT_DISPLAY}; font-size: 40px; font-weight: 600; letter-spacing: .02em; font-variant-numeric: tabular-nums; }
  .round small { font-family: ${FONT_DISPLAY}; }
  .arrow { display: none; }
  .lane { max-width: none; width: 100%; height: 64px; margin: 2px 0; background: none; border-radius: 0; }
  .lane .beam { position: absolute; inset: 0; height: 100%; }
  .ball { z-index: 1; width: 14px; height: 14px; margin-top: -7px; background: radial-gradient(circle, var(--on-accent) 0 20%, var(--claude-hi) 45%, var(--claude) 75%); box-shadow: 0 0 18px 5px color-mix(in oklab, var(--claude) 55%, transparent); }
  .lane.at-right .ball { left: calc(100% - 14px); background: radial-gradient(circle, var(--on-accent) 0 20%, var(--codex-hi) 45%, var(--codex) 75%); box-shadow: 0 0 18px 5px color-mix(in oklab, var(--accent) 70%, transparent); }
  .lane.idle .ball { opacity: .25; }
  .phase { font-family: ${FONT_DISPLAY}; letter-spacing: .03em; }

  .panel, .turn, .chip, .stat { -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
  .panel { border-radius: 16px; border-color: var(--line); }
  .panel h2 { font-family: ${FONT_DISPLAY}; font-weight: 600; letter-spacing: .02em; }
  .stat { background: color-mix(in oklab, var(--bg) 55%, transparent); border: 1px solid var(--line); }
  .stat .v { font-family: ${FONT_DISPLAY}; font-weight: 600; }
  .chip { border-radius: 9px; }
  .chip.claude { border-top: 3px solid var(--claude); box-shadow: inset 0 10px 18px -14px color-mix(in oklab, var(--claude) 80%, transparent); }
  .chip.codex { border-top: 3px solid var(--codex); box-shadow: inset 0 10px 18px -14px color-mix(in oklab, var(--accent) 90%, transparent); }
  .chip.gemini { border-top: 3px solid var(--gemini); box-shadow: inset 0 10px 18px -14px color-mix(in oklab, var(--accent) 90%, transparent); }
  .chip.running { outline-color: var(--code); }
  .turn { border-radius: 14px; }
  .turn.claude { border-left-color: var(--claude); } .turn.codex { border-left-color: var(--codex); } .turn.gemini { border-left-color: var(--gemini); }
  pre, .dbody, .f, .ops td.t { font-family: ${FONT_MONO}; }
  pre { background: color-mix(in oklab, var(--bg) 50%, transparent); }
  .notebox textarea, .opsbar input { border-color: var(--line2); background: color-mix(in oklab, var(--bg) 55%, transparent); }
  .notebox textarea:focus, .opsbar input:focus { outline: none; border-color: var(--codex-hi); box-shadow: 0 0 0 3px color-mix(in oklab, var(--info) 16%, transparent); }
  .notes li { background: color-mix(in oklab, var(--bg) 50%, transparent); }
  .modal { background: color-mix(in oklab, var(--bg) 70%, transparent); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); }
  .modal-in, .toast { background: var(--card-solid); border-color: var(--line2); }
  .ops th { background: var(--card-solid); }
  .stopbar { background: color-mix(in oklab, var(--bg) 80%, transparent); border-top-color: var(--line); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
  .stop { box-shadow: 0 0 0 1px color-mix(in oklab, var(--danger) 50%, transparent), 0 10px 32px -8px color-mix(in oklab, var(--danger) 80%, transparent); }
  .pause { background: color-mix(in oklab, var(--surface) 90%, transparent); }
  .tbtn { background: color-mix(in oklab, var(--surface) 80%, transparent); border-color: var(--line2); }
  .tbtn.on { background: var(--codex-hi); color: var(--on-bright); border-color: var(--codex-hi); }
  .replay input[type=range] { accent-color: var(--codex-hi); }
  .st-clarifying { background: var(--plan); color: var(--on-accent); } .st-milestone, .st-closed { background: var(--ok); }
${MD_CSS}
  .docbox .modal-in { width: min(1100px, 100%); }
  .docbox .dv-body { overflow: auto; padding: 14px 18px 20px; }
  .docbox .dv-head { padding: 10px 14px 0; }
${PM_CSS}

  @media (max-width: 680px) {
    .tools { justify-content: flex-start; }
    .dl { grid-template-columns: 3em 3em 1.2em 1fr; }
    .ops .hide-m { display: none; }
    .track { grid-template-columns: 1fr; }
    .baton { flex-direction: row; gap: 14px; }
    .arrow { transform: rotate(90deg); } .arrow.to-left { transform: rotate(-90deg); }
    .meta { margin-left: 0; width: 100%; }
    .stop { flex: 1; } .pause { flex: 0 0 auto; }
    .stopbar .hint { display: none; }
    .hist .hide-m { display: none; }
  }
  @media (max-width: 680px) {
    .agent .emb-wrap { width: 72px; height: 72px; }
    .agent .name { font-size: 22px; }
    .baton { flex-direction: column; gap: 0; }
    .round { font-size: 30px; }
  }
${HUD_CSS}
  /* ── 像素風：角色、分身、變身都一格一格動 ── */
  .agent .emb-wrap { width: 120px; height: 120px; border-radius: 0; background:
      linear-gradient(color-mix(in srgb, var(--hud-c, var(--hud)) 9%, transparent) 1px, transparent 1px) 0 0 / 10px 10px,
      linear-gradient(90deg, color-mix(in srgb, var(--hud-c, var(--hud)) 9%, transparent) 1px, transparent 1px) 0 0 / 10px 10px;
    clip-path: polygon(0 10px, 10px 10px, 10px 0, calc(100% - 10px) 0, calc(100% - 10px) 10px, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 10px calc(100% - 10px), 0 calc(100% - 10px)); }
  .agent.morph .emb-wrap { animation: px-morph .9s steps(9, end); clip-path: none; }
  .agent.morph .emb-wrap::before { inset: 0; border-radius: 0; background: none; width: 8px; height: 8px; left: calc(50% - 4px); top: calc(50% - 4px); color: var(--on-accent);
    box-shadow: -36px -36px 0 currentColor, 36px -36px 0 currentColor, -36px 36px 0 currentColor, 36px 36px 0 currentColor, 0 -48px 0 currentColor, 0 48px 0 currentColor, -48px 0 0 currentColor, 48px 0 0 currentColor;
    animation: px-poof .9s steps(6, end); }
  @keyframes px-morph { 0% { transform: none; } 30% { transform: scale(.5); filter: brightness(2.2); } 50% { transform: scale(.25); filter: brightness(3) saturate(0); } 75% { transform: scale(1.2); filter: brightness(1.4); } 100% { transform: none; } }
  @keyframes px-poof { 0%, 30% { opacity: 0; transform: scale(.2); } 50% { opacity: 1; transform: scale(.6); } 100% { opacity: 0; transform: scale(1.3); } }
  .agent.gulp .emb-wrap { animation: px-gulp .5s steps(4, end) 2; }
  @keyframes px-gulp { 0%,100% { transform: none; } 40% { transform: scale(1.1, .9); } 70% { transform: scale(.95, 1.05); } }
  .kid { border-radius: 0; clip-path: polygon(0 4px, 4px 4px, 4px 0, calc(100% - 4px) 0, calc(100% - 4px) 4px, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 4px calc(100% - 4px), 0 calc(100% - 4px));
    animation-name: px-kid-split; animation-timing-function: steps(7, end); }
  .kid svg { width: 48px; height: 48px; }
  .kid.running svg { animation: px-kid-work .6s steps(1, end) infinite; }
  .brood.absorb .kid { animation-name: px-kid-absorb; animation-timing-function: steps(8, end); }
  @keyframes px-kid-split { 0% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(.2); } 60% { opacity: 1; transform: translate(0, 0) scale(1.15, .85); } 80% { transform: scale(.95, 1.05); } 100% { opacity: 1; transform: none; } }
  @keyframes px-kid-absorb { 0% { transform: none; opacity: 1; } 30% { transform: scale(1.1, .9); } 100% { transform: translate(var(--dx), var(--dy)) scale(.1); opacity: 0; } }
  @keyframes px-kid-work { 0% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
  /* 分裂：主角色先擠一下（像細胞一分為二），小分身沿著弧線飛到自己的位置；名牌從左邊快速展開 */
  .agent.mitosis .emb-wrap { animation: mitosis .42s steps(6, end); }
  @keyframes mitosis { 0% { transform: none; } 30% { transform: scale(1.22, .8); } 55% { transform: translateY(-4px) scale(.86, 1.14); } 80% { transform: scale(1.05, .96); } 100% { transform: none; } }
  .kid { transform-origin: 0 50%; animation: kid-unfold .28s steps(5, end) both; animation-delay: calc(var(--k) * 90ms + 40ms); }
  .kid.wait svg { opacity: 0; }
  @keyframes kid-unfold { 0% { opacity: 0; transform: scaleX(.12); } 60% { opacity: 1; transform: scaleX(1.05); } 100% { opacity: 1; transform: none; } }
  .brood.absorb .kid { animation: kid-fold .26s steps(4, end) forwards; animation-delay: calc(var(--k) * 70ms + 220ms); }
  @keyframes kid-fold { 0% { opacity: 1; transform: none; } 100% { opacity: 0; transform: scaleX(.1); } }
  .kid-ghost { position: absolute; left: 0; top: 0; z-index: 60; pointer-events: none; width: 48px; height: 48px; filter: drop-shadow(0 0 7px currentColor); will-change: transform; }
  .kid-ghost svg { width: 100%; height: 100%; display: block; }
  body.cooling .px .eyes { transform: none; }
  body.cooling .px .eyes .open { visibility: hidden; animation: none; }
  body.cooling .px .eyes .shut { visibility: visible; animation: none; }
  body.cooling .agent .emb-wrap::after { content: "Z z z"; font-family: ${FONT_MONO}; animation: px-zzz 2.4s steps(6, end) infinite; }
  @media (max-width: 680px) { .agent .emb-wrap { width: 72px; height: 72px; } .kid svg { width: 36px; height: 36px; } }
  @keyframes px-zzz { 0% { opacity: 0; transform: translate(0, 6px); } 30% { opacity: 1; } 100% { opacity: 0; transform: translate(12px, -16px); } }
  .gauge-wrap > .round { font-size: 30px; }
  .gauge-wrap > .round small { display: block; font-size: 12px; color: var(--muted); margin-top: 2px; }
${GAUGE_CSS}
${SFX_CSS}
  /* ── v0.9 排版整理：同一套間距、清楚的分區、手機不擠不被蓋住 ── */
  [hidden] { display: none !important; }
  /* 畫面不跳：瀏覽器本身的捲動錨點也打開；每個捲動區自己捲，捲到底不會帶著整頁跑 */
  html { overflow-anchor: auto; scroll-behavior: auto; }
  pre.live, .timeline, .pmlog, .reqs { overscroll-behavior: contain; }
  .livewrap { position: relative; }
  .jumpnew { position: absolute; right: 12px; bottom: 10px; z-index: 3; font: 600 12px/1 inherit; padding: 7px 12px; border-radius: 99px; border: 1px solid var(--hud); background: color-mix(in srgb, var(--card) 85%, var(--bg-2)); color: var(--ink); cursor: pointer; box-shadow: 0 4px 16px color-mix(in oklab, var(--shadow-color) 35%, transparent); }
  .jumpnew:hover { background: var(--card); }
  .wrap { max-width: 1240px; padding: 20px clamp(12px, 3vw, 28px) calc(120px + env(safe-area-inset-bottom)); }
  .wrap > section, .wrap > .panel, .pmwrap { scroll-margin-top: 12px; }
  .wrap > .panel, .pmwrap, .hud { margin-top: 0; margin-bottom: 16px; }
  .pmwrap { gap: 16px; align-items: start; }
  .pmwrap > .panel { min-width: 0; }
  header { align-items: center; row-gap: 10px; margin-bottom: 4px; }
  header > div:first-child { min-width: 0; flex: 1 1 320px; }
  header > div:nth-child(2) { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; max-width: 100%; }
  header .tools { margin-top: 2px; }
  .goal { font-size: 15px; color: var(--ink); opacity: .92; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .goal .gl { color: var(--muted); margin-right: .35em; }
  .track { margin: 16px 0; }
  .agent { min-width: 0; }
  .agent .info > * { overflow-wrap: anywhere; }
  .panel > h2:first-child, .panel h2 { line-height: 1.3; }
  .pmlog li.pm:has(.md-doc) { max-width: 100%; }
  .stopbar { gap: 10px; flex-wrap: wrap; }
  @media (max-width: 900px) {
    .track { grid-template-columns: 1fr; gap: 12px; }
    .baton { flex-direction: row; justify-content: center; gap: 16px; min-height: 0; }
    .baton .arrow { transform: rotate(90deg); }
    .baton .lane { flex: 1; max-width: 360px; }
  }
  @media (max-width: 680px) {
    header > div:nth-child(2) { align-items: stretch; width: 100%; flex-direction: row; flex-wrap: wrap; justify-content: space-between; }
    .agent { flex-wrap: wrap; padding: 12px 14px; gap: 12px; border-radius: 18px; }
    .agent.right { flex-direction: row; text-align: left; }
    .agent.right .name, .agent.right .brood { justify-content: flex-start; }
    .agent .emb-wrap { width: 64px; height: 64px; }
    .agent .name { font-size: 21px; }
    .baton { gap: 10px; }
    .baton .phase { display: none; }
    .gauge-wrap { transform: scale(.72); margin: -18px -14px; }
    .wrap > .panel, .pmwrap, .hud { margin-bottom: 12px; }
    .toast { font-size: 13px; padding: 8px 12px; }
  }
${TYPE_CSS}
  /* ── 上方：第一列是名稱＋狀態，第二列是整齊的按鈕列（左邊是動作、右邊是偏好設定）── */
  header { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; column-gap: 16px; row-gap: 12px; }
  header > div:first-child { min-width: 0; }
  header > div:nth-child(2) { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; min-width: 0; }
  header .tools { grid-column: 1 / -1; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 16px; margin: 0; padding: 8px 0 0; border-top: 1px solid var(--line); overflow: visible; }
  header .tgrp { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
  header .tgrp.prefs { justify-content: flex-end; margin-left: auto; }
  header .tgrp:empty { display: none; }
  .goal { line-height: var(--lh-body); overflow-wrap: anywhere; }
  .conn { white-space: nowrap; }
  /* ── 底部：停止列和通知合成一條「底座」，通知出現在停止列上面那一行，不會壓到畫面內容 ── */
  .stopbar { flex-wrap: wrap; z-index: 45; }
  .stopbar .toasts { position: static; order: -1; flex: 1 1 100%; width: auto; max-width: none; margin: 0; display: flex; flex-direction: column; align-items: center; gap: 0; pointer-events: none; z-index: auto; left: auto; right: auto; bottom: auto; }
  .stopbar .toasts:empty { display: none; }
  @media (min-width: 1100px) { .stopbar .toasts { flex: 0 1 520px; } }
  .stopbar .toasts .toast { width: 100%; max-width: 720px; text-align: center; box-shadow: none; padding: 7px 14px; font-size: var(--fs-sm); line-height: 1.4; border-radius: 10px; }
  .stopbar .toasts .toast:not(:last-child) { display: none; }
  @keyframes toastin { from { opacity: 0; transform: translateY(8px); } }
  @keyframes toastout { to { opacity: 0; transform: translateY(8px); } }
  .wrap { padding-bottom: calc(var(--dock-h, 96px) + 28px); }
  /* 圓形儀表裡的字留在圈圈裡面，不壓到外圈（英文的 Round 2、Overall progress 比較長） */
  .gauge-wrap > .round > span { display: block; white-space: nowrap; line-height: 1.1; }
  html[lang="en"] .gauge-wrap > .round > span { font-size: 21px; letter-spacing: 0; margin-top: 6px; }
  .ring-c small { max-width: 76px; margin: 4px auto 0; line-height: 1.25; white-space: normal; text-wrap: balance; }
  @media (max-width: 680px) {
    header { grid-template-columns: 1fr; }
    header > div:nth-child(2) { flex-direction: row; flex-wrap: wrap; align-items: center; justify-content: space-between; text-align: left !important; }
    header .tools { flex-wrap: wrap; overflow: visible; justify-content: flex-start; padding-bottom: 0; }
    header .tgrp, header .tgrp.prefs { justify-content: flex-start; margin-left: 0; flex-basis: 100%; }
    .stopbar .toasts .toast { font-size: var(--fs-xs); padding: 6px 10px; }
  }
${POLISH_CSS}
${SKY_CSS}
${TABS_CSS}
${DESIGN_CSS}
${SMOOTH_CSS}
${ANNOTATE_CSS}
  /* ── v0.21 版面整理：主要狀態先看到，次要的收好 ── */
  .agent .job { display: none; } /* 跟上面的角色標籤（規劃・審查／實作）重複 */
  .turn .tfold { margin: 0 14px 12px; border: 1px solid var(--line); border-radius: var(--r-sm, 10px); }
  .turn .tfold > summary { list-style: none; cursor: pointer; padding: 8px 12px; font-size: 13px; color: var(--muted); display: flex; align-items: center; gap: 8px; }
  .turn .tfold > summary::-webkit-details-marker { display: none; }
  .turn .tfold > summary::before { content: "▸"; transition: transform .2s; }
  .turn .tfold[open] > summary::before { transform: rotate(90deg); }
  .turn .tfold > summary:hover { color: var(--ink); }
  .turn .tfold .tbody { border-top: 1px dashed var(--line); }
  /* 每一棒標題上的小按鈕（工單、網站檢查）和右上角的「原文」用同一種樣子 */
  .pbtn, .turn .rawbtn { min-height: 26px; padding: 0 10px; border-radius: var(--r-sm, 8px); display: inline-flex; align-items: center; gap: 5px; font-size: 12px; line-height: 1; }
  .turn summary .meta { margin-left: auto; }
  @media (max-width: 680px) {
    /* 上方按鈕：動作排成一列，放不下就左右滑，不再擠成三排 */
    header { grid-template-columns: minmax(0, 1fr); }
    header .tools { flex-wrap: nowrap; align-items: center; gap: 8px; min-width: 0; max-width: 100%; }
    header .tgrp.acts { min-width: 0; }
    header .tgrp.acts { flex: 1 1 auto; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-mask-image: linear-gradient(90deg, var(--bg-2) 85%, transparent); mask-image: linear-gradient(90deg, var(--bg-2) 85%, transparent); padding-right: 18px; }
    header .tgrp.acts::-webkit-scrollbar { display: none; }
    header .tgrp.acts .tbtn { flex: 0 0 auto; white-space: nowrap; }
    header .tgrp.prefs { flex: 0 0 auto; flex-basis: auto; flex-wrap: nowrap; margin-left: 0; }
    /* 子代理小卡：只留名字和狀態，細節看下面的分工表 */
    .kid .kl { display: none; }
    .turn summary .meta { margin-left: 0; flex-basis: 100%; }
    /* 分工表：狀態放在名字同一行的右邊，不再被擠到最左邊的窄欄 */
    .wtab .wt-row > .wt-st { grid-column: 3; grid-row: 1; text-align: right; }
    .wtab .wt-st small { white-space: nowrap; }
    /* AI 回覆裡的表格：手機上左右滑，不把字拆成一個一個 */
    .turn .tbody .turn-md { padding: 44px 14px 14px; }
    .turn-md .md-table th, .turn-md .md-table td { min-width: 6.5em; }
    .turn-md .md-table td:first-child, .turn-md .md-table th:first-child { min-width: 2.5em; }
  }
${FILEMAP_CSS}
${LABELS_CSS}
${VERSIONS_CSS}
${GIT_CSS}
${SKILLS_CSS}
${GUARD_CSS}
${SWARM_CSS}
  /* 自訂 AI（使用者登記的終端機 AI）：綠色小機器人 */
  :root { }
  .agent:not(.bot) .emb-bot { display: none; }
  .agent.bot .name { color: var(--bot); }
  .agent.bot { --tint: var(--custom); --sweep: 245deg;
    background: var(--glass-fill, var(--card)), linear-gradient(170deg, color-mix(in oklab, var(--tint) 34%, transparent), color-mix(in oklab, var(--tint) 8%, transparent) 34%, color-mix(in oklab, var(--tint) 4%, transparent) 70%, color-mix(in oklab, var(--tint) 14%, transparent)) border-box; }
  .agent.bot.active { border-color: color-mix(in oklab, var(--success) 60%, transparent); background: linear-gradient(245deg, color-mix(in oklab, var(--success) 20%, transparent), var(--card) 62%); box-shadow: 0 0 0 1px color-mix(in oklab, var(--success) 22%, transparent), 0 18px 50px -18px color-mix(in oklab, var(--success) 70%, transparent); }
  .agent.bot .hat { border-color: color-mix(in srgb, var(--bot) 45%, transparent); }
  .agent.bot .twin-no { background: var(--bot); box-shadow: 0 0 10px color-mix(in srgb, var(--bot) 60%, transparent); }
  .agent.bot::after { background: linear-gradient(90deg, transparent, var(--bot), transparent); }
  .bot .dot { background: var(--bot); }
  .chip.bot { border-top: 3px solid var(--bot); }
  .turn.bot { border-left-color: var(--bot); }
  .toast.bot { border-left-color: var(--bot); }
  .bar .c4 { background: var(--bot); }

  /* 每一棒的 AI 回覆：排版好的 Markdown（右上角可切回原文） */
  .turn .tbody { position: relative; border-top: 1px dashed var(--line); }
  .turn .turn-md { padding: 12px 64px 14px 14px; max-height: 460px; overflow: auto; font-size: 14px; line-height: 1.7; overscroll-behavior: contain; }
  .turn .turn-md h1 { font-size: 1.3em; } .turn .turn-md h2 { font-size: 1.16em; } .turn .turn-md h3 { font-size: 1.04em; }
  .turn .tbody pre.rawtext { border-top: 0; padding-right: 64px; }
  .turn:not(.raw) .tbody pre.rawtext, .turn.raw .tbody .turn-md { display: none; }
  .turn .rawbtn { position: absolute; top: 8px; right: 14px; z-index: 1; font-size: 12px; font-weight: 600; line-height: 1; padding: 5px 9px; border-radius: 7px; color: var(--muted); background: var(--card); border: 1px solid var(--line2); cursor: pointer; }
  .turn .rawbtn:hover { color: var(--ink); border-color: var(--codex); }
  .turn .rawbtn:focus-visible { outline: 2px solid var(--codex); outline-offset: 2px; }
${TOKENS_CSS}
</style>
</head>
<body>
${SKY_HTML}
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="ink" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.5" result="d"/><feTurbulence type="fractalNoise" baseFrequency="1.6" seed="3" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.9" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></svg>
<canvas id="fx" aria-hidden="true"></canvas>
<div id="frost" aria-hidden="true"></div>
<div class="topbar" id="topbar"><i></i></div>
<div class="wrap">
  <header>
    <div>
      <h1 class="brand brandlogo">${logoImg("logo", 34)}</h1>
      <div class="goal" id="goal"><span class="skel"></span><span class="skel w60"></span></div>
    </div>
    <div style="text-align:right">
      <span class="seal" id="seal" hidden><b data-en="CLOSED">結案</b><small id="seal-d"></small></span><span class="pill st-running" id="status">連線中</span><span class="pill usage" id="usage" hidden></span><span class="pill modes" id="modes" hidden></span>
      <div class="conn" id="conn"></div>
    </div>
    <div class="tools">
      <div class="tgrp acts">
        <button class="tbtn hot" id="replay-start" hidden>▶ 重播這次任務</button>
        <button class="tbtn" id="fm-open" title="把工作資料夾畫成節點圖：資料夾、檔案、誰引用誰，這次改過的會標顏色">🕸 檔案架構</button>
        <button class="tbtn" id="git-open" data-en="🌿 Branches" title="分支圖：像 VS Code 那樣一列一個提交，左邊彩色線是分支，點一列看改了哪些檔案（只看，不改你的 git）" data-en-title="Branch graph: one commit per row with colored branch lines, like VS Code. Click a row to see the files it changed (read-only)">🌿 分支圖</button>
        <button class="tbtn" id="skill-open" hidden data-en="🧩 Skills" title="每項任務用了哪個做法說明書（skill），和建議安裝的（你按了才裝）" data-en-title="Which how-to guide (skill) each task uses, and suggested ones (installed only if you press Install)">🧩 Skill</button><span class="sk-n" hidden></span>
        <button class="tbtn" id="ver-open" data-en="🕘 Versions" title="每一棒自動存的版本點：看每一版改了哪些檔案，需要時退回到某一版">🕘 版本</button>
        <button class="tbtn" id="docs-open" hidden title="PRD、規格書、專案指示、規則、交接文件：用 Markdown 排好版看，也能切換看原文">📄 文件</button>
        <button class="tbtn new" id="newproj" hidden title="回到啟動頁，用新的表單、新的資料夾開下一個專案（這次的紀錄都會留著）">＋ 開新專案</button>
        <button class="tbtn hot" id="report" title="正式的結案報告（PDF）：封面、版本紀錄、需求追溯表、測試、資安、風險、簽核欄，在這台電腦產生">⬇ 下載報告（PDF）</button>
      </div>
      <div class="tgrp prefs">
        <button class="tbtn" id="lang-toggle" translate="no">🌐 English</button>
        <details class="more" id="more"><summary class="tbtn" title="動態效果、音效、通知、HTML 重播版" data-en-title="Motion, sound, notifications, HTML replay" data-en="⋯ More">⋯ 更多</summary>
          <div class="morepanel">
            <button class="tbtn" id="theme-toggle" type="button" data-theme-toggle title="切換深色、淺色或跟系統">主題：跟系統</button>
            <button class="tbtn" id="motion">✨ 動態：開</button>
            ${SFX_HTML}
            <button class="tbtn" id="notify" hidden>🔕 通知：關</button>
            <hr>
            <button class="tbtn" id="report-html" title="把目前的畫面、每一棒的工單和差異存成一個 HTML 檔，可以離線打開、也能重播">⬇ HTML 重播版</button>
          </div>
        </details>
      </div>
    </div>
  </header>

  <div class="nowbar" id="nowbar" role="status" aria-live="polite" hidden></div>

  <section class="track">
    <div class="agent claude left" id="card-lead" data-ai="Claude">
      <div class="emb-wrap">${EMBLEM_CLAUDE}${EMBLEM_CODEX}${EMBLEM_GEMINI}${EMBLEM_BOT}<span class="twin-no" aria-hidden="true"></span></div>
      <div class="info">
        <div class="hat" id="hat-lead">🗺 規劃・審查</div>
        <div class="name"><span class="dot"></span><span id="name-lead">Claude</span></div>
        <div class="job" id="job-lead"></div>
        <div class="now" id="now-lead"></div>
        <div class="ack" id="ack-lead"></div>
        <div class="acct" id="acct-lead" hidden></div>
        <div class="acct" id="model-lead" hidden></div>
      </div>
      <div class="brood" id="brood-lead" aria-live="polite" hidden></div>
    </div>
    <div class="baton">
      <div class="gauge-wrap"><div class="gauge" id="gauge" aria-hidden="true"></div><div class="round" id="round">–</div></div>
      <div class="arrow" id="arrow">➜</div>
      <div class="lane idle" id="lane" aria-hidden="true"><div class="beam"><canvas id="beam"></canvas></div><span class="ball" id="ball"></span></div>
      <div class="phase" id="phase"></div>
    </div>
    <div class="agent codex right" id="card-coder" data-ai="Codex">
      <div class="emb-wrap">${uidSvg(EMBLEM_CLAUDE, "r")}${uidSvg(EMBLEM_CODEX, "r")}${uidSvg(EMBLEM_GEMINI, "r")}${uidSvg(EMBLEM_BOT, "r")}<span class="twin-no" aria-hidden="true"></span></div>
      <div class="info">
        <div class="hat" id="hat-coder">🔧 實作</div>
        <div class="name"><span class="dot"></span><span id="name-coder">Codex</span></div>
        <div class="job" id="job-coder"></div>
        <div class="now" id="now-coder"></div>
        <div class="ack" id="ack-coder"></div>
        <div class="acct" id="acct-coder" hidden></div>
        <div class="acct" id="model-coder" hidden></div>
      </div>
      <div class="brood" id="brood-coder" aria-live="polite" hidden></div>
    </div>
  </section>

  <section class="panel" id="replaybar" hidden>
    <div class="replay">
      <button class="btn primary" id="rp-play">⏸ 暫停重播</button>
      <button class="btn" id="rp-again">↺ 從頭</button>
      <span class="sel"><select id="rp-speed" aria-label="速度"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></span>
      <input type="range" id="rp-pos" min="0" max="1000" value="0" aria-label="播放位置">
      <span class="tc" id="rp-time">0:00 / 0:00</span>
    </div>
    <div class="msg">這是重播：用一次真實執行留下的紀錄，把每一棒壓成幾秒重新演一次。底下的按鈕都能按，但不會真的叫 AI 做事。</div>
  </section>

  <section class="panel warn" id="approvalpanel" hidden></section>
  <section class="panel warn" id="switchpanel" hidden></section>
  <section class="panel cool" id="coolpanel" hidden>
    <div class="coolrow"><span class="snow" aria-hidden="true">🧊</span><div class="cooltext"><b>冷卻中</b>兩位 AI 放下手邊的工作在休息。做到一半的那一棒，按繼續後會從中斷的地方接著做。可以趁現在看看資料夾，或在下面插話。</div>
    <button class="btn ok big" id="cool-go">▶ 繼續</button></div>
  </section>
  <section class="panel" id="benchpanel" hidden></section>
${PM_HTML.replace('<div class="pmwrap"', TABS_HTML + '<div class="pmwrap"')}
${GAUGE_HTML}

  <div class="timeline" id="timeline"></div>

  <section class="panel" id="summary" hidden></section>
  <section class="panel" id="analysis" hidden></section>

  <section class="panel" id="notepanel">
    <h2>✎ 插話給下一棒</h2>
    <div class="notebox">
      <textarea id="note-text" maxlength="4000" placeholder="例如：按鈕改成藍色；或：先不要動 README" data-en-placeholder="e.g. make the button blue; or: leave the README alone"></textarea>
      <span class="sel"><select id="note-to" aria-label="給誰">
        <option value="next">給下一棒（不管是誰）</option>
        <option value="Claude">只給 Claude</option>
        <option value="Codex">只給 Codex</option>
        <option value="Gemini">只給 Gemini</option>
      </select></span>
      ${ANNOTATE_HTML.attachBtn}
      <button class="btn primary" id="note-send">送出</button>
    </div>
    <div class="msg" id="note-msg">會加進下一棒的工單裡。正在做的那一棒收不到，要等它交棒。可以把檔案或截圖拖進來一起給 AI。</div>
    ${ANNOTATE_HTML.pending}
    <ul class="notes" id="notes"></ul>
  </section>

  <div id="turns"></div>

  <section class="panel" id="opspanel" hidden>
    <h2>操作紀錄 <small class="msg" id="ops-count"></small></h2>
    <div class="opsbar">
      <span class="sel"><select id="ops-agent" aria-label="誰"><option value="">全部都看</option><option>Claude</option><option>Codex</option><option>Gemini</option></select></span>
      <span class="sel"><select id="ops-kind" aria-label="種類"><option value="">全部動作</option><option value="file">只看改檔案</option><option value="tool">只看指令和讀檔</option></select></span>
      <input id="ops-q" placeholder="搜尋，例如 npm、index.html" aria-label="搜尋">
    </div>
    <div class="opswrap"><table class="ops"><thead><tr><th>時間</th><th class="hide-m">棒</th><th>誰</th><th>做了什麼</th></tr></thead><tbody id="ops"></tbody></table></div>
  </section>

  <section class="panel" id="histpanel" hidden>
    <h2>這個資料夾跑過的任務</h2>
    <table class="hist"><thead><tr><th>開始時間</th><th>目標</th><th>結果</th><th class="hide-m">輪／棒</th><th class="hide-m">AI 工作時間</th></tr></thead><tbody id="hist"></tbody></table>
  </section>
</div>

${FILEMAP_HTML}

<div class="modal" id="diffbox" hidden role="dialog" aria-modal="true">
  <div class="modal-in">
    <div class="mhead"><b id="diff-title"></b><span class="msg" id="diff-stat"></span><button class="btn" id="diff-close">關閉</button></div>
    <div class="dbody" id="diff-body" translate="no"></div>
    ${ANNOTATE_HTML.diffBar}
  </div>
</div>

<div class="modal docbox" id="docbox" hidden role="dialog" aria-modal="true" aria-labelledby="dv-title">
  <div class="modal-in docview">
    <div class="mhead"><b id="dv-title">文件</b><span class="seg" role="group" aria-label="顯示方式"><button id="dv-pretty" class="on">排版</button><button id="dv-raw">原文</button></span><button class="btn" id="dv-close">關閉</button></div>
    <div class="dv-head"><div class="dv-tabs" id="dv-tabs"></div><div class="dv-bar"><span id="dv-info"></span><span class="sp"></span><button class="btn" id="dv-copy">複製原文</button></div></div>
    <div class="dv-body" id="dv-body" translate="no"></div>
  </div>
</div>

<div class="stopbar" id="dock">
  <div class="toasts" id="toasts" aria-live="polite"></div>
  <button class="pause" id="pause" title="兩位 AI 馬上放下手邊的工作休息，按繼續再接著做">🧊 冷卻</button>
  <button class="stop" id="stop">■ 緊急停止</button>
  <span class="hint">立刻關掉兩位 AI，之後可用 --resume 接著做</span>
  <span class="endnote" id="endnote">任務已結束，AI 都已關閉，不用再按停止</span>
</div>

<script>
// 這一頁剛載入時的原始內容（還沒畫上資料）：沒有伺服器時，用它在瀏覽器裡組出報告檔
const PAGE_SRC = "<!doctype html>\n" + document.documentElement.outerHTML;
/*__SNAPSHOT__*/
const ROLE = { ack: "讀規則", plan: "規劃", code: "實作", review: "審查" };
const PHASE = { ack: "讀規則中", plan: "規劃中", code: "實作中", review: "審查中" };
const STATUS = { running: "進行中", paused: "冷卻中", needs_approval: "等你批准", needs_switch: "沒額度，等你選", clarifying: "規格書：PM 在問你", milestone: "階段成果，等你結案", closed: "已結案", approved: "驗收通過", stopped: "已停止", failed: "出錯了", not_approved: "輪數用完未通過", done: "結束", unfinished: "沒做完" };
const isLive = (s) => ["running", "paused", "needs_approval", "needs_switch", "clarifying", "milestone"].includes(s.status) || Boolean(s.closing && s.closing.step !== "done");
const fmtSecs = (x) => (x >= 60 ? Math.floor(x / 60) + " 分 " + (x % 60) + " 秒" : x + " 秒");
const fmtSecsEn = (x) => (x >= 60 ? Math.floor(x / 60) + "m " + (x % 60) + "s" : x + "s");
const ROLE_EN = { ack: "read rules", plan: "plan", code: "build", review: "review" };
// 程式組出來的句子：中文直接寫，英文另外附上（切換語言時用 data-en，不靠逐字翻）
const both = (zh, en) => ({ zh, en });
// 自訂 AI（不是三位內建的）都用綠色小機器人
const BUILTIN = ["Claude", "Codex", "Gemini"];
const isBot = (ai) => !!ai && !BUILTIN.includes(ai);
const aiCls = (ai) => (isBot(ai) ? "bot" : String(ai || "").toLowerCase());
// 插話「只給誰」：有自訂 AI 時把它們也加進選單
function syncNoteTargets(s) {
  const sel = $("note-to");
  if (!sel || !s || !Array.isArray(s.custom)) return;
  for (const name of s.custom) {
    if ([...sel.options].some((o) => o.value === name)) continue;
    const o = document.createElement("option");
    o.value = name; o.textContent = "只給 " + name; o.setAttribute("data-en", "Only " + name);
    sel.appendChild(o);
  }
}
const enAttr = (en) => ' data-en="' + esc(en) + '"';
const token = new URLSearchParams(location.search).get("t") || "";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const openState = new Set();
// 每一棒顯示原文還是排版；排版結果先存著，畫面更新時不用重算
const rawState = new Set();
const mdCache = new Map();
let lastRaw = "";
let lastState = null;
// 模式：live（接著正在跑的程式）、snapshot（存下來的報告）、replay（把報告當動畫重播）
const SNAP = window.__SNAPSHOT__ || null;
let mode = SNAP ? "snapshot" : "live";

// ─────────── 動態效果的開關 ───────────
// 系統設定「減少動態效果」時預設關掉；使用者按過按鈕就照使用者的選擇
const motionPref = (() => { try { return localStorage.getItem("collab-motion"); } catch { return null; } })();
const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
let motionOn = motionPref ? motionPref === "on" : !reduced;
function applyMotion() {
  document.body.classList.toggle("still", !motionOn);
  $("motion").classList.toggle("on", motionOn);
  $("motion").textContent = motionOn ? "✨ 動態：開" : "✨ 動態：關";
}
$("motion").addEventListener("click", () => {
  motionOn = !motionOn;
  try { localStorage.setItem("collab-motion", motionOn ? "on" : "off"); } catch {}
  applyMotion();
});
const restart = (el, cls) => { if (!el || !motionOn) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

// ─────────── 小提示（出現在底部停止列的上面一行，不會壓到畫面內容） ───────────
(function dockSize() {
  const dock = $("dock");
  const set = () => document.documentElement.style.setProperty("--dock-h", Math.ceil(dock.getBoundingClientRect().height) + "px");
  set();
  if (window.ResizeObserver) new ResizeObserver(set).observe(dock); else addEventListener("resize", set);
})();
function toast(text, kind) {
  const box = $("toasts");
  const t = document.createElement("div");
  t.className = "toast " + (kind || "");
  if (text && typeof text === "object") { t.textContent = text.zh; t.setAttribute("data-en", text.en); }
  else t.textContent = text;
  box.appendChild(t);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), motionOn ? 320 : 0); }, 3800);
}

// ─────────── 撒彩帶（驗收通過時） ───────────
function confetti() {
  if (!motionOn) return;
  const box = document.createElement("div");
  box.className = "confetti";
  const colors = ["var(--claude)", "var(--info)", "var(--success)", "var(--accent)", "var(--warning)", "var(--codex)"];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement("i");
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = colors[i % colors.length];
    p.style.setProperty("--x", (Math.random() * 160 - 80) + "px");
    p.style.setProperty("--r", (Math.random() * 900 - 450) + "deg");
    p.style.setProperty("--d", (1.6 + Math.random() * 1.6) + "s");
    p.style.animationDelay = Math.random() * 0.4 + "s";
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3800);
}

// ─────────── 按鈕按下去的水波紋 ───────────
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest && e.target.closest(".btn, .stop, .pause, .tbtn, .pbtn");
  if (!b || b.disabled || !motionOn) return;
  const r = b.getBoundingClientRect();
  const size = Math.max(r.width, r.height);
  const w = document.createElement("span");
  w.className = "ripple";
  w.style.width = w.style.height = size + "px";
  w.style.left = e.clientX - r.left - size / 2 + "px";
  w.style.top = e.clientY - r.top - size / 2 + "px";
  b.appendChild(w);
  setTimeout(() => w.remove(), 650);
});

// ─────────── 桌面通知（等你批准、任務結束時） ───────────
let notifyOn = (() => { try { return localStorage.getItem("collab-notify") === "on"; } catch { return false; } })();
function applyNotify() {
  const b = $("notify");
  const can = "Notification" in window;
  b.hidden = mode !== "live" || !can;
  const on = notifyOn && can && Notification.permission === "granted";
  b.classList.toggle("on", on);
  b.textContent = on ? "🔔 通知：開" : "🔕 通知：關";
}
$("notify").addEventListener("click", async () => {
  if (!("Notification" in window)) return;
  if (!notifyOn && Notification.permission !== "granted") {
    const p = await Notification.requestPermission();
    if (p !== "granted") { toast("瀏覽器沒有允許通知，可以在網址列左邊的設定打開", "warn"); notifyOn = false; applyNotify(); return; }
  }
  notifyOn = !notifyOn;
  try { localStorage.setItem("collab-notify", notifyOn ? "on" : "off"); } catch {}
  applyNotify();
  if (notifyOn) toast("開好了：等你批准或任務結束時，就算切到別的視窗也會通知你", "ok");
});
let titleBlink = null;
function alertUser(text) {
  if (mode !== "live") return;
  if (document.hidden) {
    if (notifyOn && "Notification" in window && Notification.permission === "granted") {
      try { new Notification("SoCollab", { body: text }); } catch {}
    }
    clearInterval(titleBlink);
    let on = false;
    const base = document.title;
    titleBlink = setInterval(() => { on = !on; document.title = on ? "● " + text : base; }, 900);
  }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) { clearInterval(titleBlink); titleBlink = null; if (lastState) document.title = (STATUS[lastState.status] || "") + " · SoCollab"; } });

// ─────────── 檔名、差異視窗、工單視窗 ───────────
function chip(cls, sign, f, n, stats) {
  const st = stats && stats[f];
  const num = st && !st.note ? ' <small><span class="pa">+' + st.add + '</span> <span class="pd">−' + st.del + "</span></small>" : "";
  if (n == null || !stats) return '<span class="f ' + cls + '">' + sign + " " + esc(f) + "</span>";
  return '<button type="button" class="f ' + cls + '" data-n="' + esc(n) + '" data-f="' + esc(f) + '" title="點一下看逐行差異">' + sign + " " + esc(f) + num + "</button>";
}
// 分工表：這一棒分成幾份、每份誰在做、做什麼、標籤（模組、角色、案號、第幾批）、動哪些檔案、做到哪
const WT_FROM = { plan: "規劃拆的", tasks: "照任務清單", helper: "幫手工作", main: "主要實作" };
const WT_ST = { running: "⏳ 做中", ok: "✓ 完成", stopped: "■ 停止", failed: "✖ 失敗", waiting: "⏸ 等待中", skipped: "↷ 跳過" };
// 每份等了多久、為什麼等（等前面某幾份、等整批、同一個 AI 的空位）
function waitNote(w) {
  const why = w.waitWhy || {};
  const secs = w.waitMs != null ? Math.round(w.waitMs / 100) / 10 : null;
  const deps = (why.deps || []).map((d) => "#" + d).join(" ");
  const tag = (zh, en) => '<small class="wt-wait" data-en="' + esc(en) + '">' + esc(zh) + "</small>";
  if (w.status === "waiting") {
    if (why.cap) return tag("排隊：同一個 AI 同時最多 " + why.cap + " 份", "Queued: one AI runs at most " + why.cap + " parts at once");
    if (deps) return why.wave ? tag("等 " + deps + "（整批做完）", "Waiting for " + deps + " (the whole wave)") : tag("等 " + deps, "Waiting for " + deps);
    return "";
  }
  if (secs == null || secs < 1) return "";
  const r = why.cap ? ["排隊等空位", "queued for a free slot"] : why.wave ? ["等第 " + (why.wave - 1) + " 批全部做完", "waiting for all of wave " + (why.wave - 1)] : deps ? ["等 " + deps, "waiting for " + deps] : ["準備資料夾", "preparing its folder"];
  return tag("等了 " + secs + " 秒（" + r[0] + "）", "Waited " + secs + "s (" + r[1] + ")");
}
function workTable(t, s) {
  const ws = t.workers || [];
  if (!ws.length) return "";
  const busy = (w) => w.status === "running" || w.status === "waiting";
  const done = ws.filter((w) => !busy(w)).length;
  const okN = ws.filter((w) => w.status === "ok").length;
  const main = ws.find((w) => w.main);
  const rows = ws.map((w) => {
    const st = WT_ST[w.status] || w.status;
    const files = (!busy(w) && w.put ? w.put : w.files) || [];
    const fileHtml = files.length ? files.map((f) => '<code translate="no">' + esc(f) + "</code>").join(" ") : '<span class="wt-none">' + (!busy(w) && w.put ? "沒改檔案" : "看情況") + "</span>";
    return '<div class="wt-row st-' + esc(w.status) + (lbMatch({ getAttribute: (k) => (k === "data-mod" ? w.mod || "" : w.role || "") }) ? "" : " lb-off") + '" data-ai="' + esc(w.agent || t.agent) + '" data-mod="' + esc(w.mod || "") + '" data-role="' + esc(w.role || "") + '">' +
      '<span class="wt-i">' + w.i + "</span>" +
      '<span class="wt-who"><b>' + esc(w.agent || t.agent) + "</b>" + (w.main ? '<span class="wt-tag main">本人</span>' : '<span class="wt-tag">分身</span>') + (w.model ? '<small translate="no">' + esc(w.model) + "</small>" : "") + "</span>" +
      '<span class="wt-what"><span translate="no" title="' + esc(w.detail || w.title) + '">' + esc(w.title) + "</span>" + workerChips(s, w) + (w.from && WT_FROM[w.from] ? '<small class="wt-from">' + WT_FROM[w.from] + "</small>" : "") + "</span>" +
      '<span class="wt-files">' + fileHtml + "</span>" +
      '<span class="wt-st"><b>' + st + "</b>" + (w.secs != null && !busy(w) && w.status !== "skipped" ? '<small class="wt-num">' + w.secs + " 秒</small>" : "") + waitNote(w) + (w.status === "skipped" && w.why ? '<small>等的 ' + w.why.map((d) => "#" + d).join(" ") + " 沒做成</small>" : "") + (!busy(w) && w.lost && w.lost.length ? '<small class="wt-lost">' + w.lost.length + " 個檔案沒放回</small>" : "") + swarmChips(w) + "</span>" +
      (w.status === "running" && w.last ? '<span class="wt-last" translate="no">' + esc(w.last) + "</span>" : "") +
      "</div>";
  }).join("");
  const waves = Math.max(1, ...ws.map((w) => w.wave || 1));
  const head = '<div class="wt-head"><span>' + (t.workersMode === "swarm" ? swarmHead(t, ws.length) : '🧬 這一棒分成 <b class="wt-num">' + ws.length + "</b> 份" + (t.workersMode === "pipeline" ? (waves > 1 ? '<span data-en=" (pipeline: a part with a dependency starts when the parts it waits for are done)">（流水線：有依賴的，等的那份做完就開工）</span>' : '<span data-en=" (pipeline, all at once)">（流水線，同時做）</span>') : waves > 1 ? "（有依賴的排第 " + waves + " 批）" : "同時做")) + (main ? ' <small class="wt-self">（' + esc(main.agent || t.agent) + " 本人也做一份）</small>" : "") + "</span>" +
    '<span class="wt-prog"><span class="wt-bar"><i style="width:' + Math.round((done / ws.length) * 100) + '%"></i></span><span class="wt-num">' + done + " / " + ws.length + "</span></span></div>";
  const wm = t.workersMerged;
  const merged = wm ? '<div class="wt-merge">' + (waves > 1 ? "照順序分批合併：放回 " : "合併回正本：放回 ") + "<b class=\"wt-num\">" + wm.applied + "</b> 個檔案" + (wm.conflicts && wm.conflicts.filter((c) => c.why !== "module").length ? "，<b>" + wm.conflicts.filter((c) => c.why !== "module").length + "</b> 個衝突（留負責那個檔案的那份）" : "，沒有衝突") + (wm.conflicts && wm.conflicts.some((c) => c.why === "module") ? "，<b>" + wm.conflicts.filter((c) => c.why === "module").length + "</b> 個改到別的模組沒放回" : "") + (wm.outside && wm.outside.length ? "，<b>" + wm.outside.length + "</b> 個檔案超出負責範圍" : "") + (okN < ws.length ? "（" + (ws.length - okN) + " 份沒做完）" : "") + "</div>" : "";
  const th = '<div class="wt-row wt-th"><span>#</span><span>誰</span><span>負責</span><span>檔案</span><span>狀態</span></div>';
  const ss = t.workersStats;
  const statZh = ss ? "⏱ 這一棒實際花 " + ss.wall + " 秒，" + ws.length + " 份加起來做了 " + ss.work + " 秒（同時做 " + ss.parallel + " 倍），等待佔 " + ss.waitPct + "%" + (ss.mode === "pipeline" ? "（流水線）" : ss.waitPct >= 25 ? "。等很多？啟動頁「子代理排程」選流水線，或加 --pipeline" : "") : "";
  const statEn = ss ? "⏱ This turn took " + ss.wall + "s; the " + ws.length + " parts worked " + ss.work + "s in total (" + ss.parallel + "× at once); waiting was " + ss.waitPct + "%" + (ss.mode === "pipeline" ? " (pipeline)" : ss.waitPct >= 25 ? ". Lots of waiting? Pick the pipeline under \"Sub-agent scheduling\" on the launcher, or add --pipeline" : "") : "";
  const stat = ss ? '<div class="wt-merge wt-stat" data-en="' + esc(statEn) + '">' + esc(statZh) + "</div>" : "";
  return '<div class="wtab">' + head + lbBar(s, ws) + '<div class="wt-rows">' + th + rows + "</div>" + merged + stat + "</div>";
}
function fileChips(ch, n, stats) {
  if (!ch) return "";
  const a = (ch.added || []).map((f) => chip("f-add", "+", f, n, stats));
  const m = (ch.modified || []).map((f) => chip("f-mod", "~", f, n, stats));
  const d = (ch.deleted || []).map((f) => chip("f-del", "−", f, n, stats));
  const all = a.concat(m, d);
  return all.length ? '<div class="files">' + all.join("") + "</div>" : "";
}
function openModal(title, stat, html) {
  $("diff-title").textContent = title;
  $("diff-stat").textContent = stat || "";
  $("diff-body").innerHTML = html;
  $("diffbox").hidden = false;
  $("diff-close").focus();
}
function showDiff(d, title, ctx) {
  const ST = { added: "新增", modified: "修改", deleted: "刪除" };
  let html = "";
  if (d.error || d.note) html = '<div class="note">' + esc(d.error || d.note) + "</div>";
  else if (!d.hunks || !d.hunks.length) html = '<div class="note">內容沒有差異（可能只改了換行格式）</div>';
  else {
    let k = 0;
    for (const h of d.hunks) {
      html += '<div class="hunk">@@ 原本第 ' + h.oldStart + " 行 → 現在第 " + h.newStart + " 行 @@</div>";
      let o = h.oldStart, nn = h.newStart;
      for (const [t, line] of h.lines) {
        const cls = t === "+" ? " add" : t === "-" ? " del" : "";
        const lo = t === "+" ? "" : o++, ln = t === "-" ? "" : nn++;
        html += '<div class="dl' + cls + (k < 60 && t !== " " ? " enter" : "") + '" data-o="' + lo + '" data-l="' + ln + '" style="--i:' + Math.min(k++, 40) + '"><span class="ln">' + lo + '</span><span class="ln">' + ln + '</span><span class="sg">' + (t === " " ? "" : t === "-" ? "−" : "+") + "</span><span>" + esc(line) + "</span></div>";
      }
    }
    if (d.truncated) html += '<div class="note">差異太長，後面省略了。完整內容請直接打開檔案看。</div>';
  }
  openModal(title, (ST[d.status] || "") + (d.add != null ? "　+" + d.add + " −" + d.del + " 行" : ""), html);
  onDiffShown(d.hunks && d.hunks.length ? ctx : null);
}
async function openDiff(n, f) {
  const title = (n === "summary" ? "整個任務" : "第 " + n + " 棒") + "：" + f;
  if (SNAP) {
    const d = (SNAP.diffs || {})[n + "|" + f];
    return showDiff(d || { note: "這份報告沒有附這個檔案的差異。" }, title, { n, f });
  }
  showDiff({ note: "讀取中…" }, title);
  try {
    const r = await fetch("/api/diff?t=" + encodeURIComponent(token) + "&n=" + encodeURIComponent(n) + "&f=" + encodeURIComponent(f), { cache: "no-store" });
    const d = await r.json();
    if (d && d.ok) seenDiffs[n + "|" + f] = d;
    showDiff(d, title, { n, f });
  } catch { showDiff({ error: "和程式的連線中斷了" }, title); }
}
// 工單：這一棒實際交給 AI 的完整內容（像 Union MCP 的「每一筆請求」）
async function openPrompt(n) {
  const t = (lastState && lastState.turns.find((x) => String(x.n) === String(n))) || {};
  const title = "第 " + n + " 棒的工單：" + (t.agent || "") + "（" + (ROLE[t.role] || "") + "）";
  const show = (d) => openModal(title, d.text ? d.text.length + " 字" : "", d.text ? '<pre class="prompt">' + esc(d.text) + "</pre>" : '<div class="note">' + esc(d.error || "沒有工單") + "</div>");
  if (SNAP) return show((SNAP.prompts || {})[n] ? { text: SNAP.prompts[n] } : { error: "這份報告沒有附這一棒的工單。" });
  show({ error: "讀取中…" });
  try {
    const r = await fetch("/api/prompt?t=" + encodeURIComponent(token) + "&n=" + encodeURIComponent(n), { cache: "no-store" });
    const d = await r.json();
    if (d && d.ok && d.text) seenPrompts[n] = d.text;
    show(d);
  } catch { show({ error: "和程式的連線中斷了" }); }
}
// 網站檢查：截圖和錯誤
function openSite(n) {
  const t = (lastState && lastState.turns.find((x) => String(x.n) === String(n))) || {};
  const r = t.site;
  if (!r) return;
  const list = (title, arr) => arr && arr.length ? "<h3>" + esc(title) + "（" + arr.length + "）</h3><ul class=\"sitelist\">" + arr.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "";
  const src = r.shot ? (SNAP ? (SNAP.shots || {})[r.shot] : "/api/shot?t=" + encodeURIComponent(token) + "&name=" + encodeURIComponent(r.shot)) : "";
  const html = '<div class="sitehead">' + esc(r.url || r.target || "") + "　" + esc(r.browser || "") + (r.status != null ? "　HTTP " + r.status : "") + (r.loadMs != null ? "　" + r.loadMs + " ms" : "") + (r.title ? "<br>標題：" + esc(r.title) : "") + "</div>" +
    (r.error ? '<div class="note">' + esc(r.error) + "</div>" : "") +
    (src ? '<img class="siteshot" alt="網頁截圖" src="' + esc(src) + '">' : '<div class="note">這份報告沒有附截圖。</div>') +
    list("JavaScript 錯誤", r.pageErrors) + list("主控台錯誤", r.consoleErrors) + list("載入失敗的資源", r.badRequests) +
    (r.ok ? '<div class="note">沒有發現錯誤。</div>' : "") +
    '<div class="note">只看不動：打開頁面、等它載入、截圖，不點按鈕、不填表單、不登入。</div>';
  openModal("第 " + n + " 棒之後的瀏覽器檢查", r.ok ? "✓ 正常" : "⚠ 有問題", html);
}
document.addEventListener("click", (e) => {
  const sb = e.target.closest && e.target.closest("button.sbtn[data-site]");
  if (sb) { e.preventDefault(); e.stopPropagation(); openSite(sb.dataset.site); return; }
  const b = e.target.closest && e.target.closest("button.f[data-f]");
  if (b) { e.preventDefault(); openDiff(b.dataset.n, b.dataset.f); return; }
  const rb = e.target.closest && e.target.closest("button.rawbtn[data-raw]");
  if (rb) {
    e.preventDefault(); e.stopPropagation();
    const n = Number(rb.dataset.raw), card = rb.closest(".turn");
    if (rawState.has(n)) rawState.delete(n); else rawState.add(n);
    const raw = rawState.has(n);
    card.classList.toggle("raw", raw);
    rb.textContent = raw ? "排版" : "原文";
    turnHtml.delete(n);
    return;
  }
  const p = e.target.closest && e.target.closest("button.pbtn[data-prompt]");
  if (p) { e.preventDefault(); e.stopPropagation(); openPrompt(p.dataset.prompt); }
});
$("diff-close").addEventListener("click", () => { $("diffbox").hidden = true; });
$("diffbox").addEventListener("click", (e) => { if (e.target.id === "diffbox") $("diffbox").hidden = true; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("diffbox").hidden = true; });

// ─────────── 操作紀錄 ───────────
let seenOps = -1;
function renderOps(s, fromData) {
  const all = s.ops || [];
  $("opspanel").hidden = !all.length;
  if (!all.length) { seenOps = 0; return; }
  const who = $("ops-agent").value, kind = $("ops-kind").value, q = $("ops-q").value.trim().toLowerCase();
  const fresh = fromData && seenOps >= 0 ? Math.max(0, all.length - seenOps) : 0;
  const isNew = new Set(all.slice(all.length - fresh));
  if (fromData) seenOps = all.length;
  const list = all.filter((o) => (!who || o.agent === who) && (!kind || o.kind === kind) && (!q || o.text.toLowerCase().includes(q)));
  $("ops-count").textContent = "共 " + all.length + " 筆" + (list.length !== all.length ? "，符合 " + list.length + " 筆" : "");
  $("ops").innerHTML = list.slice(-300).reverse().map((o) => {
    const d = new Date(o.at);
    const tm = isNaN(d) ? "" : String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
    return '<tr class="' + (isNew.has(o) ? "flash" : "") + '"><td>' + tm + '</td><td class="hide-m">' + o.n + '</td><td class="who-' + esc(o.agent) + '">' + esc(o.agent) + '</td><td class="t" translate="no">' + esc(o.text) + "</td></tr>";
  }).join("") || '<tr><td colspan="4" class="msg">沒有符合的紀錄</td></tr>';
}
for (const id of ["ops-agent", "ops-kind", "ops-q"]) $(id).addEventListener("input", () => lastState && renderOps(lastState, false));

// ─────────── 等你批准 ───────────
function renderApproval(s) {
  const p = $("approvalpanel");
  const a = s.approval;
  if (!a || s.status !== "needs_approval") { p.hidden = true; p.innerHTML = ""; p.dataset.key = ""; return; }
  const key = a.n + "|" + a.at;
  p.hidden = false;
  if (p.dataset.key === key) return; // 不要每秒重畫，免得按鈕閃
  p.dataset.key = key;
  const SG = { added: "+", modified: "~", deleted: "−" };
  p.innerHTML = "<h2>⚠ 第 " + a.n + " 棒 " + esc(a.agent) + " 動到了受保護的檔案，等你決定</h2>" +
    '<ul class="appr-files">' + a.files.map((h) => "<li>" + chip(h.status === "added" ? "f-add" : h.status === "deleted" ? "f-del" : "f-mod", SG[h.status] || "~", h.path, a.n, {}) + " " + esc(h.why) + "</li>").join("") + "</ul>" +
    '<div class="msg">點檔名可以先看改了什麼。還原：改過的放回原本的內容，新加的刪掉，刪掉的放回來。</div>' +
    '<div class="appr-btns"><button class="btn ok" id="appr-ok">✔ 沒問題，繼續</button><button class="btn warn" id="appr-revert">↩ 還原這些檔案再繼續</button><button class="btn danger" id="appr-stop">■ 緊急停止</button></div>' +
    '<div class="msg" id="appr-msg"></div>';
  restart(p, "attn");
  const decide = async (decision) => {
    if (mode !== "live") return;
    p.querySelectorAll("button.btn").forEach((b) => (b.disabled = true));
    try {
      const r = await post("/api/approval", { decision });
      $("appr-msg").textContent = r.ok ? "收到，處理中…" : "沒成功：" + (r.error || "不明原因");
      if (!r.ok) p.querySelectorAll("button.btn").forEach((b) => (b.disabled = false));
      else toast(decision === "revert" ? "收到：還原後繼續" : "收到：繼續", "ok");
    } catch { $("appr-msg").textContent = "和程式的連線中斷了"; }
    lastRaw = "";
  };
  $("appr-ok").addEventListener("click", () => decide("continue"));
  $("appr-revert").addEventListener("click", () => decide("revert"));
  $("appr-stop").addEventListener("click", () => $("stop").click());
}

// ─────────── 沒額度：換人 ───────────
function renderSwitch(s) {
  const p = $("switchpanel");
  const q = s.quotaAsk;
  if (!q || s.status !== "needs_switch") { p.hidden = true; p.innerHTML = ""; p.dataset.key = ""; }
  else {
    const key = q.n + "|" + q.at;
    p.hidden = false;
    if (p.dataset.key !== key) {
      p.dataset.key = key;
      p.innerHTML = "<h2>⚠ " + esc(q.agent) + " 沒有額度了" + (q.reset ? "（大約 " + esc(q.reset) + " 恢復）" : "") + "</h2>" +
        '<div class="msg">第 ' + q.n + " 棒停在這裡。選一個方式繼續：換另一位 AI 接手、換同一個 AI 的其他帳號，或等額度回來再試。之後隨時可以換回來。</div>" +
        '<div class="sw-btns">' + q.options.map((o, i) => '<button class="btn' + (i === 0 ? " ok" : "") + '" data-sw="' + esc(o.id) + '">' + esc(o.label) + "</button>").join("") +
        '<button class="btn danger" id="sw-stop">■ 緊急停止</button></div><div class="msg" id="sw-msg"></div>';
      restart(p, "attn");
      p.querySelectorAll("button[data-sw]").forEach((b) => b.addEventListener("click", async () => {
        if (mode !== "live") return;
        p.querySelectorAll("button.btn").forEach((x) => (x.disabled = true));
        try {
          const r = await post("/api/switch", { decision: b.dataset.sw });
          $("sw-msg").textContent = r.ok ? "收到，換好就繼續…" : "沒成功：" + (r.error || "不明原因");
          if (!r.ok) p.querySelectorAll("button.btn").forEach((x) => (x.disabled = false));
          else toast("收到：" + b.textContent, "ok");
        } catch { $("sw-msg").textContent = "和程式的連線中斷了"; }
        lastRaw = "";
      }));
      $("sw-stop").addEventListener("click", () => $("stop").click());
    }
  }
  const bp = $("benchpanel");
  const names = Object.keys(s.benched || {});
  if (!names.length) { bp.hidden = true; bp.innerHTML = ""; bp.dataset.key = ""; return; }
  const bkey = names.join(",") + "|" + s.lead + "|" + s.coder + "|" + s.status;
  bp.hidden = false;
  if (bp.dataset.key === bkey) return;
  bp.dataset.key = bkey;
  bp.innerHTML = names.map((n) => {
    const b = s.benched[n];
    return '<span class="bmsg">💤 ' + esc(n) + " 沒額度，先休息" + (b.reset ? "（大約 " + esc(b.reset) + " 恢復）" : "") + "。現在：規劃/審查 " + esc(s.lead) + "、實作 " + esc(s.coder) + "</span>" +
      (isLive(s) && mode === "live" ? '<button class="btn" data-back="' + esc(n) + '">↩ 換回 ' + esc(n) + "</button>" : "");
  }).join("");
  bp.querySelectorAll("button[data-back]").forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    try {
      const r = await post("/api/switchback", { agent: b.dataset.back });
      toast(r.ok ? "下一棒開始前換回 " + b.dataset.back : "沒成功：" + (r.error || ""), r.ok ? "ok" : "bad");
      if (!r.ok) b.disabled = false;
    } catch { b.disabled = false; }
  }));
}

${MD_JS}
${LABELS_JS}
${VERSIONS_JS}
${GIT_JS}
${SKILLS_JS}
${GUARD_JS}
${SWARM_JS}
${PM_JS}
// ─────────── 文件：PRD、規格書…用 Markdown 排好版看，或切換看原文 ───────────
const docUi = { key: "", view: "pretty", text: "", mtime: 0, list: [] };
function renderDocs(s) {
  const list = s.docs || [];
  docUi.list = list;
  $("docs-open").hidden = !list.length;
  $("docs-open").textContent = "📄 文件" + (list.length ? "（" + list.length + "）" : "");
  if ($("docbox").hidden) return;
  drawDocTabs();
  const cur = list.find((d) => d.key === docUi.key);
  if (cur && !SNAP && cur.mtime !== docUi.mtime) loadDoc(cur.key, true);
}
function drawDocTabs() {
  $("dv-tabs").innerHTML = docUi.list.map((d) => '<button data-doc="' + esc(d.key) + '"' + (d.key === docUi.key ? ' class="on"' : "") + ">" + esc(d.name) + "</button>").join("");
}
function drawDoc() {
  const body = $("dv-body");
  const d = docUi.list.find((x) => x.key === docUi.key);
  $("dv-title").textContent = d ? d.name : "文件";
  $("dv-info").textContent = d ? (d.size > 1024 ? Math.round(d.size / 1024) + " KB" : d.size + " 字元組") + (d.mtime ? "　·　更新於 " + new Date(d.mtime).toLocaleString("zh-TW", { hour12: false }) : "") : "";
  $("dv-pretty").className = docUi.view === "pretty" ? "on" : "";
  $("dv-raw").className = docUi.view === "raw" ? "on" : "";
  if (docUi.view === "raw") body.innerHTML = '<pre class="dv-raw"></pre>', body.firstChild.textContent = docUi.text;
  else body.innerHTML = '<div class="md-doc">' + renderMarkdown(docUi.text) + "</div>";
}
async function loadDoc(key, keepScroll) {
  const d = docUi.list.find((x) => x.key === key);
  if (!d) return;
  const body = $("dv-body");
  const top = keepScroll ? body.scrollTop : 0;
  docUi.key = key;
  docUi.mtime = d.mtime;
  if (SNAP) docUi.text = (SNAP.docText || {})[key] || "（報告裡沒有存這份文件）";
  else {
    try {
      const r = await fetch("/api/doc?t=" + encodeURIComponent(token) + "&key=" + encodeURIComponent(key), { cache: "no-store" });
      const j = await r.json();
      docUi.text = j.ok ? j.text : "（" + (j.error || "讀不到") + "）";
    } catch { docUi.text = "（讀不到，伺服器可能已經關了）"; }
  }
  drawDocTabs();
  drawDoc();
  body.scrollTop = top;
}
function openDocs(key) {
  if (!docUi.list.length) return;
  $("docbox").hidden = false;
  const want = key && docUi.list.find((d) => d.key === key) ? key : (docUi.list.find((d) => d.key === docUi.key) ? docUi.key : docUi.list[0].key);
  drawDocTabs();
  loadDoc(want);
  $("dv-close").focus();
}
$("docs-open").addEventListener("click", () => openDocs());
$("dv-close").addEventListener("click", () => { $("docbox").hidden = true; });
$("dv-tabs").addEventListener("click", (e) => { const b = e.target.closest("button[data-doc]"); if (b) loadDoc(b.dataset.doc); });
$("dv-pretty").addEventListener("click", () => { docUi.view = "pretty"; drawDoc(); });
$("dv-raw").addEventListener("click", () => { docUi.view = "raw"; drawDoc(); });
$("dv-copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(docUi.text); toast("原文複製好了", ""); } catch { toast("沒辦法自動複製，請切到「原文」自己選取", ""); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("docbox").hidden = true; });
// ─────────── 畫面 ───────────
// 記住上一次畫了什麼，只有「新出現」的東西才播進場動畫
let sfxPrev = null;
const seen = { first: true, turns: new Set(), chips: new Set(), lines: new Map(), scroll: new Map(), follow: new Map(), unread: new Set(), cur: null, round: null, status: null, summary: false, lastLineAt: 0 };
function resetSeen() {
  seen.first = true; seen.turns.clear(); seen.chips.clear(); seen.lines.clear(); seen.scroll.clear(); seen.follow.clear(); seen.unread.clear();
  seen.cur = null; seen.round = null; seen.status = null; seen.summary = false; seenOps = -1; sfxPrev = null;
}
let curTurn = null;

// ─────────── 兩個位置：左邊規劃・審查、右邊實作；角色長相跟著那個位置用的 AI ───────────
const SLOTS = ["lead", "coder"];
function slotOf(t, s) {
  if (!t) return null;
  if (t.role === "code") return "coder";
  if (t.role === "plan" || t.role === "review") return "lead";
  return t.agent === (s && s.lead) ? "lead" : "coder";
}
const slotSeen = { lead: null, coder: null };
function renderSlots(s) {
  const twin = s.lead && s.lead === s.coder;
  for (const slot of SLOTS) {
    const ai = slot === "lead" ? s.lead : s.coder;
    if (!ai) continue;
    const card = $("card-" + slot);
    const prev = slotSeen[slot];
    const swap = () => {
      card.classList.toggle("claude", ai === "Claude");
      card.classList.toggle("gemini", ai === "Gemini");
      card.classList.toggle("codex", ai === "Codex");
      card.classList.toggle("bot", isBot(ai));
      card.dataset.ai = ai;
    };
    if (prev && prev !== ai && !document.body.classList.contains("still") && !seen.first) {
      // 換人了：小章魚變成小雲朵（或反過來），轉一圈「噗」一下
      restart(card, "morph");
      setTimeout(swap, 420);
      setTimeout(() => card.classList.remove("morph"), 1000);
      toast(window.SoLang && SoLang.lang === "en" ? ai + " now handles " + (slot === "lead" ? "planning and review" : "building") : (slot === "lead" ? "規劃・審查" : "實作") + "改由 " + ai + " 接手", aiCls(ai));
    } else swap();
    slotSeen[slot] = ai;
    card.classList.toggle("twin", !!twin);
    card.querySelector(".twin-no").textContent = twin ? (slot === "lead" ? "1" : "2") : "";
    $("name-" + slot).textContent = ai + (twin ? (slot === "lead" ? " 1號" : " 2號") : "");
    $("hat-" + slot).textContent = slot === "lead" ? "🗺 規劃・審查" : "🔧 實作";
    card.title = twin ? "兩個位置都用 " + ai + "：左邊負責規劃和審查，右邊負責實作，各開各的對話" : "";
  }
}

// ─────────── 子代理分身 ───────────
const MINIS = { Claude: ${JSON.stringify(MINI_CLAUDE)}, Codex: ${JSON.stringify(MINI_CODEX)}, Gemini: ${JSON.stringify(MINI_GEMINI)}, bot: ${JSON.stringify(MINI_BOT)} };
const broodState = { lead: null, coder: null };
// 子代理跟著自己的 AI：Claude 的分身從小章魚身上冒出來，Codex 的從小雲朵身上冒出來
function broodHome(w, t, s) {
  const a = w.agent || t.agent;
  return s.lead !== s.coder && a === s.lead ? "lead" : "coder";
}
function renderBrood(s) {
  const wt = [...s.turns].reverse().find((x) => x.workers && x.workers.length);
  for (const name of SLOTS) {
    const box = $("brood-" + name);
    const mine = wt ? wt.workers.filter((w) => !w.main && broodHome(w, wt, s) === name) : [];
    const selfPart = wt ? wt.workers.find((w) => w.main && broodHome(w, wt, s) === name) : null;
    const t = mine.length ? wt : null;
    const live = t && t.status === "running";
    const st = broodState[name];
    if (live) {
      const card = $("card-" + name);
      const emb = card.querySelector(".emb-wrap");
      const fresh = !st || st.n !== t.n;
      box.classList.remove("absorb");
      box.hidden = false;
      const ai = mine[0].agent || t.agent;
      const doneN = mine.filter((w) => w.status !== "running").length;
      const html = '<div class="bhead">🧬 ' + esc(ai) + " 分出 " + mine.length + " 個子代理" + (mine[0].model ? "（" + esc(mine[0].model) + "）" : "") + (selfPart ? '<span class="bmore">本人負責 #' + selfPart.i + "</span>" : "") + '<span class="bmore">✓ ' + doneN + " / " + mine.length + "</span></div>" +
        mine.map((w, k) => {
          const icon = w.status === "running" ? "⏳" : w.status === "ok" ? "✓" : w.status === "stopped" ? "■" : "✖";
          return '<div class="kid ' + esc(w.status) + '" data-ai="' + esc(w.agent || t.agent) + '" style="--k:' + (fresh ? k : 0) + '">' + (MINIS[w.agent || t.agent] || (isBot(w.agent || t.agent) ? MINIS.bot : MINIS.Codex)) +
            '<span><span class="kt"><span translate="no" title="' + esc(w.title + (w.last ? "\n" + w.last : "")) + '">' + w.i + ". " + esc(w.title) + '</span> <span class="ks">' + icon + '</span></span><span class="kl"' + (w.last ? ' translate="no"' : "") + ">" + esc(w.last || "開工中…") + "</span></span></div>";
        }).join("");
      if (fresh || !st || st.html !== html) {
        const wasH = box.hidden || !st || !st.live ? 0 : box.offsetHeight;
        box.innerHTML = html;
        if (!fresh) box.querySelectorAll(".kid").forEach((el) => { el.style.animation = "none"; });
        else if (emb && motionOn) splitOut(card, emb, box, wasH);
      }
      broodState[name] = { n: t.n, html, live: true };
    } else if (st && st.live) {
      // 這棒做完了：分身飛回身體裡
      broodState[name] = { n: st.n, html: st.html, live: false };
      const card = $("card-" + name);
      if (!motionOn) { box.hidden = true; box.innerHTML = ""; continue; }
      absorbIn(card, card.querySelector(".emb-wrap"), box, () => !(broodState[name] && broodState[name].live));
    } else if (!st) box.hidden = true;
  }
}

// ─────────── 分裂動畫：主角色「啵」地分出縮小版的自己，飛到自己的位置；版面跟著快速讓位 ───────────
// 版面變高變矮都用動畫滑過去，同時把你正在看的那一塊釘在原位（畫面不會被推走）
// 開發用：網址加 ?slowfx=8 會把這些動畫放慢 8 倍，方便截圖看每一格（平常是 1）
const FXSLOW = Math.max(1, Math.min(20, Number((/[?&]slowfx=(\d+)/.exec(location.search) || [])[1]) || 1));
if (FXSLOW > 1) setInterval(() => { try { document.getAnimations().forEach((a) => { if (a.playbackRate !== 1 / FXSLOW) a.playbackRate = 1 / FXSLOW; }); } catch {} }, 16);
const later = (fn, ms) => setTimeout(fn, ms * FXSLOW);
let holdJob = 0, holdUntil = 0, holdA = null;
function holdView(ms) {
  const a = pageAnchor();
  if (!a) return;
  holdA = a; holdUntil = performance.now() + ms;
  if (holdJob) return;
  const tick = () => {
    try { keepAnchor(holdA); } catch {}
    if (performance.now() < holdUntil) holdJob = requestAnimationFrame(tick); else { holdJob = 0; holdA = null; }
  };
  holdJob = requestAnimationFrame(tick);
}
// 你自己捲動時就放手，不跟你搶
["wheel", "touchmove", "keydown", "pointerdown"].forEach((ev) => window.addEventListener(ev, () => { holdUntil = 0; }, { passive: true, capture: true }));
// 很舊的瀏覽器（或測試環境）沒有 Web Animations：動畫略過，結果照常
const canAnim = typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
function slideHeight(el, from, to, dur) {
  if (!canAnim || Math.abs(from - to) < 1) return null;
  holdView(dur * FXSLOW + 40);
  el.style.overflow = "hidden";
  const an = el.animate([{ height: from + "px" }, { height: to + "px" }], { duration: dur, easing: to > from ? "cubic-bezier(.2,1.3,.35,1)" : "cubic-bezier(.5,0,.75,0)" });
  an.onfinish = an.oncancel = () => { el.style.overflow = ""; };
  return an;
}
// 一隻小分身從 a 點沿著弧線飛到 b 點（固定在畫面上，不佔版面）
function flyClone(svg, a, b, opts) {
  if (!canAnim) { if (opts.done) setTimeout(opts.done, 0); return; }
  const g = document.createElement("div");
  g.className = "kid-ghost";
  g.innerHTML = svg;
  g.style.color = opts.color || "";
  if (opts.size) { g.style.width = opts.size + "px"; g.style.height = opts.size + "px"; }
  document.body.appendChild(g);
  // 用整頁的座標：版面讓位時頁面若被釘住捲動，小分身還是落在對的地方
  const sx = window.scrollX || 0, sy = window.scrollY || 0;
  a = { x: a.x + sx, y: a.y + sy }; b = { x: b.x + sx, y: b.y + sy };
  const s0 = opts.s0, s1 = opts.s1, lift = opts.lift;
  const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - lift;
  const T = (x, y, sx, sy) => "translate(" + Math.round(x) + "px," + Math.round(y) + "px) translate(-50%,-50%) scale(" + sx + "," + (sy == null ? sx : sy) + ")";
  const frames = opts.back
    ? [{ transform: T(a.x, a.y, s0), opacity: 1 }, { offset: 0.2, transform: T(a.x, a.y - 6, s0 * 1.15, s0 * 0.85), opacity: 1 }, { offset: 0.6, transform: T(mx, my, (s0 + s1) / 2), opacity: 1 }, { transform: T(b.x, b.y, s1 * 0.4), opacity: 0 }]
    : [{ transform: T(a.x, a.y, s0 * 0.6), opacity: 0 }, { offset: 0.18, transform: T(a.x, a.y, s0 * 1.25, s0 * 0.75), opacity: 1 }, { offset: 0.32, transform: T(a.x + (b.x - a.x) * 0.08, a.y - 8, s0 * 0.8, s0 * 1.2), opacity: 1 }, { offset: 0.7, transform: T(mx, my, (s0 + s1) / 2), opacity: 1 }, { transform: T(b.x, b.y, s1), opacity: 1 }];
  const an = g.animate(frames, { duration: opts.dur, delay: opts.delay, easing: "cubic-bezier(.3,.7,.3,1)", fill: "both" });
  an.onfinish = an.oncancel = () => { g.remove(); if (opts.done) opts.done(); };
}
const AI_HEX = { Claude: "var(--claude)", Codex: "var(--codex)", Gemini: "var(--gemini)" };
function splitOut(card, emb, box, wasH) {
  const kids = [...box.querySelectorAll(".kid")];
  if (!kids.length) return;
  restart(card, "mitosis");
  // 版面讓位：分身區從原本的高度快速長到新的高度，下面的東西跟著滑下去
  const toH = box.offsetHeight;
  slideHeight(box, wasH, toH, 260);
  const er = emb.getBoundingClientRect();
  const from = { x: er.left + er.width / 2, y: er.top + er.height / 2 };
  const fullW = er.width;
  kids.forEach((el, k) => {
    const sv = el.querySelector("svg");
    if (!sv) return;
    el.classList.add("wait");
    el.style.setProperty("--k", k);
    const delay = 80 + k * 90;
    // 落點要等版面長完再量：先用最後的位置算（長完之後就在這裡）
    const r = sv.getBoundingClientRect();
    const to = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    flyClone(sv.outerHTML, from, to, { size: r.width, s0: Math.max(1, fullW / Math.max(1, r.width) * 0.7), s1: 1, lift: 36 + k * 6, dur: 420, delay, color: AI_HEX[el.dataset.ai] || "", done: () => {
      el.classList.remove("wait");
      // 落地：壓扁再彈回來
      try { sv.animate([{ transform: "scale(1.35,.7)" }, { transform: "scale(.88,1.15)" }, { transform: "none" }], { duration: 240, easing: "steps(4, end)" }); } catch {}
      try { fx.burst("pop", { x: to.x, y: to.y }); } catch {}
    } });
  });
}
function absorbIn(card, emb, box, stillGone) {
  const kids = [...box.querySelectorAll(".kid")];
  const er = emb ? emb.getBoundingClientRect() : null;
  const home = er ? { x: er.left + er.width / 2, y: er.top + er.height / 2 } : null;
  let last = 0;
  kids.forEach((el, k) => {
    el.style.animation = "";
    el.style.setProperty("--k", k);
    const sv = el.querySelector("svg");
    if (!sv || !home) return;
    const r = sv.getBoundingClientRect();
    const delay = k * 70;
    last = Math.max(last, delay + 380);
    later(() => { el.classList.add("wait"); }, delay);
    flyClone(sv.outerHTML, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, home, { size: r.width, back: true, s0: 1, s1: 1.6, lift: 30, dur: 380, delay, color: AI_HEX[el.dataset.ai] || "" });
  });
  box.classList.add("absorb");
  later(() => { restart(card, "gulp"); }, last);
  later(() => {
    if (!stillGone()) return;
    // 分身都回去了：分身區快速收起來，下面的東西滑回原位
    const h = box.offsetHeight;
    const an = slideHeight(box, h, 0, 200);
    const end = () => { if (!stillGone()) return; box.hidden = true; box.innerHTML = ""; box.classList.remove("absorb"); };
    if (an) an.onfinish = () => { box.style.overflow = ""; end(); }; else end();
  }, last + 120);
}

${GAUGE_JS}
// ─────────── 畫面不跳：更新前記住你正在看的那一塊，更新後把它放回原本的位置 ───────────
// 上面多了一棒、出現提示條、清單變長，都不會把你正在看的內容推走
function pageAnchor() {
  if ((window.scrollY || 0) < 4) return null;
  let hit = null, below = null;
  document.querySelectorAll(".wrap > [id], .wrap > section, .wrap > div > [id], #turns > details[id], #pmwrap [id]").forEach((el) => {
    if (!el.id || el.hidden) return;
    const r = el.getBoundingClientRect();
    if (!r.height) return;
    if (r.top <= 8 && r.bottom > 8) hit = el; // 越裡面的越準，後面的會蓋掉前面的
    else if (!below && r.top > 8) below = el;
  });
  const el = hit || below;
  return el ? { id: el.id, top: el.getBoundingClientRect().top } : null;
}
function keepAnchor(a) {
  if (!a) return;
  const el = document.getElementById(a.id);
  if (!el) return;
  const d = el.getBoundingClientRect().top - a.top;
  if (Math.abs(d) > 0.5) window.scrollBy({ top: d, left: 0, behavior: "instant" });
}
// 用量：每位 AI 用了多少 token；用 API key 的會標出來，和上限比
function kfmt(n) { n = Number(n) || 0; return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "k" : String(n); }
function drawUsage(s) {
  const el = $("usage"), u = s && s.usage;
  if (!el || !u || !u.by) return;
  const by = Object.entries(u.by).filter(([, x]) => x.in + x.out > 0 || x.key);
  const total = by.reduce((t, [, x]) => t + x.in + x.out, 0);
  const anyKey = by.some(([, x]) => x.key);
  el.hidden = !total && !anyKey;
  if (el.hidden) return;
  const en = window.SoLang && SoLang.lang === "en";
  el.classList.toggle("key", anyKey);
  el.classList.toggle("hit", !!u.hit);
  el.setAttribute("translate", "no");
  el.textContent = anyKey
    ? (en ? "API key " : "API key ") + kfmt(u.keyTokens) + (u.budget ? " / " + kfmt(u.budget) : "") + " token"
    : (en ? "Used " : "用量 ") + kfmt(total) + " token";
  el.title = by.map(([n, x]) => n + "：" + kfmt(x.in) + " in / " + kfmt(x.out) + " out" + (x.key ? (en ? " (API key, billed by usage)" : "（API key，按用量計費）") : (en ? " (plan)" : "（方案額度）")) + (x.usd ? " ≈ $" + x.usd.toFixed(2) : "")).join("\n") + (u.hit ? (en ? "\nLimit reached, stopped" : "\n到上限了，已停下") : "");
}
function render(s) {
  try { drawUsage(s); } catch {}
  try { drawModes(s); } catch {}
  try { drawSkillBtn(s); } catch {}
  const a = pageAnchor();
  try { renderNow(s); } finally { try { keepAnchor(a); } catch {} }
  try { sfxDiff(s); } catch {}
}

// ─────────── 可愛音效：比對這次和上次的畫面，有東西在 AI 之間傳過去就播傳輸聲 ───────────
${SFX_JS}
function sfxSnap(s) {
  const cur = [...s.turns].reverse().find((t) => t.status === "running");
  const wt = [...s.turns].reverse().find((t) => t.status === "running" && t.workers && t.workers.length);
  const chat = (s.pm && s.pm.chat) || [];
  return {
    cur: cur ? cur.n : null, slot: cur ? slotOf(cur, s) : null,
    chat: new Set(chat.map((m) => m.id)), msgs: chat,
    done: (s.tasks || []).filter((t) => t.done).length,
    kids: wt ? wt.workers.filter((w) => w.status === "running").length : 0, kidsTurn: wt ? wt.n : null,
    notes: (s.notes || []).length, status: s.status, lead: s.lead, coder: s.coder,
  };
}
function sfxDiff(s) {
  if (!s || !s.turns) return;
  const n = sfxSnap(s), p = sfxPrev;
  sfxPrev = n;
  if (!p || mode === "snapshot") return; // 第一次畫、靜態報告：不出聲
  const dir = (slot) => (slot === "coder" ? 1 : slot === "lead" ? -1 : 0);
  let big = false;
  if (n.status !== p.status) {
    big = true;
    if (n.status === "closed") SFX.play("stamp", { delay: 0.17 }); // 結案：蓋章聲，不放慶祝音
    else if (["approved", "milestone"].includes(n.status)) SFX.play("approve");
    else if (n.status === "stopped") SFX.play("stop");
    else if (n.status === "failed") SFX.play("error");
    else if (["needs_approval", "needs_switch", "clarifying", "not_approved"].includes(n.status)) SFX.play("warn");
    else if (n.status === "paused") SFX.play("cool");
    else big = false;
  }
  if (p.lead && (n.lead !== p.lead || n.coder !== p.coder)) SFX.play("swap", { delay: 0.1 });
  // 接棒：工作從一位 AI 傳到另一位
  if (n.cur != null && n.cur !== p.cur) SFX.play("transmit", { dir: dir(n.slot) });
  // 子代理：分出去「噗噗噗」，做完回到身體「咕嚕」
  if (n.kids > 0 && (n.kidsTurn !== p.kidsTurn || n.kids > p.kids)) SFX.play("pop", { count: n.kidsTurn !== p.kidsTurn ? n.kids : n.kids - p.kids, delay: 0.12 });
  else if (p.kids > 0 && (n.kids === 0 || n.kidsTurn !== p.kidsTurn)) SFX.play("merge", { delay: 0.3 });
  // 插話送出去 → 小段傳輸聲
  if (n.notes > p.notes) SFX.play("beam", { dir: 1 });
  // PM 的對話：你問 → 傳過去；PM 回 → 嗶啵；PM 轉話給 AI → 再一小段傳輸聲
  for (const m of n.msgs) {
    if (p.chat.has(m.id)) continue;
    if (m.from === "user") SFX.play("beam", { dir: 1 });
    else if (m.from === "pm") {
      SFX.play("msg");
      if (m.relays && m.relays.length) SFX.play("transmit", { dir: dir(n.slot) || 1, delay: 0.3 });
    }
  }
  if (n.done > p.done && !big) SFX.play("ding");
}
SFX.bind("sfx-btn", "sfx-vol", (c) => { if (mode === "live") post("/api/sound", c).catch(() => {}); });
// 按鈕的小「滴」（音效開關自己有聲音，不重複）
document.addEventListener("click", (e) => {
  const b = e.target && e.target.closest ? e.target.closest("button") : null;
  if (b && b.id !== "sfx-btn" && !b.disabled) SFX.play("click");
}, true);
// ── 一眼看懂：現在誰在做、做到哪、要不要你處理 ──
const ROLE_EN_ING = { ack: "reading the rules", plan: "planning", code: "building", review: "reviewing" };
const END_EN = { stopped: "Stopped", failed: "Something went wrong", not_approved: "Out of rounds, not approved yet", done: "Finished", unfinished: "Not finished" };
function nbSpan(zh, en, cls) { return "<span" + (cls ? ' class="' + cls + '"' : "") + enAttr(en) + ">" + esc(zh) + "</span>"; }
function renderNowbar(s) {
  const el = $("nowbar"); if (!el) return;
  const cur = s.turns.find((t) => t.status === "running");
  const rr = s.round > 0 && s.maxRounds ? ["（第 " + s.round + " 輪，最多 " + s.maxRounds + " 輪）", " (round " + s.round + " of " + s.maxRounds + ")"] : ["", ""];
  let kind = "work", zh = "", en = "", go = "", gz = "", ge = "";
  const need = (z, e, target) => { kind = "need"; zh = "需要你：" + z; en = "Needs you: " + e; go = target; gz = "去處理"; ge = "Go there"; };
  switch (s.status) {
    case "running":
      if (s.stopping) { kind = "end"; zh = "正在停止：關掉所有 AI…"; en = "Stopping: closing every AI…"; }
      else if (s.pauseRequested) { kind = "cool"; zh = "正在冷卻：AI 正在放下手邊的工作…"; en = "Cooling down: the AIs are putting their work down…"; }
      else if (cur) { zh = cur.agent + " 正在" + (ROLE[cur.role] || "") + rr[0] + "。你不用做什麼；想改方向，跟 PM 說一聲就好。"; en = cur.agent + " is " + (ROLE_EN_ING[cur.role] || "working") + rr[1] + ". Nothing needed from you; to change direction, just tell the PM."; go = "tab:pm"; gz = "跟 PM 說"; ge = "Tell the PM"; }
      else { zh = "準備中…"; en = "Getting ready…"; }
      break;
    case "paused":
      if (s.securityHold) { kind = "need"; zh = "需要你：資安防護在第 " + s.securityHold.n + " 棒看到危險指令（" + (s.securityHold.hits || []).map((h) => h.cmd).join("、") + "）。看過沒問題就按「▶ 繼續」，不放心就按緊急停止。"; en = "Needs you: security mode saw a dangerous command in turn " + s.securityHold.n + " (" + (s.securityHold.hits || []).map((h) => h.cmd).join(", ") + "). If it looks fine, press Continue; if not, press Emergency stop."; go = "pause"; gz = "▶ 繼續"; ge = "▶ Continue"; break; }
      kind = "cool"; zh = "已冷卻：AI 都停下來了，按「▶ 繼續」接著做。"; en = "Cooled down: every AI has stopped. Press Continue to carry on."; go = "pause"; gz = "▶ 繼續"; ge = "▶ Continue"; break;
    case "needs_approval": need("AI 動到受保護的檔案，決定要保留還是還原。", "an AI touched protected files. Keep or restore them.", "approvalpanel"); break;
    case "needs_switch": need((s.quotaAsk ? s.quotaAsk.agent : "AI") + " 沒額度了，選一個方式繼續。", (s.quotaAsk ? s.quotaAsk.agent : "An AI") + " is out of quota. Pick how to carry on.", "switchpanel"); break;
    case "clarifying": need("PM 在問規格的問題，回答完就開始做。", "the PM has questions for the spec. Answer them to start building.", "specpanel"); break;
    case "milestone": need("階段成果出來了，看完選「結案」或「繼續做」。", "a milestone is ready. Read it, then close out or keep going.", "mspanel"); break;
    case "approved": case "closed": kind = "done"; zh = "完成了！可以下載報告（PDF），或開新專案。"; en = "Done! Download the report (PDF) or start a new project."; break;
    default: kind = "end"; zh = "已結束：" + (STATUS[s.status] || s.status) + "。報告裡有每一棒的紀錄；要接著做，用 --resume 再開。"; en = "Ended: " + (END_EN[s.status] || s.status) + ". The report has every turn; to carry on, start again with --resume.";
  }
  const html = '<span class="nb-dot" aria-hidden="true"></span>' + nbSpan(zh, en, "nb-t") + (go ? '<button type="button" class="nb-go" data-go="' + go + '"' + enAttr(ge) + ">" + esc(gz) + "</button>" : "");
  el.hidden = false;
  el.className = "nowbar nb-" + kind;
  if (el.dataset.k !== html) { el.dataset.k = html; el.innerHTML = html; }
}
$("nowbar").addEventListener("click", (e) => {
  const b = e.target.closest("[data-go]"); if (!b) return;
  if (b.dataset.go === "pause") { $("pause").click(); return; }
  if (b.dataset.go === "tab:pm") { tabUi.show("pm"); const t = $("pm-text"); if (t && !$("pmwrap").hidden) { t.scrollIntoView({ behavior: motionOn ? "smooth" : "auto", block: "center" }); t.focus({ preventScroll: true }); } else { const n = $("note-text"); if (n) { n.scrollIntoView({ behavior: motionOn ? "smooth" : "auto", block: "center" }); n.focus({ preventScroll: true }); } } return; }
  const p = $(b.dataset.go); if (!p || p.hidden) return;
  p.scrollIntoView({ behavior: motionOn ? "smooth" : "auto", block: "center" });
  restart(p, "attn");
});
const turnHtml = new Map(); // 每一棒上次畫的內容；一樣就不重畫
const turnTpl = document.createElement("template");
function renderNow(s) {
  lastState = s;
  try { renderNowbar(s); } catch (e) { console.warn("nowbar", e); }
  try { renderSeal(s); } catch (e) { console.warn("seal", e); }
  try { HUD.render(s); } catch (e) { console.warn("hud", e); }
  renderSlots(s);
  renderBrood(s);
  if (!SNAP && mode === "live" && !isLive(s)) prefetchReport();
  renderApproval(s);
  renderSwitch(s);
  renderPm(s);
  renderDocs(s);
  renderOps(s, true);
  $("goal").innerHTML = "<span class=\"gl\">目標：</span><span translate=\"no\" data-user>" + esc(s.goal) + "</span>";
  const st = $("status");
  st.textContent = s.stopping ? "■ 停止中，正在關掉 AI…" : s.pauseRequested && s.status === "running" ? "正在放下手邊的工作…" : (STATUS[s.status] || s.status);
  st.className = "pill st-" + (s.stopping ? "stopped" : s.pauseRequested ? "paused" : s.status);
  trackUnread(s);
  syncNoteTargets(s);
  if (!titleBlink) document.title = unreadPrefix() + (STATUS[s.status] || "") + " · SoCollab";

  const lead = s.lead;
  for (const slot of SLOTS) {
    const name = slot === "lead" ? s.lead : s.coder;
    $("job-" + slot).textContent = slot === "lead" ? "主管：規劃＋審查" : "工程師：動手實作";
    const ack = s.acks && s.acks[name];
    $("ack-" + slot).textContent = ack ? "✔ 已讀規則 RULES.md" : "○ 還沒讀規則";
    // 兩位都讀完規則、開始做事之後，這行就不用一直佔位置
    $("ack-" + slot).hidden = !!ack && s.turns.some((t) => t.role !== "ack");
  }
  const cur = s.turns.find((t) => t.status === "running");
  curTurn = cur || null;
  const quiet = Date.now() - seen.lastLineAt > 4000;
  for (const slot of SLOTS) {
    const name = slot === "lead" ? s.lead : s.coder;
    const active = cur && slotOf(cur, s) === slot;
    $("card-" + slot).classList.toggle("active", !!active);
    $("card-" + slot).classList.toggle("is-hot", !!active);
    const an = s.accounts && s.accounts[name];
    const ae = $("acct-" + slot);
    if (an && an !== "default") { ae.hidden = false; ae.innerHTML = "帳號 <b>" + esc(an) + "</b>"; } else ae.hidden = true; // 用平常的登入就不顯示，換了帳號才標出來
    const mi = s.models && s.models[name];
    const me = $("model-" + slot);
    if (mi && !s.mock) {
      me.hidden = false;
      me.innerHTML = "模型 <b>" + esc(mi.lead || "預設") + "</b>" + (mi.sub ? '<span class="subm"> · 子代理 ' + esc(mi.sub) + "</span>" : "") + (mi.fellBack ? '<span class="fell"> ⚠ ' + esc(mi.fellBack) + "</span>" : "");
      me.title = mi.subHow ? "子代理：" + mi.subHow : "";
    } else me.hidden = true;
    $("now-" + slot).innerHTML = active
      ? esc(PHASE[cur.role]) + '<span class="tm" id="tm-' + slot + '"></span><span class="eq' + (quiet ? " idle" : "") + '" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
      : esc(s.status === "running" ? "等對方交棒" : s.status === "paused" ? "暫停中" : s.status === "needs_approval" ? "等你批准" : "");
  }
  tickTimer();
  $("gauge").style.setProperty("--p", s.maxRounds ? Math.min(100, Math.round((Math.max(0, s.round) / s.maxRounds) * 100)) : 0);
  const roundHtml = s.round > 0 ? "<span" + enAttr("Round " + s.round) + ">第 " + s.round + "</span><small" + enAttr("of " + s.maxRounds) + "> / " + s.maxRounds + " 輪</small>" : '<small>準備中</small>';
  if ($("round").dataset.k !== roundHtml) { $("round").dataset.k = roundHtml; $("round").innerHTML = roundHtml; } // 一樣就不重畫，數字不閃
  const arrow = $("arrow");
  const leftToRight = cur ? slotOf(cur, s) === "lead" : true;
  arrow.className = "arrow" + (leftToRight ? "" : " to-left");
  arrow.style.visibility = cur ? "visible" : "hidden";
  $("phase").textContent = cur ? cur.agent + " " + PHASE[cur.role] : (STATUS[s.status] || "");
  // 接力棒：球滾到正在工作的那一邊
  const lane = $("lane");
  lane.classList.toggle("at-right", !!cur && slotOf(cur, s) === "coder");
  lane.classList.toggle("idle", !cur);
  const curKey = cur ? cur.n : null;

  const tl = $("timeline");
  const tlLeft = tl.scrollLeft, tlEnd = seen.first || tl.scrollWidth - tl.scrollLeft - tl.clientWidth < 24;
  tl.innerHTML = s.turns.map((t, i) => {
    const fresh = !seen.chips.has(t.n);
    const cls = ["chip", aiCls(t.agent), t.status, t.approved ? "approved" : "", fresh ? "enter" : ""].join(" ");
    const icon = t.status === "running" ? "⏳" : t.status === "ok" ? (t.approved ? "✅" : "✓") : t.status === "stopped" ? "■" : t.status === "skipped" ? "↷" : t.status === "quota" ? "💤" : t.status === "cooled" ? "🧊" : t.status === "redirected" ? "↪" : "✖";
    return '<div class="' + cls + '" style="--i:' + (seen.first ? Math.min(i, 20) : 0) + '" data-goto="' + t.n + '"><b>' + esc(t.agent) + "</b>" + ROLE[t.role] + " " + icon + "</div>";
  }).join('<span class="sep">›</span>') || '<div class="empty">還沒開始</div>';
  // 時間軸只在自己的橫向捲軸裡跟著跑（原本就在最右邊才跟），不會帶著整頁上下跑
  if (tl.scrollWidth > tl.clientWidth + 2) tl.scrollLeft = tlEnd ? tl.scrollWidth : tlLeft;

  const turnsEl = $("turns");
  // 換掉之前先記住每個輸出框捲到哪裡，換完再平順地捲到最底
  // 你正在看的那一棒做完時不自動收起來（不然內容會在眼前縮掉）
  turnsEl.querySelectorAll("details[open]").forEach((d) => {
    const r = d.getBoundingClientRect();
    if (r.height && r.bottom > 0 && r.top < (window.innerHeight || 0)) openState.add(Number(d.dataset.n));
  });
  turnsEl.querySelectorAll("pre.live").forEach((p) => {
    seen.scroll.set(p.dataset.n, p.scrollTop);
    seen.follow.set(p.dataset.n, p.scrollHeight - p.scrollTop - p.clientHeight < 30);
  });
  let newLines = false;
  const parts = s.turns.slice().reverse().map((t, i) => {
    const badge = t.status === "running" ? '<span class="badge b-run">進行中</span>'
      : t.status === "ok" ? (t.approved ? '<span class="badge b-appr">APPROVED</span>' : '<span class="badge b-ok">完成</span>')
      : t.status === "skipped" ? '<span class="badge b-ok">上次已完成</span>'
      : t.status === "quota" ? '<span class="badge b-warn">沒額度</span>'
      : t.status === "cooled" ? '<span class="badge b-cool">冷卻中斷</span>'
      : t.status === "redirected" ? '<span class="badge b-cool">PM 改方向，重來</span>'
      : '<span class="badge b-bad">' + (t.status === "stopped" ? "已停止" : "失敗") + "</span>";
    const meta = [t.round ? "第 " + t.round + " 輪" : "", t.secs != null ? t.secs + " 秒" : "", t.exitCode ? "結束碼 " + t.exitCode : ""].filter(Boolean).join(" · ");
    let body;
    if (t.status === "running") {
      const lines = t.lines || [];
      const before = seen.lines.has(t.n) ? seen.lines.get(t.n) : (seen.first ? lines.length : 0);
      if (lines.length > before) newLines = true;
      seen.lines.set(t.n, lines.length);
      body = '<div class="livewrap"><pre class="live" data-n="' + t.n + '">' + lines.map((l, k) => {
        const inner = l.dim ? '<span class="tool">' + esc(l.text) + "</span>" : esc(l.text);
        return k >= before ? '<span class="nl">' + inner + "</span>" : inner;
      }).join("\n") + '<span class="caret"></span></pre><button type="button" class="jumpnew" hidden>↓ 新訊息</button></div>';
    } else {
      // 做完的那一棒：AI 回覆多半是 Markdown，預設排版好顯示；右上角可以切回原文
      const src = t.text || t.error || "（沒有回覆）";
      let md = mdCache.get(t.n);
      if (!md || md.src !== src) { md = { src, html: renderMarkdown(src, { wrap: false }) }; mdCache.set(t.n, md); }
      body = '<div class="tbody"><button type="button" class="rawbtn" data-raw="' + t.n + '" title="切換：排版好的樣子／AI 寫的原文">' + (rawState.has(t.n) ? "排版" : "原文") + '</button>' +
        '<div class="md-doc turn-md" translate="no">' + md.html + '</div><pre class="rawtext" translate="no">' + esc(src) + "</pre></div>";
    }
    // 有分工表時，AI 寫的「分工結果」和表格重複：收進「每一份的完整回報」，要看再點開
    if (t.status !== "running" && t.workers && t.workers.length) body = '<details class="tfold"><summary>每一份的完整回報</summary>' + body + "</details>";
    const open = t.status === "running" || openState.has(t.n) ? " open" : "";
    const fresh = !seen.turns.has(t.n);
    const promptBtn = t.promptFile || (SNAP && SNAP.prompts && SNAP.prompts[t.n]) ? '<button type="button" class="pbtn" data-prompt="' + t.n + '" title="看這一棒實際交給 AI 的完整內容">📄 工單</button>' : "";
    const siteBtn = t.site ? '<button type="button" class="pbtn sbtn' + (t.site.ok ? " s-ok" : " s-bad") + '" data-site="' + t.n + '" title="實作完用瀏覽器打開網站檢查的結果">🌐 ' + (t.site.ok ? "網站正常" : t.site.error && !t.site.title ? "沒檢查成功" : "網站 " + ((t.site.pageErrors || []).length + (t.site.consoleErrors || []).length + (t.site.badRequests || []).length) + " 個問題") + "</button>" : "";
    const h = '<details class="turn ' + aiCls(t.agent) + (rawState.has(t.n) ? " raw" : "") + (fresh ? " enter" : "") + '" style="--i:' + (seen.first ? Math.min(i, 12) : 0) + '" id="turn-' + t.n + '"' + open + ' data-n="' + t.n + '"><summary><b>第 ' + t.n + " 棒</b> " + esc(t.agent) + ' <span class="role r-' + t.role + '">' + ROLE[t.role] + "</span> " + badge + promptBtn + guardBtns(t) + '<span class="meta">' + esc(meta) + "</span></summary>" + (t.notes && t.notes.length ? '<div class="turnnote">✎ 這一棒收到你的插話：<span translate="no">' + t.notes.map(esc).join("／") + "</span></div>" : "") + (t.protectedHits && t.protectedHits.length ? '<div class="turnnote">⚠ 動到受保護的檔案：' + t.protectedHits.map((h) => esc(h.path)).join("、") + "</div>" : "") + guardNote(t) + securityNote(t) + fileChips(t.changes, t.n, t.diffStats) + workTable(t, s) + body + "</details>";
    return { n: t.n, html: h };
  });
  // 只換有變的那幾棒（通常只有正在跑的那一棒），做完的不重畫：輸出很多、棒數很多時畫面也不會卡
  let prevEl = null;
  for (const w of parts) {
    let el = $("turn-" + w.n);
    if (!el || el.parentNode !== turnsEl || turnHtml.get(w.n) !== w.html) {
      turnTpl.innerHTML = w.html;
      const fresh = turnTpl.content.firstElementChild;
      if (el && el.parentNode === turnsEl) el.replaceWith(fresh);
      el = fresh;
      turnHtml.set(w.n, w.html);
      el.addEventListener("toggle", () => {
        const n = Number(el.dataset.n);
        if (el.open) openState.add(n); else openState.delete(n);
      });
    }
    const at = prevEl ? prevEl.nextElementSibling : turnsEl.firstElementChild;
    if (at !== el) turnsEl.insertBefore(el, at);
    prevEl = el;
  }
  for (let x = prevEl ? prevEl.nextElementSibling : turnsEl.firstElementChild; x; ) { const nx = x.nextElementSibling; turnHtml.delete(Number(x.dataset.n)); x.remove(); x = nx; }
  if (newLines) seen.lastLineAt = Date.now();
  paintUnread();
  const live = turnsEl.querySelector("pre.live");
  if (live) {
    // 輸出框：你停在最底下才自動跟著新的輸出；往上捲去看前面的內容時就不動，改成顯示「↓ 新訊息」
    const n = live.dataset.n, was = seen.scroll.get(n), follow = was == null || seen.follow.get(n) !== false;
    const jump = live.parentNode.querySelector(".jumpnew");
    if (follow) live.scrollTop = live.scrollHeight;
    else { live.scrollTop = was; if (newLines || seen.unread.has(n)) { seen.unread.add(n); jump.hidden = false; } }
    live.addEventListener("scroll", () => {
      if (live.scrollHeight - live.scrollTop - live.clientHeight < 30) { jump.hidden = true; seen.unread.delete(n); }
    }, { passive: true });
    jump.addEventListener("click", () => { soScrollEnd(live); jump.hidden = true; seen.unread.delete(n); seen.follow.set(n, true); });
  }

  const pz = $("pause");
  const pausedish = s.status === "paused" || s.pauseRequested;
  $("newproj").hidden = isLive(s) || (mode !== "live" && !SNAP);
  $("dock").classList.toggle("ended", !isLive(s));
  $("stop").disabled = !isLive(s);
  $("stop").textContent = isLive(s) ? "■ 緊急停止" : "已結束";
  pz.disabled = !isLive(s);
  pz.classList.toggle("on", pausedish);
  pz.textContent = !isLive(s) ? "🧊 冷卻" : pausedish ? "▶ 繼續" : "🧊 冷卻";
  document.body.classList.toggle("cooling", s.status === "paused");
  document.body.classList.toggle("stopping-fx", !!s.stopping);
  const cp = $("coolpanel");
  if (cp) {
    const show = s.status === "paused" && mode === "live";
    if (show && cp.hidden) restart(cp, "attn");
    cp.hidden = !show;
  }
  pz.dataset.on = pausedish ? "1" : "";

  // 插話
  $("notepanel").hidden = !isLive(s) && !(s.notes && s.notes.length);
  $("note-send").disabled = !isLive(s);
  $("note-text").disabled = !isLive(s);
  const toName = (t) => (t === "next" ? "下一棒" : t);
  $("notes").innerHTML = (s.notes || []).slice().reverse().map((x) =>
    '<li class="' + (x.deliveredTo ? "got" : "wait") + '"><span class="tag">' + (x.deliveredTo ? "✔ 第 " + x.deliveredTo + " 棒已收到" : "<span" + enAttr("⏳ waiting for " + (x.to === "next" ? "the next turn" : x.to)) + ">⏳ 等" + esc(toName(x.to)) + "收</span>") + '</span><span translate="no">' + esc(x.text) + "</span></li>").join("");

  // 總結
  const sm = $("summary");
  if (s.summary) {
    const S = s.summary, AIS = Object.keys(S.per).filter((a) => S.per[a] && (!isBot(a) || S.per[a].turns));
    const total = Math.max(1, AIS.reduce((m, a) => m + (S.per[a].secs || 0), 0));
    const BARC = new Proxy({ Claude: "c1", Codex: "c2", Gemini: "c3" }, { get: (o, k) => o[k] || "c4" });
    const ch = S.changes || {};
    const nfiles = (ch.added || []).length + (ch.modified || []).length + (ch.deleted || []).length;
    const animate = !seen.summary && !seen.first && motionOn;
    sm.hidden = false;
    const num = (v, txt) => '<div class="v" data-num="' + v + '" data-txt="' + esc(txt) + '">' + (animate ? "0" : esc(txt)) + "</div>";
    sm.innerHTML = "<h2>任務總結 · " + esc(STATUS[s.status] || s.status) + "</h2>" +
      '<div class="stats">' +
      '<div class="stat enter" style="--i:0"><div class="k">輪數</div>' + num(S.rounds, S.rounds + " / " + S.maxRounds) + "</div>" +
      '<div class="stat enter" style="--i:1"><div class="k">總棒數</div>' + num(S.turns, String(S.turns)) + "</div>" +
      '<div class="stat enter" style="--i:2"><div class="k">AI 工作時間</div>' + num(S.totalSecs, fmtSecs(S.totalSecs)) + "</div>" +
      '<div class="stat enter" style="--i:3"><div class="k">改動檔案</div>' + num(nfiles, String(nfiles)) + "</div>" +
      "</div>" +
      '<div class="bar" title="時間分配">' + AIS.map((a) => '<div class="' + BARC[a] + '" style="width:' + (animate ? 0 : 100 * S.per[a].secs / total) + '%" data-w="' + (100 * S.per[a].secs / total) + '"></div>').join("") + "</div>" +
      '<div class="msg">' + AIS.filter((a) => a !== "Gemini" || S.per[a].turns).map((a) => a + " " + S.per[a].turns + " 棒 " + fmtSecs(S.per[a].secs)).join("　·　") + (S.notesUsed ? "　·　你插話 " + S.notesUsed + " 則" : "") + "</div>" +
      fileChips(S.changes, "summary", S.diffStats).replace('class="files"', 'class="files" style="padding:8px 0 0"');
    if (animate) countUp(sm);
    seen.summary = true;
  } else { sm.hidden = true; seen.summary = false; }
  renderAnalysis(s);

  // 歷史
  const hs = s.history || [];
  $("histpanel").hidden = hs.length < 2;
  $("hist").innerHTML = hs.map((h) => {
    const d = new Date(h.startedAt);
    const when = isNaN(d) ? "" : (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    const isCur = h.runId === s.runId;
    const stName = isCur ? (STATUS[s.status] || s.status) : (STATUS[h.status] || h.status);
    if (isCur) h = Object.assign({}, h, { rounds: s.round, turns: s.turns.length, secs: s.turns.reduce((m, t) => m + (t.secs || 0), 0) });
    return '<tr class="' + (isCur ? "cur" : "") + '"><td>' + when + '</td><td class="g" translate="no">' + esc(h.goal) + "</td><td>" + esc(stName) + '</td><td class="hide-m">' + h.rounds + " / " + h.turns + '</td><td class="hide-m">' + fmtSecs(h.secs) + "</td></tr>";
  }).join("");

  // 最上面那條細細的進度條：做完的棒數 ÷ 預計的棒數（讀規則 2 + 規劃 1 + 每輪 2）
  const expected = Math.max(s.turns.length, 3 + 2 * (s.maxRounds || 3));
  const doneN = s.turns.filter((t) => t.status !== "running").length + (cur ? 0.5 : 0);
  const pct = isLive(s) ? Math.min(96, 100 * doneN / expected) : 100;
  $("topbar").firstElementChild.style.width = pct + "%";
  $("topbar").classList.toggle("run", s.status === "running");
  $("topbar").classList.toggle("bad", ["stopped", "failed"].includes(s.status));

  // 發生了什麼：接棒、輪數變了、狀態變了 → 播動畫、跳提示
  if (!seen.first) {
    if (curKey !== seen.cur && cur) {
      restart($("ball"), "hop");
      restart($("card-" + slotOf(cur, s)), "takeover");
      fxHandoff = true;
      toast(cur.agent + " 接棒：" + PHASE[cur.role], aiCls(cur.agent));
    }
    const prevTurn = seen.cur != null ? s.turns.find((t) => t.n === seen.cur) : null;
    if (prevTurn && prevTurn.status !== "running" && prevTurn.status === "ok" && prevTurn.role === "code") {
      const ch = prevTurn.changes || {};
      const k = (ch.added || []).length + (ch.modified || []).length + (ch.deleted || []).length;
      if (k) toast(both("第 " + prevTurn.n + " 棒改了 " + k + " 個檔案，點檔名可以看差異", "Turn " + prevTurn.n + " changed " + k + (k === 1 ? " file" : " files") + "; click a file name for the diff"), "codex");
    }
    if (s.round !== seen.round) restart($("round"), "pop");
    if (s.status !== seen.status) {
      restart(st, s.status === "stopped" || s.status === "failed" ? "shake" : "pop");
      if (s.status === "closed") stampClose(s);
      if (s.status === "failed" || s.status === "stopped") fx.burst("error");
      if (s.status === "approved") { toast("驗收通過！", "ok"); alertUser("驗收通過，任務完成"); }
      else if (s.status === "needs_approval") { toast("有受保護的檔案被改了，等你決定", "warn"); alertUser("等你批准：有受保護的檔案被改了"); }
      else if (s.status === "needs_switch") { toast("有一位 AI 沒額度了，選一個方式繼續", "warn"); alertUser("沒額度了：選要換誰"); }
      else if (s.status === "stopped") { toast("已緊急停止", "bad"); alertUser("任務已停止"); }
      else if (s.status === "failed") { toast("這一棒出錯了，看最上面那張卡片", "bad"); alertUser("任務出錯了"); }
      else if (s.status === "not_approved") { toast("輪數用完，還沒通過", "warn"); alertUser("輪數用完，還沒通過"); }
      else if (s.status === "paused") toast("已暫停，按「繼續」再開始", "");
      else if (s.status === "clarifying") { toast("PM 想先問你幾個問題，寫成規格書", ""); alertUser("PM 在問你問題（規格書）"); }
      else if (s.status === "milestone") { toast("做到一個段落了，看看 PM 的成果說明", "ok"); alertUser("做到一個段落：看成果、決定要不要結案"); }
      else if (s.status === "closed") toast("已結案", "ok");
    }
  }
  seen.cur = curKey; seen.round = s.round; seen.status = s.status;
  for (const t of s.turns) { seen.chips.add(t.n); seen.turns.add(t.n); }
  seen.first = false;
}

// 總結的數字從 0 跳到最後的值，時間條慢慢長出來
function countUp(root) {
  const els = root.querySelectorAll(".v[data-num]");
  const t0 = performance.now(), dur = 900;
  const step = (now) => {
    const k = Math.min(1, Math.max(0, now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    els.forEach((el) => { el.textContent = k >= 1 ? el.dataset.txt : String(Math.round(Number(el.dataset.num) * e)); });
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  requestAnimationFrame(() => requestAnimationFrame(() => root.querySelectorAll(".bar [data-w]").forEach((b) => (b.style.width = b.dataset.w + "%"))));
}

// 正在工作的那位，名字旁邊的計時器每秒跳一次
function tickTimer() {
  if (!curTurn) return;
  const el = $("tm-" + slotOf(curTurn, lastState));
  if (!el) return;
  const ms = mode === "replay" ? replay.elapsedOfCurrent() : curTurn.startedAt ? Date.now() - curTurn.startedAt : null;
  el.textContent = ms == null ? "" : " · " + fmtSecs(Math.max(0, Math.floor(ms / 1000)));
  const eq = el.nextElementSibling;
  if (eq) eq.classList.toggle("idle", Date.now() - seen.lastLineAt > 4000);
}
setInterval(tickTimer, 250);

// 時間軸的小方塊：點一下打開那一棒
$("timeline").addEventListener("click", (e) => {
  const c = e.target.closest("[data-goto]");
  if (!c) return;
  const d = $("turn-" + c.dataset.goto);
  if (!d) return;
  d.open = true;
  openState.add(Number(c.dataset.goto));
  d.scrollIntoView({ behavior: motionOn ? "smooth" : "auto", block: "start" });
  restart(d, "glow");
});

// ─────────── 接著正在跑的程式 ───────────
// 主要靠即時推送（/api/events）：AI 一吐字就送過來。畫面一個畫格最多重畫一次；
// 分頁在背景時（看不到）改成每秒最多畫一次，省電也不跟終端機搶 CPU，但標題閃爍、提示音照常。
let pendRaw = null, drawTimer = 0, drawRaf = 0;
function applyRaw(raw) {
  pendRaw = raw;
  if (drawTimer || drawRaf) return;
  if (document.hidden) drawTimer = setTimeout(drawNow, 1000);
  else drawRaf = requestAnimationFrame(drawNow);
}
function drawNow() {
  drawTimer = 0; drawRaf = 0;
  const raw = pendRaw;
  pendRaw = null;
  if (raw == null || raw === lastRaw) return;
  let s;
  try { s = JSON.parse(raw); } catch { return; }
  lastRaw = raw;
  render(s);
  $("conn").textContent = "即時更新中";
  if (!isLive(s)) { $("conn").textContent = "任務已結束（頁面停止更新）"; if (stream) { stream.close(); stream = null; } }
}
document.addEventListener("visibilitychange", () => {
  // 回到前景：背景時攢下來的那一次馬上畫
  if (!document.hidden && drawTimer) { clearTimeout(drawTimer); drawTimer = 0; drawNow(); }
});
let stream = null;
function connect() {
  if (mode !== "live") return;
  if (!window.EventSource) { poll(); return; }
  stream = new EventSource("/api/events?t=" + encodeURIComponent(token));
  stream.onmessage = (e) => applyRaw(e.data);
  stream.onerror = () => {
    if (!stream) return;
    $("conn").textContent = "和程式的連線中斷了（終端機那邊可能已經結束）";
    msLost();
    // 瀏覽器會自己重連；如果程式真的結束了（連線被關掉），就改回慢慢輪詢
    if (stream.readyState === 2) { stream = null; setTimeout(poll, 3000); }
  };
}
async function poll() {
  if (mode !== "live") return;
  try {
    const r = await fetch("/api/state?t=" + encodeURIComponent(token), { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    const raw = await r.text();
    const s = JSON.parse(raw);
    if (raw !== lastRaw) { lastRaw = raw; render(s); }
    $("conn").textContent = "即時更新中";
    if (!isLive(s)) $("conn").textContent = "任務已結束（頁面停止更新）";
    else setTimeout(poll, 1000);
  } catch (e) {
    $("conn").textContent = "和程式的連線中斷了（終端機那邊可能已經結束）";
    msLost();
    setTimeout(poll, 3000);
  }
}

const post = (url, body) => fetch(url + "?t=" + encodeURIComponent(token), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
window.__LANG_SAVE__ = (l) => { if (mode === "live") post("/api/lang", { lang: l }).catch(() => {}); };

$("stop").addEventListener("click", async () => {
  if (mode === "replay") { replay.stopDemo(); return; }
  if (mode !== "live") return;
  if (!confirm("確定要緊急停止兩位 AI 嗎？目前這一棒做到一半的東西可能不完整。")) return;
  $("stop").disabled = true;
  toast("送出停止…", "bad");
  try { await fetch("/api/stop?t=" + encodeURIComponent(token), { method: "POST" }); } catch {}
});

$("cool-go").addEventListener("click", () => { if ($("pause").dataset.on) $("pause").click(); });
$("pause").addEventListener("click", async () => {
  if (mode === "replay") { replay.togglePause(); return; }
  if (mode !== "live") return;
  const on = !$("pause").dataset.on;
  $("pause").disabled = true;
  try { await post("/api/pause", { paused: on }); toast(on ? "好，兩位 AI 先放下手邊的工作冷卻" : "繼續", ""); } catch {}
  lastRaw = "";
});

$("note-send").addEventListener("click", async () => {
  const text = $("note-text").value.trim();
  if (!text) { $("note-msg").textContent = "先寫點內容再送出"; restart($("note-text"), "shake"); return; }
  if (mode === "replay") {
    replay.addNote(text, $("note-to").value);
    $("note-text").value = "";
    toast("展示版：插話只會出現在畫面上，不會送給 AI", "");
    return;
  }
  if (mode !== "live") return;
  $("note-send").disabled = true;
  try {
    const r = await post("/api/note", { text, to: $("note-to").value });
    if (r.ok) { $("note-text").value = ""; $("note-msg").textContent = "送出了，下一棒開始時會收到。"; toast("插話送出了，下一棒會收到", "ok"); }
    else $("note-msg").textContent = "沒送出：" + (r.error || "不明原因");
  } catch { $("note-msg").textContent = "沒送出：和程式的連線中斷了"; }
  $("note-send").disabled = false;
  lastRaw = "";
});

// ─────────── 重播：把一份報告當成動畫重新跑一次 ───────────
// 每一棒的時間會壓縮到 3～9 秒，長的任務也能幾十秒看完；輸出一行一行冒出來
const replay = (() => {
  let plan = null, tau = 0, speed = 1, playing = false, stopped = false, last = 0, localNotes = [], lastKey = "";
  function build(S) {
    const turns = S.turns.filter((t) => t.status !== "running");
    const starts = turns.map((t) => t.startedAt || null);
    let at = 0;
    const segs = turns.map((t, i) => {
      let real = t.secs != null ? t.secs * 1000 : (t.lines || []).length * 250;
      if (starts[i] && starts[i + 1]) real = Math.max(real, starts[i + 1] - starts[i]);
      const dur = Math.min(9000, Math.max(3000, real || 3000));
      const seg = { t, s: at, e: at + dur, realStart: starts[i], real: real || dur };
      at += dur + 700;
      return seg;
    });
    // 操作紀錄：放到所屬那一棒裡，照真實時間的比例（沒有時間就平均分配）
    const ops = [];
    for (const seg of segs) {
      const mine = (S.ops || []).filter((o) => o.n === seg.t.n);
      mine.forEach((o, k) => {
        let f = (k + 1) / (mine.length + 1);
        const ot = Date.parse(o.at);
        if (seg.realStart && !isNaN(ot)) f = Math.min(0.98, Math.max(0.02, (ot - seg.realStart) / seg.real));
        ops.push({ o, at: seg.s + f * (seg.e - seg.s) });
      });
    }
    ops.sort((a, b) => a.at - b.at);
    // 任務清單：從每一棒交回來的「- [ ] A01 …」「- [x] A01 …」算出當時的勾選狀態
    const TASK_RE = /^\s*[-*]\s*\[([ xX])\]\s*([A-Z]\d{2,})\b/gm;
    for (const g of segs) {
      g.marks = [];
      for (const m of String(g.t.text || "").matchAll(TASK_RE)) g.marks.push([m[2], m[1] !== " "]);
    }
    const taskMarks = segs.some((g) => g.marks.length) && (S.tasks || []).some((x) => x.id);
    return { S, segs, ops, D: at, taskMarks };
  }
  // 真實時間（毫秒）→ 重播時間：落在哪一棒，就照那一棒的比例放
  function realToTau(ms) {
    if (!ms || isNaN(ms)) return 0;
    let hit = null;
    for (const g of plan.segs) if (g.realStart && g.realStart <= ms) hit = g;
    if (!hit) return 0;
    return hit.s + Math.min(1, (ms - hit.realStart) / hit.real) * (hit.e - hit.s);
  }
  // 重播到 T 時，任務清單長什麼樣子（只出現已經被提到的項目）
  function tasksAt(T, end) {
    const S = plan.S;
    if (end || !plan.taskMarks) return S.tasks;
    const st = new Map();
    for (const g of plan.segs) {
      if (T < g.e) break;
      for (const [id, done] of g.marks) st.set(id, done);
    }
    return (S.tasks || []).filter((x) => st.has(x.id)).map((x) => Object.assign({}, x, { done: st.get(x.id) }));
  }
  function frame() {
    const S = plan.S, T = tau;
    const turns = [];
    let cur = null;
    for (const g of plan.segs) {
      if (T < g.s) break;
      if (T < g.e && !stopped) {
        const lines = g.t.lines && g.t.lines.length ? g.t.lines : String(g.t.text || "").split("\n").filter(Boolean).map((x) => ({ text: x }));
        const k = Math.max(1, Math.ceil(lines.length * Math.min(1, (T - g.s) / (g.e - g.s) * 1.08)));
        const fr = Math.min(1, (T - g.s) / (g.e - g.s));
        cur = { n: g.t.n, agent: g.t.agent, role: g.t.role, round: g.t.round, status: "running", lines: lines.slice(0, k), notes: g.t.notes, promptFile: g.t.promptFile };
        // 重播時子代理一個一個做完（最後一個做完才收回身體）
        if (g.t.workers) cur.workers = g.t.workers.map((w, i, a) => Object.assign({}, w, { status: fr < 0.55 + 0.35 * (i + 1) / a.length ? "running" : w.status }));
        turns.push(cur);
      } else if (T < g.e && stopped) {
        turns.push({ n: g.t.n, agent: g.t.agent, role: g.t.role, round: g.t.round, status: "stopped", secs: Math.round((T - g.s) / 1000), text: (g.t.text || "").slice(0, 200) + "\n…（展示版：你按了緊急停止）", promptFile: g.t.promptFile });
      } else turns.push(g.t.status === "skipped" ? Object.assign({}, g.t, { status: "ok" }) : g.t);
    }
    const end = T >= plan.D - 700;
    const status = stopped ? "stopped" : end ? S.status : playing ? "running" : "paused";
    const startedTurns = new Set(turns.map((t) => t.n));
    // 你在重播時寫的插話：交給下一棒（讀規則那一棒不收），那一棒的卡片也會顯示
    const local = localNotes.map((x) => {
      const g = plan.segs.find((g) => g.s >= x.at && g.t.role !== "ack" && (x.to === "next" || x.to === g.t.agent));
      const got = g && T >= g.s && !stopped ? g.t.n : null;
      if (got) { const t = turns.find((t) => t.n === got); if (t) { const i = turns.indexOf(t); turns[i] = Object.assign({}, t, { notes: (t.notes || []).concat(x.text) }); } }
      return { id: x.id, text: x.text, to: x.to, deliveredTo: got };
    });
    const notes = (S.notes || []).filter((x) => x.deliveredTo && plan.segs.some((g) => g.t.n === x.deliveredTo && T >= g.s - 2500))
      .map((x) => Object.assign({}, x, { deliveredTo: startedTurns.has(x.deliveredTo) ? x.deliveredTo : null }))
      .concat(local);
    const acks = { Claude: false, Codex: false, Gemini: false };
    for (const t of turns) if (t.role === "ack" && t.status !== "running") acks[t.agent] = true;
    // 兩個位置當時是誰：看最近開始的規劃/審查、實作那一棒（重播時才看得到換人變身）
    const firstOf = (roles) => { const g = plan.segs.find((g) => roles.includes(g.t.role)); return g ? g.t.agent : null; };
    const lastOf = (roles) => { const t = [...turns].reverse().find((t) => roles.includes(t.role)); return t ? t.agent : null; };
    const leadNow = lastOf(["plan", "review"]) || firstOf(["plan", "review"]) || S.lead;
    const coderNow = lastOf(["code"]) || firstOf(["code"]) || S.coder;
    // PM 對話、「沒額度先休息」：到了當時的時間點才出現
    const pm = S.pm ? Object.assign({}, S.pm, { busy: false, chat: end ? S.pm.chat : (S.pm.chat || []).filter((m) => realToTau(Date.parse(m.at)) <= T) }) : S.pm;
    const benched = {};
    for (const k in (S.benched || {})) if (end || realToTau(Date.parse(S.benched[k].at)) <= T) benched[k] = S.benched[k];
    return Object.assign({}, S, {
      status, turns, notes, acks, lead: leadNow, coder: coderNow, approval: null, pauseRequested: false,
      tasks: tasksAt(T, end), pm, benched,
      round: turns.reduce((m, t) => Math.max(m, t.round || 0), 0),
      ops: plan.ops.filter((x) => x.at <= T).map((x) => x.o),
      summary: end && !stopped ? S.summary : null,
      milestone: end ? S.milestone : null,
      history: end ? S.history : [],
    });
  }
  function show(force) {
    const f = frame();
    const key = f.status + "|" + f.turns.length + "|" + f.turns.map((t) => (t.lines ? t.lines.length : t.status)).join(",") + "|" + f.ops.length + "|" + f.notes.map((x) => x.deliveredTo).join(",") +
      "|" + (f.tasks || []).map((x) => x.id + (x.done ? 1 : 0)).join(",") + "|" + ((f.pm && f.pm.chat) || []).length + "|" + Object.keys(f.benched || {}).join(",");
    if (force || key !== lastKey) { lastKey = key; render(f); }
    $("rp-pos").value = String(Math.round(1000 * Math.max(0, Math.min(1, tau / plan.D))));
    $("rp-time").textContent = clock(tau / 1000) + " / " + clock(plan.D / 1000);
    $("rp-play").textContent = playing ? "⏸ 暫停重播" : tau >= plan.D ? "↻ 再播一次" : "▶ 播放";
  }
  const clock = (x) => (x = Math.max(0, x), Math.floor(x / 60)) + ":" + String(Math.floor(x % 60)).padStart(2, "0");
  function loop(now) {
    if (!playing) return;
    tau += (now - last) * speed;
    last = now;
    if (tau >= plan.D) { tau = plan.D; playing = false; }
    show(false);
    if (playing) requestAnimationFrame(loop);
  }
  return {
    start(S) {
      plan = build(S);
      mode = "replay";
      document.body.classList.add("replaying");
      $("replaybar").hidden = false;
      $("conn").textContent = "重播中（展示版）";
      applyNotify();
      this.restart();
    },
    restart() { tau = 0; stopped = false; localNotes = []; lastKey = ""; resetSeen(); playing = true; last = performance.now(); show(true); requestAnimationFrame(loop); },
    togglePause() {
      if (!plan) return;
      if (tau >= plan.D || stopped) return this.restart();
      playing = !playing;
      last = performance.now();
      show(true);
      if (playing) requestAnimationFrame(loop);
    },
    seek(k) { tau = plan.D * k; stopped = false; lastKey = ""; resetSeen(); show(true); },
    setSpeed(x) { speed = x; },
    stopDemo() { if (!plan) return; stopped = true; playing = false; show(true); toast("展示版：只是停止重播，按「再播一次」可以重來", "bad"); },
    addNote(text, to) { localNotes.push({ id: "demo" + localNotes.length, text, to, at: tau }); show(true); },
    elapsedOfCurrent() {
      if (!plan || !curTurn) return null;
      const g = plan.segs.find((x) => x.t.n === curTurn.n);
      return g ? ((tau - g.s) / (g.e - g.s)) * g.real : null;
    },
  };
})();

// 重播自己開始播的時候不出聲；你按了播放、再播一次、拖進度條，才開始有聲音
["rp-play", "rp-again", "replay-start", "rp-pos"].forEach((id) => $(id).addEventListener("pointerdown", () => SFX.hold(false)));
$("rp-play").addEventListener("click", () => { SFX.hold(false); replay.togglePause(); });
$("rp-again").addEventListener("click", () => { SFX.hold(false); replay.restart(); });
$("rp-pos").addEventListener("input", (e) => replay.seek(Number(e.target.value) / 1000));
$("rp-speed").addEventListener("change", (e) => replay.setSpeed(Number(e.target.value)));
$("replay-start").addEventListener("click", () => { SFX.hold(false); if (SNAP) replay.start(SNAP); });

// ─────────── 光束：粒子流向正在工作的那一位 ───────────
${BEAM_JS}
${PHASE_FX_JS}
startBeam($("beam"), () => (curTurn ? (slotOf(curTurn, lastState) === "coder" ? 1 : -1) : 0), () => motionOn);
// 整頁的階段粒子：跟著目前在做什麼換效果
let fxHandoff = false;
const fx = startPhaseFx($("fx"), () => {
  const s = lastState;
  if (!s) return { kind: "idle" };
  const map = { paused: "paused", needs_switch: "quota", clarifying: "clarify", milestone: "milestone", needs_approval: "quota" };
  if (map[s.status] && !(s.status === "paused" && s.pauseRequested && curTurn)) {
    const slot = s.quotaAsk ? (s.quotaAsk.agent === s.lead ? "lead" : "coder") : "coder";
    return { kind: map[s.status], from: $("card-" + slot).getBoundingClientRect() };
  }
  if (!curTurn || s.status !== "running") return { kind: "idle" };
  const slot = slotOf(curTurn, s);
  const other = slot === "lead" ? "coder" : "lead";
  const kind = curTurn.role === "code" ? (curTurn.siteCheck ? "site" : curTurn.round > 1 ? "fix" : "code") : curTurn.role === "ack" ? "idle" : curTurn.role;
  const ph = { kind, ai: curTurn.agent, from: $("card-" + slot).getBoundingClientRect(), to: $("card-" + other).getBoundingClientRect(), workers: curTurn.workers ? curTurn.workers.filter((w) => w.status === "running").length : 0, handoff: fxHandoff };
  fxHandoff = false;
  return ph;
}, () => motionOn);

// ─────────── 開始 ───────────
applyMotion();
applyNotify();
// ─────────── 分析：圖表和一段文字說明（任務結束後才出現，報告和重播也有） ───────────
function turnLines(t) {
  let add = 0, del = 0;
  for (const k in (t.diffStats || {})) { const d = t.diffStats[k]; add += d.add || 0; del += d.del || 0; }
  return { add, del };
}
function svgBars(items, opts) {
  // items: [{ label, parts: [{ v, cls, title }] }]，堆疊長條
  const W = 340, H = 150, padL = 34, padB = 20, padT = 8;
  const max = Math.max(1, ...items.map((it) => it.parts.reduce((m, p) => m + p.v, 0)));
  const bw = Math.max(4, Math.min(28, (W - padL - 6) / Math.max(1, items.length) - 4));
  const step = (W - padL - 6) / Math.max(1, items.length);
  let out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(opts.title) + '">';
  for (const f of [0, 0.5, 1]) {
    const y = padT + (H - padT - padB) * (1 - f);
    out += '<line class="ax" x1="' + padL + '" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text x="' + (padL - 4) + '" y="' + (y + 3) + '" text-anchor="end">' + esc(opts.fmt(Math.round(max * f))) + "</text>";
  }
  items.forEach((it, i) => {
    const x = padL + step * i + (step - bw) / 2;
    let y = H - padB;
    for (const p of it.parts) {
      if (!p.v) continue;
      const h = (H - padT - padB) * p.v / max;
      y -= h;
      out += '<rect class="' + p.cls + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(1, h).toFixed(1) + '" rx="2"><title>' + esc(p.title) + "</title></rect>";
    }
    if (items.length <= 16 || i % 2 === 0) out += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(it.label) + "</text>";
  });
  return out + "</svg>";
}
function analyze(s) {
  const turns = (s.turns || []).filter((t) => t.status !== "running");
  const work = turns.filter((t) => t.role !== "ack");
  const reviews = work.filter((t) => t.role === "review" && t.status === "ok");
  const rejected = reviews.filter((t) => !t.approved).length;
  const approvedAt = reviews.find((t) => t.approved);
  const failed = turns.filter((t) => t.status === "failed");
  const total = turns.reduce((m, t) => m + (t.secs || 0), 0) || 1;
  const byRole = {};
  for (const t of turns) byRole[t.role] = (byRole[t.role] || 0) + (t.secs || 0);
  const slow = turns.slice().sort((a, b) => (b.secs || 0) - (a.secs || 0))[0];
  const files = {};
  for (const t of turns) for (const k in (t.diffStats || {})) {
    const d = t.diffStats[k], f = files[k] || (files[k] = { path: k, turns: 0, add: 0, del: 0 });
    f.turns++; f.add += d.add || 0; f.del += d.del || 0;
  }
  const top = Object.values(files).sort((a, b) => b.turns - a.turns || (b.add + b.del) - (a.add + a.del)).slice(0, 5);
  let add = 0, del = 0;
  for (const t of turns) { const l = turnLines(t); add += l.add; del += l.del; }
  const say = [], tips = [];
  const pct = (r) => Math.round(100 * (byRole[r] || 0) / total) + "%";
  const sTotal = turns.reduce((m, t) => m + (t.secs || 0), 0);
  if (approvedAt) say.push(both("第 " + approvedAt.round + " 輪審查通過" + (rejected ? "，之前被退回 " + rejected + " 次" : "，一次就過") + "。",
    "Passed review in round " + approvedAt.round + (rejected ? ", after being sent back " + rejected + (rejected === 1 ? " time." : " times.") : ", on the first try.")));
  else if (reviews.length) say.push(both("審查了 " + reviews.length + " 次，都還沒通過。", "Reviewed " + reviews.length + (reviews.length === 1 ? " time" : " times") + ", not passed yet."));
  say.push(both("總共 " + turns.length + " 棒，AI 工作 " + fmtSecs(sTotal) + "；規劃 " + pct("plan") + "、實作 " + pct("code") + "、審查 " + pct("review") + "。",
    turns.length + (turns.length === 1 ? " turn" : " turns") + ", " + fmtSecsEn(sTotal) + " of AI work: plan " + pct("plan") + ", build " + pct("code") + ", review " + pct("review") + "."));
  if (slow && slow.secs) say.push(both("最久的是第 " + slow.n + " 棒（" + slow.agent + "，" + (ROLE[slow.role] || slow.role) + "），" + fmtSecs(slow.secs) + "。",
    "The longest was turn " + slow.n + " (" + slow.agent + ", " + (ROLE_EN[slow.role] || slow.role) + "), " + fmtSecsEn(slow.secs) + "."));
  const nf = Object.keys(files).length;
  if (add || del) say.push(both("程式碼一共 +" + add + " −" + del + " 行，動到 " + nf + " 個檔案。",
    "Code: +" + add + " −" + del + " lines across " + nf + (nf === 1 ? " file." : " files.")));
  if (failed.length) {
    const why = (t) => String(t.error || "").split("\n")[0].slice(0, 40);
    say.push(both("有 " + failed.length + " 棒失敗：" + failed.map((t) => "第 " + t.n + " 棒（" + why(t) + "）").join("、") + "。",
      failed.length + (failed.length === 1 ? " turn failed: " : " turns failed: ") + failed.map((t) => "turn " + t.n + " (" + why(t) + ")").join(", ") + "."));
  }
  if (rejected >= 2) tips.push(both("被退回好幾次：可以在目標裡寫清楚「做完的標準」（例如要有哪些功能、要通過哪些測試），審查會更快過。", "Sent back several times: write a clear \"definition of done\" in the goal (which features, which tests must pass) and reviews will pass faster."));
  if (top[0] && top[0].turns >= 3) tips.push(both(top[0].path + " 被改了 " + top[0].turns + " 次，可能是需求不夠明確，下次可以把這個檔案的要求寫進目標或規格。", top[0].path + " was changed " + top[0].turns + " times. The requirement may be unclear; next time put what this file needs into the goal or the spec."));
  if ((byRole.plan || 0) / total > 0.4) tips.push(both("規劃花了不少時間：目標可以先拆好步驟，或匯入規格表，讓 Claude 不用從頭想。", "Planning took a while: split the goal into steps first, or import a spec, so the planner doesn't start from scratch."));
  if (failed.some((t) => /登入|login|auth|401/i.test(t.error || ""))) tips.push(both("有失敗跟登入有關：先跑 node collab.mjs doctor 看看帳號狀態。", "Some failures look like sign-in problems: run node collab.mjs doctor to check the accounts."));
  if (!approvedAt && s.status === "not_approved") tips.push(both("輪數用完了：看最後一次審查意見，用 --resume -r 5 多給幾輪。", "Out of rounds: read the last review, then use --resume -r 5 for more rounds."));
  return { turns, work, reviews, top, say, tips };
}
function renderAnalysis(s) {
  const box = $("analysis");
  if (!s.summary) { box.hidden = true; return; }
  const A = analyze(s);
  if (!A.turns.length) { box.hidden = true; return; }
  box.hidden = false;
  const key = s.runId + "|" + s.status + "|" + A.turns.length;
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const timeChart = svgBars(A.turns.map((t) => ({ label: String(t.n), parts: [{ v: t.secs || 0, cls: t.status === "failed" ? "c-fail" : "c-" + t.agent, title: "第 " + t.n + " 棒 " + t.agent + "（" + (ROLE[t.role] || t.role) + "）" + fmtSecs(t.secs || 0) + (t.status === "failed" ? "，失敗" : "") }] })), { title: "每一棒花的時間", fmt: (v) => v + "s" });
  const lineChart = svgBars(A.turns.map((t) => { const l = turnLines(t); return { label: String(t.n), parts: [{ v: l.add, cls: "c-add", title: "第 " + t.n + " 棒 +" + l.add + " 行" }, { v: l.del, cls: "c-del", title: "第 " + t.n + " 棒 −" + l.del + " 行" }] }; }), { title: "每一棒改了幾行", fmt: (v) => String(v) });
  let verdicts = "";
  if (A.reviews.length) {
    const W = 340, H = 46;
    verdicts = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="每一輪的審查結果"><line class="ax" x1="10" x2="' + (W - 10) + '" y1="20" y2="20"/>';
    A.reviews.forEach((t, i) => {
      const x = 20 + (W - 40) * (A.reviews.length === 1 ? 0.5 : i / (A.reviews.length - 1));
      verdicts += '<circle class="' + (t.approved ? "c-pass" : "c-rej") + '" cx="' + x.toFixed(1) + '" cy="20" r="8"><title' + enAttr("Round " + t.round + ": " + (t.approved ? "passed" : "sent back")) + ">第 " + t.round + " 輪：" + (t.approved ? "通過" : "退回") + '</title></circle><text x="' + x.toFixed(1) + '" y="42" text-anchor="middle">第 ' + t.round + " 輪" + (t.approved ? " ✔" : " ✖") + "</text>";
    });
    verdicts += "</svg>";
  }
  const top = A.top.length ? '<table class="top">' + A.top.map((f) => '<tr><td class="p mono">' + esc(f.path) + '</td><td class="n">' + f.turns + " 次</td><td class=\"n\">+" + f.add + " −" + f.del + "</td></tr>").join("") + "</table>" : '<div class="hint">沒有改到檔案</div>';
  box.innerHTML = "<h2>📊 分析</h2>" +
    '<ul class="insights">' + A.say.map((x) => "<li" + enAttr(x.en) + ">" + esc(x.zh) + "</li>").join("") + A.tips.map((x) => '<li class="tip"' + enAttr("💡 " + x.en) + ">💡 " + esc(x.zh) + "</li>").join("") + "</ul>" +
    '<div class="charts">' +
    "<div><h3>每一棒花的時間</h3>" + timeChart + '<div class="legend"><span><i style="background:var(--claude)"></i>Claude</span><span><i style="background:var(--codex)"></i>Codex</span>' + (A.turns.some((t) => t.agent === "Gemini") ? '<span><i style="background:var(--gemini)"></i>Gemini</span>' : "") + '<span><i style="background:var(--bad)"></i>失敗</span></div></div>' +
    "<div><h3>每一棒改了幾行</h3>" + lineChart + '<div class="legend"><span><i style="background:var(--ok)"></i>新增</span><span><i style="background:var(--bad)"></i>刪除</span></div></div>' +
    (verdicts ? "<div><h3>審查結果</h3>" + verdicts + "</div>" : "") +
    "<div><h3>最常被改的檔案</h3>" + top + "</div>" +
    "</div>";
}

// ─────────── 下載報告 ───────────
// 程式還在跑：跟它要完整報告（含每一棒的差異）。
// 程式已經結束、或這是存下來的報告／展示頁：直接用這一頁已經有的資料，在瀏覽器裡組成檔案。
function reportName(s) {
  const id = String((s && s.runId) || "").replace(/[^\w-]/g, "");
  const d = new Date(), p = (x) => String(x).padStart(2, "0");
  return "collab-report-" + (id || d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes())) + ".html";
}
// 看過的差異和工單先記著；任務一結束就先跟程式要一份完整報告放著（程式關掉後也能存）
const seenDiffs = {}, seenPrompts = {};
let readyReport = null, fetchingReport = false;
async function prefetchReport() {
  if (SNAP || !token || readyReport || fetchingReport) return;
  fetchingReport = true;
  try {
    const r = await fetch("/api/report?t=" + encodeURIComponent(token), { cache: "no-store" });
    if (r.ok) readyReport = await r.text();
  } catch {}
  fetchingReport = false;
}
function buildLocalReport() {
  if (SNAP) return PAGE_SRC.replace(/window\.__AUTOPLAY__ = true;\n?/, "");
  if (readyReport) return readyReport;
  const data = Object.assign({}, lastState || {}, { diffs: seenDiffs, prompts: seenPrompts, exportedAt: Date.now() });
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return PAGE_SRC.replace("/*__SNAP" + "SHOT__*/", "window.__SNAP" + "SHOT__ = " + json + ";");
}
function saveFile(name, html, type) {
  const url = URL.createObjectURL(html instanceof Blob ? html : new Blob([html], { type: type || "text/html;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.style.display = "none";
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
}
async function downloadReport() {
  const btn = $("report-html");
  btn.disabled = true;
  let html = null;
  if (!SNAP && token) {
    try {
      const r = await fetch("/api/report?t=" + encodeURIComponent(token), { cache: "no-store" });
      if (r.ok) html = await r.text();
    } catch {}
  }
  let partial = false;
  if (!html) { partial = !SNAP && !readyReport; html = buildLocalReport(); }
  saveFile(reportName(SNAP || lastState), html);
  btn.disabled = false;
  if (partial) toast("程式已經結束，報告用這一頁現有的資料存下來（沒打開過的差異不會在裡面）", "warn");
}
$("report-html").addEventListener("click", downloadReport);
// PDF：程式在跑就請它在這台電腦產生；展示頁用附的範例；程式結束了就告訴你檔案在哪
async function downloadPdf() {
  const btn = $("report");
  btn.disabled = true; btn.classList.add("busy");
  const name = reportName(SNAP || lastState).replace(/\.html$/, ".pdf");
  try {
    if (!SNAP && token) {
      const r = await fetch("/api/report.pdf?t=" + encodeURIComponent(token), { cache: "no-store" });
      if (r.ok) { saveFile(name, await r.blob()); toast("PDF 報告下載好了", "ok"); return; }
      const j = await r.json().catch(() => null);
      if (j && j.error) { toast(j.error, "bad"); return; }
    } else if (SNAP) {
      const r = await fetch("report.pdf", { cache: "no-store" }).catch(() => null);
      if (r && r.ok) { saveFile(name, await r.blob()); toast("下載的是展示用的範例報告", "ok"); return; }
      toast("存下來的 HTML 報告不能產生 PDF；PDF 在工作資料夾的 .collab/reports/ 裡（任務結束時自動存好）", "warn");
      return;
    }
    toast("程式已經結束：PDF 在工作資料夾的 .collab/reports/ 裡（任務結束時自動存好）", "warn");
  } catch {
    toast("程式已經結束：PDF 在工作資料夾的 .collab/reports/ 裡（任務結束時自動存好）", "warn");
  } finally {
    btn.disabled = false; btn.classList.remove("busy");
  }
}
$("report").addEventListener("click", downloadPdf);
// 結案後開新專案：從啟動頁開的，直接回啟動頁（表單清空、建議新資料夾）；不然告訴你怎麼開
function newProject(s) {
  s = s || lastState || {};
  if (!SNAP && token && s.launcher) { location.href = "/api/new-project?t=" + encodeURIComponent(token); return; }
  if (SNAP) { toast("這是報告／展示版。要開新專案：在終端機執行 node collab.mjs ui，或雙擊 start-collab.cmd", "warn"); return; }
  toast("在終端機執行 node collab.mjs ui 打開啟動頁，就能開新專案（這次的紀錄都還在）", "warn");
}
$("newproj").addEventListener("click", () => newProject());
// 滑鼠移到卡片上，反光跟著走（只改 CSS 變數，不重排版面）
document.addEventListener("pointermove", (e) => {
  if (!motionOn) return;
  const c = e.target.closest && e.target.closest(".agent, .panel");
  if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty("--mx", (e.clientX - r.left) + "px");
  c.style.setProperty("--my", (e.clientY - r.top) + "px");
}, { passive: true });
// 結案：不撒彩帶，改成蓋章。印章壓下來（畫面輕輕一震、蓋章聲），紅色印記留一下，再縮到標題列上
function sealDate(s) {
  const t = (s && s.milestone && s.milestone.at) || Date.now();
  const d = new Date(t);
  return isNaN(d) ? "" : d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
}
function renderSeal(s) {
  const el = $("seal");
  const on = s.status === "closed";
  if (el.hidden === !on) return;
  el.hidden = !on;
  if (on) $("seal-d").textContent = sealDate(s);
}
function stampClose(s) {
  const seal = $("seal");
  if (!motionOn) return;
  seal.style.visibility = "hidden";
  const st = document.createElement("div");
  st.className = "stamp2";
  let dots = "";
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.random() * .4, r = 90 + Math.random() * 60; dots += '<i class="splat" style="--x:' + Math.round(Math.cos(a) * r) + "px;--y:" + Math.round(Math.sin(a) * r * .6) + "px;width:" + (3 + Math.round(Math.random() * 6)) + 'px;height:' + (3 + Math.round(Math.random() * 6)) + 'px"></i>'; }
  st.innerHTML = '<div class="tool"></div>' + dots + '<div class="imprint"><b data-en="CLOSED">結案</b><small>CASE CLOSED · ' + esc(sealDate(s)) + "</small></div>";
  document.body.appendChild(st);
  later(() => { document.body.classList.remove("thud"); void document.body.offsetWidth; document.body.classList.add("thud"); }, 190);
  // 印記停一下，再飛到標題列的小印記那裡
  later(() => {
    const imp = st.querySelector(".imprint");
    const a = imp.getBoundingClientRect(), b = seal.getBoundingClientRect();
    if (canAnim && b.width && a.width) {
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), k = b.width / a.width;
      imp.animate([{ transform: "translate(-50%, -50%) rotate(-8deg)", opacity: .95 }, { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " + dy + "px)) rotate(-8deg) scale(" + k + ")", opacity: .6 }], { duration: 360, easing: "cubic-bezier(.6, 0, .3, 1)", fill: "forwards" });
    }
  }, 1150);
  later(() => { st.remove(); seal.style.visibility = ""; restart(seal, "land"); document.body.classList.remove("thud"); }, 1520);
}

// 「⋯ 更多」選單：點外面或按 Esc 就收起來
document.addEventListener("click", (e) => { const m = $("more"); if (m && m.open && !m.contains(e.target)) m.open = false; });
document.addEventListener("keydown", (e) => { const m = $("more"); if (e.key === "Escape" && m && m.open) { m.open = false; m.querySelector("summary").focus(); } });

${ANNOTATE_JS}
${FILEMAP_JS}
${TABS_JS}
${SMOOTH_JS}
if (SNAP) {
  $("replay-start").hidden = false;
  $("conn").textContent = "存下來的報告（" + (SNAP.exportedAt ? new Date(SNAP.exportedAt).toLocaleString() : "靜態") + "）";
  if (window.__AUTOPLAY__ || /replay/.test(location.hash)) { SFX.hold(true); replay.start(SNAP); }
  else render(SNAP);
} else {
  connect();
}
// 遮擋檢查：網址加 #overlap 才會跑（開發用）
${OVERLAP_JS}
${SKY_JS}
</script>
<script>${THEME_TOGGLE_JS}</script>
</body>
</html>`;
