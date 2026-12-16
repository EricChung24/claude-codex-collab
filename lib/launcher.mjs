// ── 啟動頁：node collab.mjs ui ───────────────────────────────
// 不想記指令的時候用：瀏覽器打開一個表單，選範本、填目標、選輪數和角色，
// 按「健檢」先檢查環境，按「開始」就跑，跑起來會自動跳到那次任務的儀表板。
//
// 安全：
//   - 只開在 127.0.0.1，沒有 --lan（這個頁面能啟動程式，絕對不給別的裝置連）
//   - 每次啟動隨機產生通行碼，網址裡沒有它什麼都看不到
//   - 檢查 Host 標頭，擋掉「DNS 重新綁定」這種從惡意網頁繞進本機的手法
//   - 啟動 AI 一律用參數陣列（不經過 shell），目標裡打什麼字都不會變成指令
//   - 同一時間只跑一個任務

import { randomBytes, timingSafeEqual } from "node:crypto";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const BUILTIN_TEMPLATES = [
  { name: "單頁網頁", goal: "做一個顯示今天日期和現在時間的 hello 網頁（index.html，不用任何外部套件），手機也要好看", rounds: 3, swap: false },
  { name: "待辦清單", goal: "用 HTML + JavaScript 做一個待辦清單：可以新增、勾選完成、刪除，資料存在 localStorage，重新整理不會不見", rounds: 3, swap: false },
  { name: "修 bug", goal: "找出並修好這個資料夾裡的程式錯誤：先寫一個能重現問題的測試，修好後所有測試都要通過，並說明原因", rounds: 4, swap: false },
  { name: "補測試", goal: "替這個資料夾裡現有的程式補上單元測試，不要改變原本的功能；說明怎麼執行測試", rounds: 3, swap: false },
  { name: "寫 README", goal: "讀懂這個資料夾裡的專案，寫一份給新手看的繁體中文 README.md：做什麼用、怎麼安裝、怎麼執行", rounds: 2, swap: false },
  { name: "整理程式", goal: "在不改變功能的前提下，把重複或難懂的程式碼整理乾淨，並列出改了什麼、為什麼", rounds: 2, swap: false },
];

const MAX_GOAL = 4000;
const MODEL_RE = /^[\w.:\-/[\]]{1,80}$/;

export async function runLauncher({ collabPath, port = 7787, color = (_, t) => t, noOpen = false }) {
  const baseDir = process.cwd();
  const templatesFile = path.join(path.dirname(collabPath), "templates.json");
  const token = randomBytes(12).toString("hex");
  let actualPort = 0;

  /** 目前在跑的任務 */
  let job = null; // { child, args, workspace, goal, startedAt, url, lines, exitCode, endedAt }

  const okToken = (t) => typeof t === "string" && t.length === token.length && timingSafeEqual(Buffer.from(t), Buffer.from(token));
  const okHost = (h) => h === `127.0.0.1:${actualPort}` || h === `localhost:${actualPort}`;

  const readTemplates = () => {
    try {
      const data = JSON.parse(readFileSync(templatesFile, "utf8"));
      const list = Array.isArray(data) ? data : data.templates;
      if (Array.isArray(list)) return list.filter((t) => t && typeof t.name === "string" && typeof t.goal === "string");
    } catch {
      /* 沒有檔案或寫壞了：用內建的 */
    }
    return BUILTIN_TEMPLATES;
  };

  const resolveWs = (ws) => path.resolve(baseDir, String(ws || "workspace"));

  /** 看看這個資料夾有沒有上次沒做完的任務 */
  const lastRunInfo = (wsRaw) => {
    const ws = resolveWs(wsRaw);
    const file = path.join(ws, ".collab", "journal.jsonl");
    const out = { workspace: ws, exists: existsSync(ws), unfinished: null };
    if (!existsSync(file)) return out;
    let start = null;
    let end = null;
    try {
      for (const line of readFileSync(file, "utf8").split("\n")) {
        if (!line.trim()) continue;
        let e;
        try {
          e = JSON.parse(line);
        } catch {
          continue;
        }
        if (e.type === "run_start") {
          start = e;
          end = null;
        } else if (start && e.runId === start.runId) {
          if (e.type === "run_end") end = e;
          if (e.type === "run_resume") end = null;
        }
      }
    } catch {
      return out;
    }
    if (start && end?.status !== "approved") out.unfinished = { goal: start.goal, at: start.at, status: end?.status ?? "沒有結束紀錄" };
    return out;
  };

  const jobInfo = () =>
    job && {
      running: job.exitCode === undefined,
      goal: job.goal,
      workspace: job.workspace,
      url: job.url,
      startedAt: job.startedAt,
      exitCode: job.exitCode,
      result: job.exitCode === undefined ? null : RESULT[job.exitCode] ?? `結束碼 ${job.exitCode}`,
      tail: job.lines.slice(-40),
    };

  function runDoctor(wsRaw) {
    return new Promise((resolve) => {
      const args = [collabPath, "doctor", "-w", resolveWs(wsRaw)];
      const child = spawn(process.execPath, args, { cwd: baseDir, env: { ...process.env, NO_COLOR: "1" }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
      let out = "";
      const add = (d) => {
        out += d;
        if (out.length > 60000) out = out.slice(-60000);
      };
      child.stdout.setEncoding("utf8").on("data", add);
      child.stderr.setEncoding("utf8").on("data", add);
      const timer = setTimeout(() => child.kill(), 90_000);
      child.on("error", (err) => add(`\n健檢啟動失敗：${err.message}`));
      child.on("close", (code) => {
        clearTimeout(timer);
        resolve({ ok: true, code, output: out.trim() });
      });
    });
  }

  function startJob(body) {
    if (job && job.exitCode === undefined) return Promise.resolve({ ok: false, error: "已經有一個任務在跑了，一次只能跑一個。", url: job.url });
    const resume = Boolean(body.resume);
    const goal = String(body.goal ?? "").replace(/\r\n/g, "\n").trim();
    if (!resume && !goal) return Promise.resolve({ ok: false, error: "請先寫目標" });
    if (goal.length > MAX_GOAL) return Promise.resolve({ ok: false, error: `目標太長了（最多 ${MAX_GOAL} 字）` });
    const wsRaw = String(body.workspace ?? "workspace").trim() || "workspace";
    if (wsRaw.length > 500 || wsRaw.includes("\0")) return Promise.resolve({ ok: false, error: "工作資料夾的路徑不對" });
    const ws = resolveWs(wsRaw);
    const rounds = Math.min(10, Math.max(1, Number.parseInt(body.rounds, 10) || 3));
    const args = [collabPath, "-w", ws, "--no-open"];
    if (resume) args.push("--resume");
    if (!resume || body.roundsOnResume) args.push("-r", String(rounds));
    if (!resume && body.swap) args.push("--swap");
    if (body.allowShell) args.push("--allow-shell");
    if (body.mock) args.push("--mock");
    for (const [key, flag] of [["claudeModel", "--claude-model"], ["codexModel", "--codex-model"]]) {
      const m = String(body[key] ?? "").trim();
      if (!m) continue;
      if (!MODEL_RE.test(m)) return Promise.resolve({ ok: false, error: `模型名稱看起來不對：${m}` });
      args.push(flag, m);
    }
    if (!resume) args.push("--", goal); // -- 之後一律當目標，目標以 - 開頭也不會被當成選項

    const child = spawn(process.execPath, args, { cwd: baseDir, env: process.env, stdio: ["ignore", "pipe", "pipe"], windowsHide: false });
    job = { child, goal: resume ? lastRunInfo(wsRaw).unfinished?.goal ?? "（接著上次）" : goal, workspace: ws, startedAt: new Date().toISOString(), url: null, lines: [], exitCode: undefined };
    const me = job;
    console.log(color("\x1b[1m", `\n▶ 開始：${me.goal.split("\n")[0].slice(0, 80)}`));
    console.log(color("\x1b[2m", `  ${[path.basename(process.execPath), ...args.slice(1).map((a) => (/[\s"]/.test(a) ? JSON.stringify(a) : a))].join(" ")}`));

    return new Promise((resolve) => {
      let answered = false;
      const answer = (v) => {
        if (!answered) {
          answered = true;
          resolve(v);
        }
      };
      const onLine = (line) => {
        process.stdout.write(line + "\n");
        me.lines.push(line);
        if (me.lines.length > 400) me.lines.shift();
        const m = !me.url && line.match(/儀表板：(http:\/\/\S+)/);
        if (m) {
          me.url = m[1];
          answer({ ok: true, url: me.url });
        }
      };
      for (const stream of [child.stdout, child.stderr]) {
        let buf = "";
        stream.setEncoding("utf8").on("data", (d) => {
          buf += d;
          let i;
          while ((i = buf.indexOf("\n")) >= 0) {
            onLine(buf.slice(0, i).replace(/\r$/, ""));
            buf = buf.slice(i + 1);
          }
        });
        stream.on("end", () => buf && onLine(buf));
      }
      child.on("error", (err) => {
        me.lines.push(`啟動失敗：${err.message}`);
        me.exitCode = -1;
        answer({ ok: false, error: `啟動失敗：${err.message}` });
      });
      child.on("close", (code) => {
        me.exitCode = code ?? -1;
        me.endedAt = new Date().toISOString();
        console.log(color("\x1b[1m", `■ 任務結束：${RESULT[me.exitCode] ?? `結束碼 ${me.exitCode}`}。啟動頁還開著，可以再開新任務；要關掉就在這裡按 Ctrl+C。`));
        // 還沒開出儀表板就結束了（例如參數或資料夾有問題）：把訊息帶回頁面
        answer({ ok: false, error: RESULT[me.exitCode] ?? `程式結束了（結束碼 ${me.exitCode}）`, output: me.lines.slice(-30).join("\n") });
      });
      setTimeout(() => answer({ ok: true, url: null, note: "任務開始了，但還沒看到儀表板網址，請看終端機。" }), 20_000);
    });
  }

  function saveTemplate(body) {
    const name = String(body.name ?? "").trim().slice(0, 40);
    const goal = String(body.goal ?? "").replace(/\r\n/g, "\n").trim();
    if (!name || !goal) return { ok: false, error: "範本要有名字和目標" };
    if (goal.length > MAX_GOAL) return { ok: false, error: "目標太長了" };
    const list = readTemplates().filter((t) => t.name !== name);
    if (list.length >= 50) return { ok: false, error: "範本太多了（最多 50 個），請先在 templates.json 刪掉一些" };
    list.push({ name, goal, rounds: Math.min(10, Math.max(1, Number.parseInt(body.rounds, 10) || 3)), swap: Boolean(body.swap) });
    try {
      writeFileSync(templatesFile, JSON.stringify({ templates: list }, null, 2) + "\n", "utf8");
    } catch (err) {
      return { ok: false, error: `存不進 templates.json：${err.message}` };
    }
    return { ok: true, templates: list };
  }

  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    const send = (code, type, body) => {
      res.writeHead(code, {
        "content-type": type,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
        "referrer-policy": "no-referrer",
        "content-security-policy": "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
      });
      res.end(body);
    };
    const json = (code, obj) => send(code, "application/json; charset=utf-8", JSON.stringify(obj));
    if (!okHost(req.headers.host)) return send(403, "text/plain; charset=utf-8", "只接受本機連線");
    if (!okToken(url.searchParams.get("t"))) return send(403, "text/plain; charset=utf-8", "需要通行碼：請用終端機上印出的完整網址打開。");
    if (req.method === "GET" && url.pathname === "/") return send(200, "text/html; charset=utf-8", PAGE);
    if (req.method === "GET" && url.pathname === "/api/info") {
      return json(200, { baseDir, templates: readTemplates(), templatesFile, job: jobInfo(), ws: lastRunInfo(url.searchParams.get("w") ?? "workspace") });
    }
    if (req.method === "POST" && ["/api/doctor", "/api/start", "/api/template"].includes(url.pathname)) {
      if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return json(415, { ok: false, error: "格式不對" });
      return readJson(req, async (err, body) => {
        if (err) return json(400, { ok: false, error: err });
        if (url.pathname === "/api/doctor") return json(200, await runDoctor(body.workspace));
        if (url.pathname === "/api/template") {
          const out = saveTemplate(body);
          return json(out.ok ? 200 : 400, out);
        }
        const out = await startJob(body);
        return json(out.ok ? 200 : 400, out);
      });
    }
    send(404, "text/plain; charset=utf-8", "not found");
  });

  const listen = (p) =>
    new Promise((resolve) => {
      const onErr = (err) => resolve(err);
      server.once("error", onErr);
      server.listen(p, "127.0.0.1", () => {
        server.off("error", onErr);
        resolve(null);
      });
    });
  let err = await listen(port);
  if (err) err = await listen(0);
  if (err) {
    console.error(`啟動頁開不起來：${err.message}`);
    return 1;
  }
  actualPort = server.address().port;
  const pageUrl = `http://127.0.0.1:${actualPort}/?t=${token}`;
  console.log(color("\x1b[1m", "\nClaude × Codex 啟動頁"));
  console.log(color("\x1b[1m", `啟動頁：${pageUrl}`));
  console.log(color("\x1b[2m", "在瀏覽器選範本、填目標，按「開始」。這個視窗要開著；按 Ctrl+C 關掉（正在跑的任務也會緊急停止）。"));
  if (!noOpen && process.stdout.isTTY) openBrowser(pageUrl);

  return new Promise((resolve) => {
    let sigints = 0;
    process.on("SIGINT", () => {
      sigints++;
      const running = job && job.exitCode === undefined;
      if (running && sigints === 1) {
        // 子程式通常也會收到 Ctrl+C；保險起見再送一次，等它收好再關
        console.log(color("\x1b[33m", "\n正在停止目前的任務…（再按一次 Ctrl+C 立刻關掉）"));
        try {
          job.child.kill("SIGINT");
        } catch {}
        job.child.once("close", () => {
          server.close();
          resolve(130);
        });
        return;
      }
      server.close();
      resolve(running ? 130 : 0);
    });
  });
}

const RESULT = { 0: "驗收通過 ✅", 1: "出錯了", 2: "參數或資料夾有問題", 3: "輪數用完還沒通過", 130: "已緊急停止" };

export function openBrowser(url) {
  try {
    const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", '""', url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
    const child = spawn(cmd, args, { stdio: "ignore", detached: true, windowsHide: true });
    child.on("error", () => {});
    child.unref();
  } catch {}
}

function readJson(req, cb) {
  let body = "";
  let tooBig = false;
  req.setEncoding("utf8");
  req.on("data", (d) => {
    body += d;
    if (body.length > 20000) tooBig = true;
  });
  req.on("end", () => {
    if (tooBig) return cb("內容太長");
    try {
      const v = body ? JSON.parse(body) : {};
      cb(null, v && typeof v === "object" ? v : {});
    } catch {
      cb("格式不對");
    }
  });
}

// ─────────────────────────────────────────────────────────
// 頁面
// ─────────────────────────────────────────────────────────
const PAGE = String.raw`<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Claude × Codex 啟動頁</title>
<style>
  :root { --bg:#f6f5f1; --card:#fff; --ink:#1d1c1a; --muted:#6b675f; --line:#e4e1d8; --claude:#d97742; --codex:#1f8a8a; --plan:#6a5acd; --ok:#2e8b57; --bad:#c0392b; --warn:#c88a12; }
  @media (prefers-color-scheme: dark) { :root { --bg:#151513; --card:#1f1e1b; --ink:#ecebe6; --muted:#a19d93; --line:#34322d; } }
  * { box-sizing: border-box; }
  body { margin: 0; font: 15px/1.55 "Segoe UI", "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif; background: var(--bg); color: var(--ink); }
  .wrap { max-width: 860px; margin: 0 auto; padding: 20px 16px 60px; }
  h1 { font-size: 22px; margin: 0 0 4px; } h1 .c1 { color: var(--claude); } h1 .c2 { color: var(--codex); }
  .sub { color: var(--muted); margin: 0 0 16px; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 16px; margin: 14px 0; }
  .card h2 { font-size: 16px; margin: 0 0 10px; }
  label { display: block; font-weight: 600; margin: 12px 0 4px; }
  .hint { color: var(--muted); font-size: 13px; font-weight: 400; }
  textarea, input[type=text], input[type=number], select { width: 100%; font: inherit; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); }
  textarea { min-height: 96px; resize: vertical; }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .tpls { display: flex; flex-wrap: wrap; gap: 8px; }
  .tpl { border: 1px solid var(--line); background: var(--bg); color: var(--ink); border-radius: 999px; padding: 6px 12px; cursor: pointer; font: inherit; font-size: 14px; }
  .tpl.on { background: var(--plan); color: #fff; border-color: var(--plan); }
  .roles { display: grid; gap: 8px; }
  .opt { display: flex; gap: 8px; align-items: flex-start; font-weight: 400; margin: 6px 0; cursor: pointer; }
  .opt input { margin-top: 4px; }
  .danger { color: var(--bad); }
  .btns { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 16px; }
  .btn { font: inherit; font-weight: 700; padding: 10px 18px; border-radius: 12px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); cursor: pointer; }
  .btn.go { background: var(--plan); border-color: var(--plan); color: #fff; font-size: 17px; padding: 12px 26px; }
  .btn:disabled { opacity: .5; cursor: default; }
  .msg { min-height: 1.3em; margin-top: 8px; font-size: 14px; }
  .msg.err { color: var(--bad); } .msg.ok { color: var(--ok); }
  pre { margin: 8px 0 0; padding: 10px 12px; white-space: pre-wrap; word-break: break-word; font: 13px/1.55 ui-monospace, Consolas, "Noto Sans Mono CJK TC", monospace; background: var(--bg); border-radius: 10px; max-height: 360px; overflow: auto; }
  .resume { border: 2px solid var(--warn); }
  .job a { font-weight: 700; }
  details summary { cursor: pointer; font-weight: 600; }
  @media (max-width: 640px) { .row { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<div class="wrap">
  <h1><span class="c1">Claude</span> × <span class="c2">Codex</span> 啟動頁</h1>
  <p class="sub">選一個範本或自己寫目標，按「開始」。跑起來會自動打開那次任務的儀表板。</p>

  <section class="card job" id="jobcard" hidden></section>
  <section class="card resume" id="resumecard" hidden></section>

  <section class="card">
    <h2>1. 要做什麼</h2>
    <div class="tpls" id="tpls"></div>
    <label for="goal">目標 <span class="hint">越具體越好：要做什麼、做到什麼程度算完成</span></label>
    <textarea id="goal" maxlength="4000" placeholder="例如：用 HTML + JS 做一個待辦清單，資料存在 localStorage"></textarea>
    <div class="row">
      <div>
        <label for="ws">工作資料夾 <span class="hint" id="ws-hint"></span></label>
        <input type="text" id="ws" value="workspace" spellcheck="false">
      </div>
      <div>
        <label for="rounds">最多幾輪「實作 → 審查」 <span class="hint">1～10</span></label>
        <input type="number" id="rounds" min="1" max="10" value="3">
      </div>
    </div>
  </section>

  <section class="card">
    <h2>2. 誰做什麼</h2>
    <div class="roles">
      <label class="opt"><input type="radio" name="role" value="normal" checked> <span><b>Claude 規劃和審查，Codex 動手寫</b><br><span class="hint">一般用這個</span></span></label>
      <label class="opt"><input type="radio" name="role" value="swap"> <span><b>角色互換：Codex 規劃和審查，Claude 動手寫</b></span></label>
    </div>
    <label class="opt"><input type="checkbox" id="mock"> <span><b>模擬模式</b> <span class="hint">不呼叫真的 AI、不花額度，看流程用</span></span></label>
    <label class="opt"><input type="checkbox" id="shell"> <span><b class="danger">允許 Claude 實作時執行指令</b> <span class="hint">只有角色互換時有差。預設只能改檔案；打開後 Claude 可以跑 npm、刪檔等指令，請確定資料夾裡沒有重要東西。</span></span></label>
    <details>
      <summary>進階：指定模型</summary>
      <div class="row">
        <div><label for="cm">Claude 模型 <span class="hint">例如 opus、sonnet，空白＝預設</span></label><input type="text" id="cm" spellcheck="false"></div>
        <div><label for="xm">Codex 模型 <span class="hint">空白＝預設</span></label><input type="text" id="xm" spellcheck="false"></div>
      </div>
    </details>
  </section>

  <div class="btns">
    <button class="btn go" id="start">▶ 開始</button>
    <button class="btn" id="doctor">🩺 健檢</button>
    <button class="btn" id="save">☆ 存成範本</button>
  </div>
  <div class="msg" id="msg"></div>
  <pre id="out" hidden></pre>
</div>

<script>
const token = new URLSearchParams(location.search).get("t") || "";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const api = (p, q = "") => p + "?t=" + encodeURIComponent(token) + q;
const post = (p, body) => fetch(api(p), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
const ST = { stopped: "被緊急停止", failed: "出錯停下來", not_approved: "輪數用完還沒通過" };
let templates = [];
let busy = false;

function say(text, cls) { $("msg").textContent = text; $("msg").className = "msg" + (cls ? " " + cls : ""); }
function form() {
  return {
    goal: $("goal").value, workspace: $("ws").value, rounds: $("rounds").value,
    swap: document.querySelector("input[name=role]:checked").value === "swap",
    mock: $("mock").checked, allowShell: $("shell").checked, claudeModel: $("cm").value, codexModel: $("xm").value,
  };
}
function drawTemplates() {
  $("tpls").innerHTML = templates.map((t, i) => '<button type="button" class="tpl" data-i="' + i + '" title="' + esc(t.goal) + '">' + esc(t.name) + "</button>").join("");
}
$("tpls").addEventListener("click", (e) => {
  const b = e.target.closest(".tpl"); if (!b) return;
  const t = templates[Number(b.dataset.i)];
  $("goal").value = t.goal;
  if (t.rounds) $("rounds").value = t.rounds;
  document.querySelector("input[name=role][value=" + (t.swap ? "swap" : "normal") + "]").checked = true;
  document.querySelectorAll(".tpl").forEach((x) => x.classList.toggle("on", x === b));
});

function drawJob(j) {
  const c = $("jobcard");
  if (!j) { c.hidden = true; return; }
  c.hidden = false;
  const link = j.url ? '<a href="' + esc(j.url) + '">打開儀表板 ↗</a>' : "";
  c.innerHTML = "<h2>" + (j.running ? "⏳ 任務進行中" : "上一個任務：" + esc(j.result)) + "</h2>" +
    "<div>" + esc(j.goal) + "</div><div class=\"hint\">" + esc(j.workspace) + "</div>" +
    (link ? "<p>" + link + "</p>" : "") +
    "<details" + (j.running ? "" : "") + "><summary>終端機最後幾行</summary><pre>" + esc((j.tail || []).join("\n")) + "</pre></details>";
  $("start").disabled = j.running || busy;
}
function drawResume(w) {
  const c = $("resumecard");
  $("ws-hint").textContent = w ? (w.exists ? "" : "（還不存在，會自動建立）") : "";
  if (!w || !w.unfinished) { c.hidden = true; return; }
  c.hidden = false;
  c.innerHTML = "<h2>這個資料夾有上次沒做完的任務</h2><div>" + esc(w.unfinished.goal) + "</div><div class=\"hint\">上次：" + esc(ST[w.unfinished.status] || w.unfinished.status) + "</div>" +
    '<div class="btns"><button class="btn" id="resume">↻ 接著上次做</button></div>';
  $("resume").addEventListener("click", () => start(true));
}

async function refresh() {
  try {
    const r = await fetch(api("/api/info", "&w=" + encodeURIComponent($("ws").value)), { cache: "no-store" });
    const info = await r.json();
    if (!templates.length || JSON.stringify(templates) !== JSON.stringify(info.templates)) { templates = info.templates; drawTemplates(); }
    $("ws").title = "相對於 " + info.baseDir;
    drawJob(info.job);
    drawResume(info.ws);
    return info;
  } catch { say("和啟動程式的連線中斷了（終端機那邊可能關掉了）", "err"); }
}

async function start(resume) {
  const f = form();
  if (!resume && !f.goal.trim()) { say("先寫目標，或點一個範本", "err"); $("goal").focus(); return; }
  if (f.allowShell && f.swap && !confirm("你打開了「允許 Claude 執行指令」。Claude 可以在工作資料夾裡跑任何指令（例如刪檔、安裝套件）。確定要開始嗎？")) return;
  busy = true; $("start").disabled = true;
  say(resume ? "接著上次的任務，啟動中…" : "啟動中…（第一次可能要等幾秒）");
  $("out").hidden = true;
  try {
    const r = await post("/api/start", Object.assign(f, { resume: Boolean(resume) }));
    if (r.ok && r.url) { say("開始了！正在打開儀表板…", "ok"); location.href = r.url; return; }
    if (r.ok) say(r.note || "開始了，請看終端機。", "ok");
    else {
      say("沒開始：" + (r.error || "不明原因"), "err");
      if (r.url) say("已經有一個任務在跑了。", "err");
      if (r.output) { $("out").textContent = r.output; $("out").hidden = false; }
    }
  } catch { say("和啟動程式的連線中斷了", "err"); }
  busy = false;
  refresh();
}
$("start").addEventListener("click", () => start(false));

$("doctor").addEventListener("click", async () => {
  $("doctor").disabled = true;
  say("健檢中…（會檢查 Node、兩個 CLI、登入狀態、資料夾）");
  try {
    const r = await post("/api/doctor", { workspace: $("ws").value });
    $("out").textContent = r.output || "（沒有輸出）"; $("out").hidden = false;
    say(r.code === 0 ? "健檢完成：可以開始了" : "健檢發現問題，照下面的說明處理後再試一次", r.code === 0 ? "ok" : "err");
  } catch { say("和啟動程式的連線中斷了", "err"); }
  $("doctor").disabled = false;
});

$("save").addEventListener("click", async () => {
  const f = form();
  if (!f.goal.trim()) { say("先寫目標再存成範本", "err"); return; }
  const name = prompt("範本名稱（同名會覆蓋）：", ""); if (!name) return;
  const r = await post("/api/template", { name, goal: f.goal, rounds: f.rounds, swap: f.swap });
  if (r.ok) { templates = r.templates; drawTemplates(); say("存好了，下次打開就看得到（存在 templates.json）", "ok"); }
  else say("沒存成：" + r.error, "err");
});

let wsTimer;
$("ws").addEventListener("input", () => { clearTimeout(wsTimer); wsTimer = setTimeout(refresh, 400); });
refresh();
setInterval(refresh, 2500);
</script>
</body>
</html>`;
