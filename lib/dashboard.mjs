// ── 本機儀表板 ───────────────────────────────────────────────
// 一個只用 Node 內建 http 的小網頁伺服器：
//   GET  /?t=<通行碼>          儀表板頁面
//   GET  /api/state?t=<通行碼>  目前狀態（JSON，頁面每秒來拿一次）
//   POST /api/stop?t=<通行碼>   緊急停止
//   POST /api/pause?t=<通行碼>  暫停／繼續（body: {"paused": true|false}）
//   POST /api/note?t=<通行碼>   插話給下一棒（body: {"text": "...", "to": "next"|"Claude"|"Codex"}）
//   GET  /api/diff?t=<通行碼>&n=<第幾棒|summary>&f=<檔名>  某個檔案的逐行差異
//   POST /api/approval?t=<通行碼> 受保護的檔案：繼續或還原（body: {"decision": "continue"|"revert"}）
// 預設只開在 127.0.0.1（只有這台電腦自己連得到）。
// 通行碼是每次啟動隨機產生的，沒有它就看不到、也按不了停止。

import { randomBytes, timingSafeEqual } from "node:crypto";
import http from "node:http";
import os from "node:os";

export function startDashboard({ port, lan, getState, onStop, onPause, onNote, getDiff, onApproval }) {
  const token = randomBytes(12).toString("hex");
  const host = lan ? "0.0.0.0" : "127.0.0.1";

  const okToken = (t) => {
    if (typeof t !== "string" || t.length !== token.length) return false;
    return timingSafeEqual(Buffer.from(t), Buffer.from(token));
  };

  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    const send = (code, type, body) => {
      res.writeHead(code, {
        "content-type": type,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
        "content-security-policy": "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:",
      });
      res.end(body);
    };
    if (!okToken(url.searchParams.get("t"))) {
      return send(403, "text/plain; charset=utf-8", "需要通行碼：請用終端機上印出的完整網址打開。");
    }
    if (req.method === "GET" && url.pathname === "/") return send(200, "text/html; charset=utf-8", PAGE);
    if (req.method === "GET" && url.pathname === "/api/state") {
      return send(200, "application/json; charset=utf-8", JSON.stringify(getState()));
    }
    if (req.method === "POST" && url.pathname === "/api/stop") {
      onStop("儀表板的緊急停止按鈕");
      return send(200, "application/json; charset=utf-8", '{"ok":true}');
    }
    if (req.method === "GET" && url.pathname === "/api/diff") {
      const n = String(url.searchParams.get("n") ?? "");
      const f = String(url.searchParams.get("f") ?? "");
      if (!/^(\d{1,5}|summary)$/.test(n) || !f || f.length > 1000) return send(400, "application/json; charset=utf-8", '{"ok":false,"error":"參數不對"}');
      const out = getDiff ? getDiff(n, f) : { ok: false, error: "沒有差異紀錄" };
      return send(out.ok ? 200 : 404, "application/json; charset=utf-8", JSON.stringify(out));
    }
    if (req.method === "POST" && (url.pathname === "/api/pause" || url.pathname === "/api/note" || url.pathname === "/api/approval")) {
      return readJson(req, (err, body) => {
        if (err) return send(400, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: err }));
        const out = url.pathname === "/api/pause" ? onPause(Boolean(body.paused))
          : url.pathname === "/api/approval" ? (onApproval ? onApproval(String(body.decision ?? "")) : { ok: false, error: "不支援" })
          : onNote(String(body.text ?? ""), String(body.to ?? "next"));
        send(out?.ok === false ? 400 : 200, "application/json; charset=utf-8", JSON.stringify(out ?? { ok: true }));
      });
    }
    send(404, "text/plain; charset=utf-8", "not found");
  });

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
      resolve({ server, urls, token });
    });
  });
}

function readJson(req, cb) {
  let body = "";
  let tooBig = false;
  req.setEncoding("utf8");
  req.on("data", (d) => {
    body += d;
    if (body.length > 16000) tooBig = true;
  });
  req.on("end", () => {
    if (tooBig) return cb("內容太長");
    try {
      cb(null, body ? JSON.parse(body) : {});
    } catch {
      cb("格式不對");
    }
  });
}

/** 把頁面和一份狀態包成一個「靜態快照」檔，給 README 截圖或存檔用 */
export function staticSnapshotHtml(state) {
  const json = JSON.stringify(state).replace(/</g, "\\u003c");
  return PAGE.replace("/*__SNAPSHOT__*/", `window.__SNAPSHOT__ = ${json};`);
}

// ─────────────────────────────────────────────────────────
// 頁面（不用任何外部 CDN，手機寬度也能看）
// ─────────────────────────────────────────────────────────
const PAGE = String.raw`<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Claude × Codex 協作儀表板</title>
<style>
  :root {
    --bg: #f6f5f1; --card: #ffffff; --ink: #1d1c1a; --muted: #6b675f; --line: #e4e1d8;
    --claude: #d97742; --claude-soft: #fbeee5; --codex: #1f8a8a; --codex-soft: #e3f3f2;
    --plan: #6a5acd; --code: #2f7de1; --review: #c88a12; --ok: #2e8b57; --bad: #c0392b; --stop: #b3261e;
  }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#151513; --card:#1f1e1b; --ink:#ecebe6; --muted:#a19d93; --line:#34322d;
      --claude-soft:#3a281d; --codex-soft:#17302f; }
  }
  * { box-sizing: border-box; }
  body { margin: 0; font: 15px/1.55 "Segoe UI", "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif; background: var(--bg); color: var(--ink); }
  .wrap { max-width: 1100px; margin: 0 auto; padding: 18px 16px 120px; }
  header { display: flex; gap: 12px; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .goal { color: var(--muted); max-width: 720px; word-break: break-word; }
  .pill { display: inline-block; padding: 4px 12px; border-radius: 999px; font-weight: 600; font-size: 14px; color: #fff; white-space: nowrap; }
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
  .claude .dot { background: var(--claude); } .codex .dot { background: var(--codex); }
  .agent .job { color: var(--muted); margin-top: 2px; }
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
  .chip.claude { border-top: 4px solid var(--claude); } .chip.codex { border-top: 4px solid var(--codex); }
  .chip.running { outline: 2px dashed var(--code); }
  .chip.failed, .chip.stopped { background: color-mix(in srgb, var(--bad) 14%, var(--card)); }
  .chip.approved { background: color-mix(in srgb, var(--ok) 18%, var(--card)); }
  .chip .sep { color: var(--muted); }

  /* 每一棒的卡片 */
  .turn { background: var(--card); border: 1px solid var(--line); border-left: 6px solid var(--line); border-radius: 12px; margin: 12px 0; overflow: hidden; }
  .turn.claude { border-left-color: var(--claude); } .turn.codex { border-left-color: var(--codex); }
  .turn summary { list-style: none; cursor: pointer; padding: 12px 14px; display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  .turn summary::-webkit-details-marker { display: none; }
  .role { font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 6px; color: #fff; }
  .r-plan { background: var(--plan); } .r-code { background: var(--code); } .r-review { background: var(--review); } .r-ack { background: var(--muted); }
  .meta { color: var(--muted); font-size: 13px; margin-left: auto; }
  .badge { font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 6px; }
  .b-ok { background: color-mix(in srgb, var(--ok) 20%, transparent); color: var(--ok); }
  .b-bad { background: color-mix(in srgb, var(--bad) 20%, transparent); color: var(--bad); }
  .b-run { background: color-mix(in srgb, var(--code) 20%, transparent); color: var(--code); }
  .b-appr { background: var(--ok); color: #fff; }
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
  .btn.primary { background: var(--plan); color: #fff; border-color: var(--plan); }
  .btn:disabled { opacity: .5; cursor: default; }
  .notes { list-style: none; padding: 0; margin: 10px 0 0; display: grid; gap: 6px; }
  .notes li { font-size: 14px; padding: 6px 10px; border-radius: 8px; background: var(--bg); word-break: break-word; }
  .notes .tag { font-size: 12px; color: var(--muted); margin-right: 6px; }
  .msg { font-size: 13px; color: var(--muted); min-height: 1.2em; margin-top: 4px; }
  .turnnote { margin: 0 14px 8px; padding: 6px 10px; border-radius: 8px; background: color-mix(in srgb, var(--plan) 14%, transparent); font-size: 13px; }
  .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
  .stat { border-radius: 12px; padding: 10px 12px; background: var(--bg); }
  .stat .k { font-size: 12px; color: var(--muted); }
  .stat .v { font-size: 20px; font-weight: 700; }
  .bar { height: 10px; border-radius: 6px; overflow: hidden; display: flex; margin-top: 8px; background: var(--line); }
  .bar .c1 { background: var(--claude); } .bar .c2 { background: var(--codex); }
  .hist { width: 100%; border-collapse: collapse; font-size: 14px; }
  .hist td, .hist th { text-align: left; padding: 6px 8px; border-top: 1px solid var(--line); vertical-align: top; }
  .hist th { font-size: 12px; color: var(--muted); font-weight: 600; border-top: 0; }
  .hist .g { max-width: 420px; word-break: break-word; }
  .hist tr.cur td { background: color-mix(in srgb, var(--plan) 10%, transparent); }

  /* 緊急停止 */
  .stopbar { position: fixed; left: 0; right: 0; bottom: 0; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); background: color-mix(in srgb, var(--bg) 90%, transparent); backdrop-filter: blur(6px); border-top: 1px solid var(--line); display: flex; justify-content: center; gap: 12px; align-items: center; }
  .stop { background: var(--stop); color: #fff; border: 0; border-radius: 14px; font-size: 18px; font-weight: 800; padding: 14px 28px; cursor: pointer; box-shadow: 0 4px 14px color-mix(in srgb, var(--stop) 40%, transparent); }
  .stop:disabled { background: var(--muted); box-shadow: none; cursor: default; }
  .pause { background: var(--card); color: var(--ink); border: 2px solid var(--plan); border-radius: 14px; font-size: 16px; font-weight: 700; padding: 12px 18px; cursor: pointer; }
  .pause.on { background: var(--plan); color: #fff; }
  .pause:disabled { opacity: .5; cursor: default; }
  .hint { color: var(--muted); font-size: 13px; }
  .conn { font-size: 12px; color: var(--muted); }

  /* 檔名按鈕、逐行差異 */
  button.f { border: 0; color: var(--ink); cursor: pointer; }
  button.f:hover { outline: 2px solid var(--code); }
  .f small { opacity: .75; margin-left: 4px; }
  .f .pa { color: var(--ok); } .f .pd { color: var(--bad); }
  .modal { position: fixed; inset: 0; background: rgba(0,0,0,.45); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 20; }
  .modal[hidden] { display: none; }
  .modal-in { background: var(--card); border-radius: 14px; width: min(1000px, 100%); max-height: 88vh; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--line); }
  .mhead { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--line); }
  .mhead b { font: 600 14px/1.4 ui-monospace, Consolas, monospace; word-break: break-all; flex: 1; }
  .dbody { overflow: auto; font: 12.5px/1.55 ui-monospace, Consolas, "Noto Sans Mono CJK TC", monospace; }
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
  .btn.ok { background: var(--ok); color: #fff; border-color: var(--ok); }
  .btn.warn { background: var(--review); color: #fff; border-color: var(--review); }
  .btn.danger { background: var(--stop); color: #fff; border-color: var(--stop); }
  .st-needs_approval { background: var(--review); }

  /* 操作紀錄 */
  .opsbar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
  .opsbar input, .opsbar select { font: inherit; padding: 6px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); }
  .opsbar input { flex: 1 1 200px; }
  .opswrap { max-height: 360px; overflow: auto; }
  .ops { width: 100%; border-collapse: collapse; font-size: 13px; }
  .ops td, .ops th { text-align: left; padding: 4px 8px; border-top: 1px solid var(--line); vertical-align: top; }
  .ops th { font-size: 12px; color: var(--muted); font-weight: 600; border-top: 0; position: sticky; top: 0; background: var(--card); }
  .ops td.t { font-family: ui-monospace, Consolas, monospace; word-break: break-all; }
  .ops .who-Claude { color: var(--claude); font-weight: 600; } .ops .who-Codex { color: var(--codex); font-weight: 600; }

  @media (max-width: 680px) {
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
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>Claude × Codex 協作</h1>
      <div class="goal" id="goal">讀取中…</div>
    </div>
    <div style="text-align:right">
      <span class="pill st-running" id="status">連線中</span>
      <div class="conn" id="conn"></div>
    </div>
  </header>

  <section class="track">
    <div class="agent claude" id="card-Claude">
      <div class="name"><span class="dot"></span>Claude</div>
      <div class="job" id="job-Claude"></div>
      <div class="now" id="now-Claude"></div>
      <div class="ack" id="ack-Claude"></div>
    </div>
    <div class="baton">
      <div class="round" id="round">–</div>
      <div class="arrow" id="arrow">➜</div>
      <div class="phase" id="phase"></div>
    </div>
    <div class="agent codex" id="card-Codex">
      <div class="name"><span class="dot"></span>Codex</div>
      <div class="job" id="job-Codex"></div>
      <div class="now" id="now-Codex"></div>
      <div class="ack" id="ack-Codex"></div>
    </div>
  </section>

  <section class="panel warn" id="approvalpanel" hidden></section>

  <div class="timeline" id="timeline"></div>

  <section class="panel" id="summary" hidden></section>

  <section class="panel" id="notepanel">
    <h2>✎ 插話給下一棒</h2>
    <div class="notebox">
      <textarea id="note-text" maxlength="4000" placeholder="例如：按鈕改成藍色；或：先不要動 README"></textarea>
      <select id="note-to" aria-label="給誰">
        <option value="next">給下一棒（不管是誰）</option>
        <option value="Claude">只給 Claude</option>
        <option value="Codex">只給 Codex</option>
      </select>
      <button class="btn primary" id="note-send">送出</button>
    </div>
    <div class="msg" id="note-msg">會加進下一棒的工單裡。正在做的那一棒收不到，要等它交棒。</div>
    <ul class="notes" id="notes"></ul>
  </section>

  <div id="turns"></div>

  <section class="panel" id="opspanel" hidden>
    <h2>操作紀錄 <small class="msg" id="ops-count"></small></h2>
    <div class="opsbar">
      <select id="ops-agent" aria-label="誰"><option value="">兩位都看</option><option>Claude</option><option>Codex</option></select>
      <select id="ops-kind" aria-label="種類"><option value="">全部動作</option><option value="file">只看改檔案</option><option value="tool">只看指令和讀檔</option></select>
      <input id="ops-q" placeholder="搜尋，例如 npm、index.html" aria-label="搜尋">
    </div>
    <div class="opswrap"><table class="ops"><thead><tr><th>時間</th><th class="hide-m">棒</th><th>誰</th><th>做了什麼</th></tr></thead><tbody id="ops"></tbody></table></div>
  </section>

  <section class="panel" id="histpanel" hidden>
    <h2>這個資料夾跑過的任務</h2>
    <table class="hist"><thead><tr><th>開始時間</th><th>目標</th><th>結果</th><th class="hide-m">輪／棒</th><th class="hide-m">AI 工作時間</th></tr></thead><tbody id="hist"></tbody></table>
  </section>
</div>

<div class="modal" id="diffbox" hidden role="dialog" aria-modal="true">
  <div class="modal-in">
    <div class="mhead"><b id="diff-title"></b><span class="msg" id="diff-stat"></span><button class="btn" id="diff-close">關閉</button></div>
    <div class="dbody" id="diff-body"></div>
  </div>
</div>

<div class="stopbar">
  <button class="pause" id="pause">⏸ 暫停</button>
  <button class="stop" id="stop">■ 緊急停止</button>
  <span class="hint">立刻關掉兩位 AI，之後可用 --resume 接著做</span>
</div>

<script>
/*__SNAPSHOT__*/
const ROLE = { ack: "讀規則", plan: "規劃", code: "實作", review: "審查" };
const PHASE = { ack: "讀規則中", plan: "規劃中", code: "實作中", review: "審查中" };
const STATUS = { running: "進行中", paused: "已暫停", needs_approval: "等你批准", approved: "驗收通過", stopped: "已停止", failed: "出錯了", not_approved: "輪數用完未通過", done: "結束", unfinished: "沒做完" };
const isLive = (s) => s.status === "running" || s.status === "paused" || s.status === "needs_approval";
const fmtSecs = (x) => (x >= 60 ? Math.floor(x / 60) + " 分 " + (x % 60) + " 秒" : x + " 秒");
const token = new URLSearchParams(location.search).get("t") || "";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const openState = new Set();
let lastRaw = "";

let lastState = null;
function chip(cls, sign, f, n, stats) {
  const st = stats && stats[f];
  const num = st && !st.note ? ' <small><span class="pa">+' + st.add + '</span> <span class="pd">−' + st.del + "</span></small>" : "";
  if (n == null || !stats) return '<span class="f ' + cls + '">' + sign + " " + esc(f) + "</span>";
  return '<button type="button" class="f ' + cls + '" data-n="' + esc(n) + '" data-f="' + esc(f) + '" title="點一下看逐行差異">' + sign + " " + esc(f) + num + "</button>";
}
function fileChips(ch, n, stats) {
  if (!ch) return "";
  const a = (ch.added || []).map((f) => chip("f-add", "+", f, n, stats));
  const m = (ch.modified || []).map((f) => chip("f-mod", "~", f, n, stats));
  const d = (ch.deleted || []).map((f) => chip("f-del", "−", f, n, stats));
  const all = a.concat(m, d);
  return all.length ? '<div class="files">' + all.join("") + "</div>" : "";
}

// 逐行差異視窗
function showDiff(d, title) {
  $("diff-title").textContent = title;
  const ST = { added: "新增", modified: "修改", deleted: "刪除" };
  $("diff-stat").textContent = (ST[d.status] || "") + (d.add != null ? "　+" + d.add + " −" + d.del + " 行" : "");
  let html = "";
  if (d.error || d.note) html = '<div class="note">' + esc(d.error || d.note) + "</div>";
  else if (!d.hunks || !d.hunks.length) html = '<div class="note">內容沒有差異（可能只改了換行格式）</div>';
  else {
    for (const h of d.hunks) {
      html += '<div class="hunk">@@ 原本第 ' + h.oldStart + " 行 → 現在第 " + h.newStart + " 行 @@</div>";
      let o = h.oldStart, nn = h.newStart;
      for (const [t, line] of h.lines) {
        const cls = t === "+" ? " add" : t === "-" ? " del" : "";
        const lo = t === "+" ? "" : o++, ln = t === "-" ? "" : nn++;
        html += '<div class="dl' + cls + '"><span class="ln">' + lo + '</span><span class="ln">' + ln + '</span><span class="sg">' + (t === " " ? "" : t === "-" ? "−" : "+") + "</span><span>" + esc(line) + "</span></div>";
      }
    }
    if (d.truncated) html += '<div class="note">差異太長，後面省略了。完整內容請直接打開檔案看。</div>';
  }
  $("diff-body").innerHTML = html;
  $("diffbox").hidden = false;
  $("diff-close").focus();
}
async function openDiff(n, f) {
  const title = (n === "summary" ? "整個任務" : "第 " + n + " 棒") + "：" + f;
  if (window.__SNAPSHOT__) {
    const d = (window.__SNAPSHOT__.diffs || {})[n + "|" + f];
    return showDiff(d || { note: "這是靜態快照，沒有附這個檔案的差異。" }, title);
  }
  showDiff({ note: "讀取中…" }, title);
  try {
    const r = await fetch("/api/diff?t=" + encodeURIComponent(token) + "&n=" + encodeURIComponent(n) + "&f=" + encodeURIComponent(f), { cache: "no-store" });
    showDiff(await r.json(), title);
  } catch { showDiff({ error: "和程式的連線中斷了" }, title); }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("button.f[data-f]");
  if (b) { e.preventDefault(); openDiff(b.dataset.n, b.dataset.f); }
});
$("diff-close").addEventListener("click", () => { $("diffbox").hidden = true; });
$("diffbox").addEventListener("click", (e) => { if (e.target.id === "diffbox") $("diffbox").hidden = true; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("diffbox").hidden = true; });

// 操作紀錄
function renderOps(s) {
  const all = s.ops || [];
  $("opspanel").hidden = !all.length;
  if (!all.length) return;
  const who = $("ops-agent").value, kind = $("ops-kind").value, q = $("ops-q").value.trim().toLowerCase();
  const list = all.filter((o) => (!who || o.agent === who) && (!kind || o.kind === kind) && (!q || o.text.toLowerCase().includes(q)));
  $("ops-count").textContent = "共 " + all.length + " 筆" + (list.length !== all.length ? "，符合 " + list.length + " 筆" : "");
  $("ops").innerHTML = list.slice(-300).reverse().map((o) => {
    const d = new Date(o.at);
    const tm = isNaN(d) ? "" : String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
    return "<tr><td>" + tm + '</td><td class="hide-m">' + o.n + '</td><td class="who-' + esc(o.agent) + '">' + esc(o.agent) + '</td><td class="t">' + esc(o.text) + "</td></tr>";
  }).join("") || '<tr><td colspan="4" class="msg">沒有符合的紀錄</td></tr>';
}
for (const id of ["ops-agent", "ops-kind", "ops-q"]) $(id).addEventListener("input", () => lastState && renderOps(lastState));

// 等你批准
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
  const decide = async (decision) => {
    if (window.__SNAPSHOT__) return;
    p.querySelectorAll("button.btn").forEach((b) => (b.disabled = true));
    try {
      const r = await post("/api/approval", { decision });
      $("appr-msg").textContent = r.ok ? "收到，處理中…" : "沒成功：" + (r.error || "不明原因");
      if (!r.ok) p.querySelectorAll("button.btn").forEach((b) => (b.disabled = false));
    } catch { $("appr-msg").textContent = "和程式的連線中斷了"; }
    lastRaw = "";
  };
  $("appr-ok").addEventListener("click", () => decide("continue"));
  $("appr-revert").addEventListener("click", () => decide("revert"));
  $("appr-stop").addEventListener("click", () => $("stop").click());
}

function render(s) {
  lastState = s;
  renderApproval(s);
  renderOps(s);
  $("goal").textContent = "目標：" + s.goal;
  const st = $("status");
  st.textContent = s.pauseRequested && s.status === "running" ? "這棒做完就暫停" : (STATUS[s.status] || s.status);
  st.className = "pill st-" + (s.pauseRequested ? "paused" : s.status);
  document.title = (STATUS[s.status] || "") + " · Claude × Codex";

  const lead = s.lead, coder = s.coder;
  for (const name of ["Claude", "Codex"]) {
    $("job-" + name).textContent = name === lead ? "主管：規劃＋審查" : "工程師：動手實作";
    const ack = s.acks && s.acks[name];
    $("ack-" + name).textContent = ack ? "✔ 已讀規則 RULES.md" : "○ 還沒讀規則";
  }
  const cur = s.turns.find((t) => t.status === "running");
  for (const name of ["Claude", "Codex"]) {
    const active = cur && cur.agent === name;
    $("card-" + name).classList.toggle("active", !!active);
    $("now-" + name).textContent = active ? PHASE[cur.role] : (s.status === "running" ? "等對方交棒" : s.status === "paused" ? "暫停中" : s.status === "needs_approval" ? "等你批准" : "");
  }
  $("round").innerHTML = s.round > 0 ? "第 " + s.round + '<small> / ' + s.maxRounds + " 輪</small>" : '<small>準備中</small>';
  const arrow = $("arrow");
  const leftToRight = cur ? cur.agent === "Claude" : true;
  arrow.className = "arrow" + (leftToRight ? "" : " to-left");
  arrow.style.visibility = cur ? "visible" : "hidden";
  $("phase").textContent = cur ? cur.agent + " " + PHASE[cur.role] : (STATUS[s.status] || "");

  $("timeline").innerHTML = s.turns.map((t) => {
    const cls = ["chip", t.agent.toLowerCase(), t.status, t.approved ? "approved" : ""].join(" ");
    const icon = t.status === "running" ? "⏳" : t.status === "ok" ? (t.approved ? "✅" : "✓") : t.status === "stopped" ? "■" : t.status === "skipped" ? "↷" : "✖";
    return '<div class="' + cls + '" onclick="document.getElementById(\'turn-' + t.n + '\').open=true;document.getElementById(\'turn-' + t.n + '\').scrollIntoView({behavior:\'smooth\'})"><b>' + esc(t.agent) + "</b>" + ROLE[t.role] + " " + icon + "</div>";
  }).join('<span class="sep">›</span>') || '<div class="empty">還沒開始</div>';

  const turnsEl = $("turns");
  const html = s.turns.slice().reverse().map((t) => {
    const badge = t.status === "running" ? '<span class="badge b-run">進行中</span>'
      : t.status === "ok" ? (t.approved ? '<span class="badge b-appr">APPROVED</span>' : '<span class="badge b-ok">完成</span>')
      : t.status === "skipped" ? '<span class="badge b-ok">上次已完成</span>'
      : '<span class="badge b-bad">' + (t.status === "stopped" ? "已停止" : "失敗") + "</span>";
    const meta = [t.round ? "第 " + t.round + " 輪" : "", t.secs != null ? t.secs + " 秒" : "", t.exitCode != null ? "結束碼 " + t.exitCode : ""].filter(Boolean).join(" · ");
    const body = t.status === "running"
      ? '<pre class="live">' + (t.lines || []).map((l) => (l.dim ? '<span class="tool">' + esc(l.text) + "</span>" : esc(l.text))).join("\n") + "</pre>"
      : "<pre>" + esc(t.text || t.error || "（沒有回覆）") + "</pre>";
    const open = t.status === "running" || openState.has(t.n) ? " open" : "";
    return '<details class="turn ' + t.agent.toLowerCase() + '" id="turn-' + t.n + '"' + open + ' data-n="' + t.n + '"><summary><b>第 ' + t.n + " 棒</b> " + esc(t.agent) + ' <span class="role r-' + t.role + '">' + ROLE[t.role] + "</span> " + badge + '<span class="meta">' + esc(meta) + "</span></summary>" + (t.notes && t.notes.length ? '<div class="turnnote">✎ 這一棒收到你的插話：' + t.notes.map(esc).join("／") + "</div>" : "") + (t.protectedHits && t.protectedHits.length ? '<div class="turnnote">⚠ 動到受保護的檔案：' + t.protectedHits.map((h) => esc(h.path)).join("、") + "</div>" : "") + fileChips(t.changes, t.n, t.diffStats) + body + "</details>";
  }).join("");
  turnsEl.innerHTML = html;
  turnsEl.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", () => {
    const n = Number(d.dataset.n);
    if (d.open) openState.add(n); else openState.delete(n);
  }));
  const live = turnsEl.querySelector("pre.live");
  if (live) live.scrollTop = live.scrollHeight;

  $("stop").disabled = !isLive(s);
  $("stop").textContent = isLive(s) ? "■ 緊急停止" : "已結束";
  const pz = $("pause");
  const pausedish = s.status === "paused" || s.pauseRequested;
  pz.disabled = !isLive(s);
  pz.classList.toggle("on", pausedish);
  pz.textContent = !isLive(s) ? "⏸ 暫停" : pausedish ? "▶ 繼續" : "⏸ 暫停";
  pz.dataset.on = pausedish ? "1" : "";

  // 插話
  $("notepanel").hidden = !isLive(s) && !(s.notes && s.notes.length);
  $("note-send").disabled = !isLive(s);
  $("note-text").disabled = !isLive(s);
  const toName = (t) => (t === "next" ? "下一棒" : t);
  $("notes").innerHTML = (s.notes || []).slice().reverse().map((x) =>
    "<li><span class=\"tag\">" + (x.deliveredTo ? "✔ 第 " + x.deliveredTo + " 棒已收到" : "⏳ 等" + esc(toName(x.to)) + "收") + "</span>" + esc(x.text) + "</li>").join("");

  // 總結
  const sm = $("summary");
  if (s.summary) {
    const S = s.summary, total = Math.max(1, S.per.Claude.secs + S.per.Codex.secs);
    const ch = S.changes || {};
    const nfiles = (ch.added || []).length + (ch.modified || []).length + (ch.deleted || []).length;
    sm.hidden = false;
    sm.innerHTML = "<h2>任務總結 · " + esc(STATUS[s.status] || s.status) + "</h2>" +
      '<div class="stats">' +
      '<div class="stat"><div class="k">輪數</div><div class="v">' + S.rounds + " / " + S.maxRounds + "</div></div>" +
      '<div class="stat"><div class="k">總棒數</div><div class="v">' + S.turns + "</div></div>" +
      '<div class="stat"><div class="k">AI 工作時間</div><div class="v">' + fmtSecs(S.totalSecs) + "</div></div>" +
      '<div class="stat"><div class="k">改動檔案</div><div class="v">' + nfiles + "</div></div>" +
      "</div>" +
      '<div class="bar" title="時間分配"><div class="c1" style="width:' + (100 * S.per.Claude.secs / total) + '%"></div><div class="c2" style="width:' + (100 * S.per.Codex.secs / total) + '%"></div></div>' +
      '<div class="msg">Claude ' + S.per.Claude.turns + " 棒 " + fmtSecs(S.per.Claude.secs) + "　·　Codex " + S.per.Codex.turns + " 棒 " + fmtSecs(S.per.Codex.secs) + (S.notesUsed ? "　·　你插話 " + S.notesUsed + " 則" : "") + "</div>" +
      fileChips(S.changes, "summary", S.diffStats).replace('class="files"', 'class="files" style="padding:8px 0 0"');
  } else sm.hidden = true;

  // 歷史
  const hs = s.history || [];
  $("histpanel").hidden = hs.length < 2;
  $("hist").innerHTML = hs.map((h) => {
    const d = new Date(h.startedAt);
    const when = isNaN(d) ? "" : (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    const cur = h.runId === s.runId;
    const stName = cur ? (STATUS[s.status] || s.status) : (STATUS[h.status] || h.status);
    if (cur) h = Object.assign({}, h, { rounds: s.round, turns: s.turns.length, secs: s.turns.reduce((m, t) => m + (t.secs || 0), 0) });
    return '<tr class="' + (h.runId === s.runId ? "cur" : "") + '"><td>' + when + '</td><td class="g">' + esc(h.goal) + "</td><td>" + esc(stName) + '</td><td class="hide-m">' + h.rounds + " / " + h.turns + '</td><td class="hide-m">' + fmtSecs(h.secs) + "</td></tr>";
  }).join("");
}

async function poll() {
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
    setTimeout(poll, 3000);
  }
}

$("stop").addEventListener("click", async () => {
  if (!confirm("確定要緊急停止兩位 AI 嗎？目前這一棒做到一半的東西可能不完整。")) return;
  $("stop").disabled = true;
  try { await fetch("/api/stop?t=" + encodeURIComponent(token), { method: "POST" }); } catch {}
});

const post = (url, body) => fetch(url + "?t=" + encodeURIComponent(token), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());

$("pause").addEventListener("click", async () => {
  if (window.__SNAPSHOT__) return;
  const on = !$("pause").dataset.on;
  $("pause").disabled = true;
  try { await post("/api/pause", { paused: on }); } catch {}
  lastRaw = "";
});

$("note-send").addEventListener("click", async () => {
  if (window.__SNAPSHOT__) return;
  const text = $("note-text").value.trim();
  if (!text) { $("note-msg").textContent = "先寫點內容再送出"; return; }
  $("note-send").disabled = true;
  try {
    const r = await post("/api/note", { text, to: $("note-to").value });
    if (r.ok) { $("note-text").value = ""; $("note-msg").textContent = "送出了，下一棒開始時會收到。"; }
    else $("note-msg").textContent = "沒送出：" + (r.error || "不明原因");
  } catch { $("note-msg").textContent = "沒送出：和程式的連線中斷了"; }
  $("note-send").disabled = false;
  lastRaw = "";
});

if (window.__SNAPSHOT__) { render(window.__SNAPSHOT__); $("conn").textContent = "靜態快照"; }
else poll();
</script>
</body>
</html>`;
