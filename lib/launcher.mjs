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

import { FETCH_GUARD_JS } from "./netguard.mjs";
import { THEME_BOOT_JS, THEME_TOGGLE_JS, TOKENS_CSS } from "./tokens.mjs";
import { timingSafeEqual } from "node:crypto";
import { spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { AGENT_LABEL, Accounts, DEFAULT, accountStatus, checkName, geminiLogout, logoutArgs, normAgent, runQuiet } from "./accounts.mjs";
import { checkWorkspace } from "./doctor.mjs";
import { addRecent, insideHome, listDirs, listRecent, pickFolderNative } from "./folders.mjs";
import { BUILTIN_MODELS, MODEL_RE, codexModels, loadModelSettings, readPrefs, savePrefs, subModelFor, userModelsFile } from "./models.mjs";
import { KEY_AGENTS, backendName, readAuth, removeKey, setKey, setMode } from "./keystore.mjs";
import { launcherToken, migrateAppModels, migrateAppTemplates, readFormPrefs, saveFormPrefs, settingsHome, settingsPath, writeJson } from "./home.mjs";
import { binOverrideHint, installHint, installLines, termName } from "./hints.mjs";
import { binFor, envWithPath, resolveLauncher } from "./launch.mjs";
import { ProcTree } from "./proctree.mjs";
import { DOC_EXTS, extractText } from "./docread.mjs";
import { MD_CSS, MD_JS } from "./mdview.mjs";
import { serveFont } from "./fontserve.mjs";
import { MARK_ICON, logoImg } from "./brand.mjs";
import { i18nScript, normLang, saveLang, saveSound, savedLang, soundScript } from "./i18n.mjs";
import { SFX_CSS, SFX_HTML, SFX_JS } from "./sfx.mjs";
import { OVERLAP_JS } from "./overlap.mjs";
import { TYPE_CSS } from "./type.mjs";
import { POLISH_CSS } from "./polish.mjs";
import { SMOOTH_CSS, SMOOTH_JS } from "./smooth.mjs";
import { CUSTOM_UI_CSS, CUSTOM_UI_HTML, customUiJs } from "./custom-ui.mjs";
import { AUTH_CSS, AUTH_JS, BUDGET_HTML, authHtml } from "./auth-ui.mjs";
import { findOnPath, loadAgents, removeAgent, upsertAgent } from "./custom-agents.mjs";
import { SKY_CSS, SKY_HTML, SKY_JS } from "./sky.mjs";
import { DESIGN_CSS } from "./design.mjs";
import { BEAM_JS, EMBLEM_CLAUDE, EMBLEM_CODEX, EMBLEM_GEMINI, FONT_DISPLAY, FONT_MONO, HUD_CSS, THEME_CSS } from "./theme.mjs";

export const BUILTIN_TEMPLATES = [
  {"name": "開發新專案（網頁 App）", "goal": "從零做一個可以實際使用的網頁應用程式：[寫你要的功能，例如：記帳、預約、清單]。先規劃資料夾結構和功能清單，用最少的套件完成；要有 README 說明怎麼安裝、執行；畫面在手機和電腦都要好看；完成後實際打開確認沒有錯誤。", "rounds": 5, "swap": false, "name_en": "New project (web app)", "goal_en": "Build a usable web app from scratch: [the features you want, e.g. budgeting, bookings, a list]. Plan the folder structure and feature list first, use as few packages as possible, include a README on how to install and run it, make it look good on phones and computers, and open it at the end to confirm there are no errors."},
  {"name": "小工具 / 腳本", "goal": "寫一個小工具：[寫它要做什麼，例如：把資料夾裡的圖片批次改名、把 CSV 轉成 Excel]。用 Node.js 或 Python 單一檔案完成，要有使用說明（--help）、錯誤時給看得懂的訊息、附幾個範例；先用測試資料跑過一次確認正確。", "rounds": 3, "swap": false, "name_en": "Small tool / script", "goal_en": "Write a small tool: [what it should do, e.g. batch-rename the pictures in a folder, turn a CSV into Excel]. One Node.js or Python file, with usage help (--help), clear error messages and a few examples; run it once on test data to confirm it works."},
  {"name": "學習筆記整理", "goal": "把這個資料夾裡的學習資料（筆記、講義、文字檔）整理成一份結構清楚的繁體中文學習筆記 NOTES.md：分章節、重點條列、名詞解釋、常見錯誤、自我測驗題（附答案）。不要刪改原始檔案。", "rounds": 2, "swap": false, "name_en": "Study notes", "goal_en": "Turn the study material in this folder (notes, handouts, text files) into one clearly structured English study guide, NOTES.md: chapters, key points as lists, terms explained, common mistakes, and self-test questions with answers. Don't change or delete the original files."},
  {"name": "形象網站 / 落地頁", "goal": "做一個單頁形象網站（index.html + style.css，不用外部框架）：[寫品牌或活動名稱與重點]。要有主視覺、特色介紹、常見問題、聯絡方式區塊；手機版要好看、載入快、有基本的 SEO 標籤。", "rounds": 3, "swap": false, "name_en": "Brand site / landing page", "goal_en": "Build a one-page site (index.html + style.css, no external frameworks): [brand or event name and key points]. Include a hero section, features, FAQ and contact; it should look good on phones, load fast and have basic SEO tags."},
  {"name": "API / 後端服務", "goal": "用 Node.js 做一個 REST API：[寫資源，例如：待辦事項的新增、查詢、修改、刪除]。資料先存在 JSON 檔；要有輸入檢查、清楚的錯誤回應、單元測試，以及 README 寫出每個 API 的用法和範例。", "rounds": 4, "swap": false, "name_en": "API / back-end service", "goal_en": "Build a REST API in Node.js: [the resource, e.g. create, read, update and delete to-dos]. Store data in a JSON file for now; include input checks, clear error responses, unit tests, and a README with each endpoint's usage and examples."},
  {"name": "修 bug", "goal": "找出並修好這個資料夾裡的程式錯誤：[描述你看到的問題與重現步驟]。先寫一個能重現問題的測試，修好後所有測試都要通過，並說明原因。", "rounds": 4, "swap": false, "name_en": "Fix a bug", "goal_en": "Find and fix the bug in this folder: [describe what you see and how to reproduce it]. First write a test that reproduces it; after the fix all tests must pass, and explain the cause."},
  {"name": "重構整理", "goal": "在不改變功能的前提下，把重複或難懂的程式碼整理乾淨。先補上能保護現有功能的測試，再小步重構；最後列出改了什麼、為什麼。", "rounds": 3, "swap": false, "name_en": "Refactor", "goal_en": "Clean up duplicated or hard-to-read code without changing behaviour. First add tests that protect the current behaviour, then refactor in small steps; finally list what changed and why."},
  {"name": "補測試", "goal": "替這個資料夾裡現有的程式補上單元測試，涵蓋主要功能和邊界情況，不要改變原本的功能；說明怎麼執行測試。", "rounds": 3, "swap": false, "name_en": "Add tests", "goal_en": "Add unit tests for the existing code in this folder, covering the main features and edge cases, without changing behaviour; explain how to run the tests."},
  {"name": "寫 README / 文件", "goal": "讀懂這個資料夾裡的專案，寫一份給新手看的繁體中文 README.md：做什麼用、怎麼安裝、怎麼執行、常見問題，並附上專案結構說明。", "rounds": 2, "swap": false, "name_en": "Write a README / docs", "goal_en": "Read the project in this folder and write a beginner-friendly English README.md: what it does, how to install it, how to run it, FAQ, and an overview of the project structure."},
  {"name": "資料整理 / 清洗", "goal": "整理這個資料夾裡的資料檔（CSV / Excel / JSON）：找出重複、缺漏、格式不一致的資料並修正，輸出一份乾淨的新檔案和一份說明改了哪些地方的報告；原始檔案不要動。", "rounds": 3, "swap": false, "name_en": "Clean up data", "goal_en": "Tidy the data files in this folder (CSV / Excel / JSON): find duplicates, gaps and inconsistent formats and fix them, then output a clean new file and a short report of what changed; leave the original files untouched."},
  {"name": "網站測試與修正", "goal": "用瀏覽器檢查這個網站（請在「要測的網址」填網址或 index.html），找出 JavaScript 錯誤、載入失敗的資源和版面問題，逐一修好，最後再檢查一次確認沒有錯誤。", "rounds": 3, "swap": false, "name_en": "Test and fix a website", "goal_en": "Check this website in a browser (put the address or index.html in \"Site to test\"), find JavaScript errors, resources that fail to load and layout problems, fix them one by one, then check again to confirm there are no errors."},
  {"name": "單頁小網頁（練習）", "goal": "做一個顯示今天日期和現在時間的 hello 網頁（index.html，不用任何外部套件），手機也要好看", "rounds": 3, "swap": false, "name_en": "Single page (practice)", "goal_en": "Build a hello page that shows today's date and the current time (index.html, no external packages), and make it look good on phones too"},
];

const MAX_GOAL = 4000;

const MAX_DOC = 20000;
const MAX_PRD = 120000; // PRD 可以很長（docx、pdf 轉出來的文字）
const MAX_UPLOAD = 15 * 1024 * 1024; // 上傳要轉文字的檔案最大 15 MB

export async function runLauncher({ collabPath, port = 7787, color = (_, t) => t, noOpen = false, newToken = false }) {
  const baseDir = process.cwd();
  const templatesFile = path.join(path.dirname(collabPath), "templates.json");
  const myTemplatesFile = settingsPath("templates.json");
  const token = launcherToken({ renew: newToken });
  let actualPort = 0;

  /** 目前在跑的任務 */
  let job = null; // { child, args, workspace, goal, startedAt, url, lines, exitCode, endedAt }

  const okToken = (t) => typeof t === "string" && t.length === token.length && timingSafeEqual(Buffer.from(t), Buffer.from(token));
  const okHost = (h) => h === `127.0.0.1:${actualPort}` || h === `localhost:${actualPort}`;

  // 範本分兩層：程式資料夾的 templates.json 是內建的（跟著更新），你存的放在設定資料夾（更新不會丟）
  const readList = (file) => {
    try {
      const data = JSON.parse(readFileSync(file, "utf8"));
      const list = Array.isArray(data) ? data : data.templates;
      if (Array.isArray(list)) return list.filter((t) => t && typeof t.name === "string" && typeof t.goal === "string");
    } catch {
      /* 沒有檔案或寫壞了 */
    }
    return null;
  };
  const builtinTemplates = () => readList(templatesFile) ?? BUILTIN_TEMPLATES;
  const myTemplates = () => readList(myTemplatesFile) ?? [];
  const readTemplates = () => {
    const mine = myTemplates();
    return [...builtinTemplates().filter((t) => !mine.some((m) => m.name === t.name)), ...mine.map((t) => ({ ...t, mine: true }))];
  };
  // 舊版把你存的範本寫進程式資料夾（git pull 會卡住）：第一次打開時搬到設定資料夾，不覆蓋
  try {
    const moved = migrateAppTemplates(path.dirname(collabPath), BUILTIN_TEMPLATES.map((t) => t.name)).moved;
    const mm = migrateAppModels(path.dirname(collabPath), BUILTIN_MODELS).moved;
    if (moved || mm) console.log(`  已把舊版存的${moved ? ` ${moved} 個範本` : ""}${mm ? ` ${mm} 個模型` : ""}搬到 ${settingsHome()}（更新不會再丟）`);
  } catch {}

  const resolveWs = (ws) => path.resolve(baseDir, String(ws || "workspace"));

  // ── 帳號 ──
  const accounts = new Accounts();
  const bins = { claude: binFor("claude"), codex: binFor("codex"), gemini: binFor("gemini") };

  /** claude / codex 找到了沒、在哪裡；找不到時附上安裝指令 */
  function toolInfo(agent) {
    const l = resolveLauncher(bins[agent]);
    return l.file
      ? { found: true, file: l.file, via: l.via }
      : { found: false, bin: bins[agent], install: installLines(agent), hint: installHint(agent), override: binOverrideHint(agent) };
  }

  async function accountsInfo(onlyAgent, onlyName) {
    const active = accounts.active();
    const last = accounts.lastLogin();
    const out = { root: accounts.root, platform: process.platform, term: termName() };
    for (const agent of ["claude", "codex", "gemini"]) {
      if (onlyAgent && agent !== onlyAgent) continue;
      const tool = toolInfo(agent);
      const names = accounts.list(agent).filter((n) => !onlyName || n === onlyName);
      const list = await Promise.all(names.map(async (name) => {
        if (!tool.found) return { name, loggedIn: false, text: `找不到 ${bins[agent]} 指令`, notFound: true };
        const st = await accountStatus(accounts, agent, name, bins);
        return { name, loggedIn: st.loggedIn, text: st.text, notFound: Boolean(st.notFound), oldCli: Boolean(st.oldCli), detail: st.detail ?? "", hint: st.hint ?? "" };
      }));
      out[agent] = { active: active[agent], list, tool, lastLogin: last && last.agent === agent ? last : null };
    }
    return out;
  }

  /** 跑一個短指令（像 open），等它結束，拿回錯誤訊息 */
  const runShort = (cmd, args, opts = {}) => new Promise((resolve) => {
    let child;
    let err = "";
    try {
      child = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"], ...opts });
    } catch (e) {
      return resolve({ code: -1, err: String(e.message ?? e) });
    }
    const timer = setTimeout(() => resolve({ code: 0, err: "", slow: true }), 8000);
    child.stderr?.on("data", (d) => (err += d));
    child.on("error", (e) => { clearTimeout(timer); resolve({ code: -1, err: String(e.message ?? e) }); });
    child.on("close", (code) => { clearTimeout(timer); resolve({ code, err: err.trim() }); });
  });

  /** 在新的終端機視窗裡登入（登入要開瀏覽器，有時要按 Enter，所以要一個看得到的視窗） */
  async function openLoginWindow(agent, name) {
    const q = (x) => "'" + String(x).replace(/'/g, "'\\''") + "'";
    const show = process.platform === "win32"
      ? `node "${collabPath}" account login ${agent} ${name}`
      : `node ${q(collabPath)} account login ${agent} ${q(name)}`;
    // 新視窗裡的 PATH 可能跟這裡不一樣：把這裡找到的 claude / codex 完整路徑帶過去
    const resolved = {};
    for (const a of ["claude", "codex", "gemini"]) {
      const l = resolveLauncher(bins[a]);
      if (l.file) resolved[`COLLAB_${a.toUpperCase()}_BIN`] = l.file;
    }
    const pathEnv = envWithPath(process.env, resolveLauncher(bins[agent]));
    try {
      mkdirSync(accounts.root, { recursive: true });
      if (process.platform === "win32") {
        // 批次檔內容固定不變，帳號名字從環境變數帶進去，不會被當成指令
        const bat = path.join(accounts.root, "_login.cmd");
        writeFileSync(bat, ['@echo off', 'chcp 65001 >nul', 'title SoCollab - login', '"%COLLAB_NODE%" "%COLLAB_SCRIPT%" account login %COLLAB_LOGIN_AGENT% "%COLLAB_LOGIN_NAME%"', 'echo.', 'pause', ''].join("\r\n"), "utf8");
        // no-timeout: 只是另外開一個登入視窗，不等它
        const child = spawn("cmd.exe", ["/d", "/s", "/c", `"start "SoCollab login" "${bat}""`], {
          windowsVerbatimArguments: true, detached: true, stdio: "ignore",
          env: { ...pathEnv, ...resolved, COLLAB_ACCOUNTS_DIR: accounts.root, COLLAB_NODE: process.execPath, COLLAB_SCRIPT: collabPath, COLLAB_LOGIN_AGENT: agent, COLLAB_LOGIN_NAME: name },
        });
        child.on("error", () => {});
        child.unref();
        return { ok: true, opened: true, command: show };
      }
      if (process.platform === "darwin") {
        // .command 檔：用「終端機」打開就會執行。所有值都用單引號包好（空白、中文、引號都不會壞）
        const file = path.join(accounts.root, "_login.command");
        const pathKey = Object.keys(pathEnv).find((k) => k === "PATH");
        const lines = [
          "#!/bin/sh",
          "# SoCollab：登入用（每次按「登入」都會重寫，可以刪掉）",
          pathKey ? `export PATH=${q(pathEnv.PATH)}` : "",
          ...Object.entries(resolved).map(([k, v]) => `export ${k}=${q(v)}`),
          `export COLLAB_ACCOUNTS_DIR=${q(accounts.root)}`,
          `cd ${q(path.dirname(collabPath))} || cd "$HOME"`,
          `${q(process.execPath)} ${q(collabPath)} account login ${agent} ${q(name)}`,
          "code=$?",
          "echo",
          `if [ "$code" -ne 0 ]; then printf '登入沒有完成（代碼 %s）。上面是錯誤訊息，啟動頁也看得到。\\n' "$code"; fi`,
          "printf '按 Enter 關閉這個視窗'",
          "read x",
          "",
        ].filter((l) => l !== "");
        writeFileSync(file, lines.join("\n") + "\n", "utf8");
        chmodSync(file, 0o755);
        // 指定用「終端機」開，不會被別的 App（像文字編輯器）搶去開
        let r = await runShort("open", ["-a", "Terminal", file]);
        if (r.code !== 0) r = await runShort("open", [file]);
        if (r.code !== 0) return { ok: true, opened: false, command: show, note: `沒辦法自動開終端機（${r.err || `open 結束代碼 ${r.code}`}）` };
        return { ok: true, opened: true, command: show };
      }
    } catch (err) {
      return { ok: true, opened: false, command: show, note: `沒辦法自動開視窗（${err.message}）` };
    }
    return { ok: true, opened: false, command: show };
  }

  async function accountAction(body) {
    const agent = normAgent(body.agent);
    if (!agent) return { ok: false, error: "要選 Claude、Codex 或 Gemini" };
    const chk = checkName(body.name);
    if (!chk.ok) return chk;
    const name = chk.name;
    const label = `${AGENT_LABEL[agent]}「${name === DEFAULT ? "平常的登入" : name}」`;
    switch (body.action) {
      case "use": {
        const r = accounts.use(agent, name);
        return r.ok ? { ok: true, message: `之後 ${AGENT_LABEL[agent]} 都用「${name === DEFAULT ? "平常的登入" : name}」` } : r;
      }
      case "add": {
        const r = accounts.add(agent, name);
        if (!r.ok) return r;
        accounts.use(agent, name);
        return { ok: true, message: r.existed ? `${label}已經有了，已切換過去` : `新增了${label}` };
      }
      case "remove": {
        const r = accounts.remove(agent, name);
        return r.ok ? { ok: true, message: `刪掉了${label}和它的登入` } : r;
      }
      case "logout": {
        if (agent === "gemini") {
          geminiLogout(accounts.env(agent, name));
          return { ok: true, message: `${label}已登出` };
        }
        const r = await runQuiet(bins[agent], logoutArgs(agent), accounts.env(agent, name));
        if (r.notFound) return { ok: false, error: `找不到 ${bins[agent]} 指令`, hint: installHint(agent) };
        return r.code === 0 ? { ok: true, message: `${label}已登出` } : { ok: false, error: `登出時出了點問題：${(r.stderr || r.stdout).split("\n")[0]}` };
      }
      case "login": {
        const tool = toolInfo(agent);
        if (!tool.found) return { ok: false, error: `找不到 ${bins[agent]} 指令，所以沒辦法登入`, hint: `${tool.hint}\n${tool.override}`, notFound: true };
        if (name !== DEFAULT && !accounts.exists(agent, name)) accounts.add(agent, name);
        console.log(color("\x1b[1m", `\n🔑 登入 ${label}：${process.platform === "win32" || process.platform === "darwin" ? "已開一個新視窗" : "請在另一個終端機執行"}`));
        return openLoginWindow(agent, name);
      }
    }
    return { ok: false, error: "不認得的動作" };
  }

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
      const args = [collabPath, "doctor", "-w", resolveWs(wsRaw), "--lang", savedLang() || "zh"];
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
    const prd = typeof body.prd === "string" ? body.prd.replace(/\r\n/g, "\n").trim() : "";
    if (prd.length > MAX_PRD) return Promise.resolve({ ok: false, error: `PRD 太長了（最多 ${MAX_PRD} 字）` });
    if (!resume && !goal && !prd) return Promise.resolve({ ok: false, error: "請先寫目標，或放一份 PRD" });
    if (goal.length > MAX_GOAL) return Promise.resolve({ ok: false, error: `目標太長了（最多 ${MAX_GOAL} 字）` });
    const wsRaw = String(body.workspace ?? "workspace").trim() || "workspace";
    if (wsRaw.length > 500 || wsRaw.includes("\0")) return Promise.resolve({ ok: false, error: "工作資料夾的路徑不對" });
    const ws = resolveWs(wsRaw);
    const rounds = Math.min(10, Math.max(1, Number.parseInt(body.rounds, 10) || 3));
    const args = [collabPath, "-w", ws, "--no-open"];
    if (resume) args.push("--resume");
    if (!resume || body.roundsOnResume) args.push("-r", String(rounds));
    const AIS = ["claude", "codex", "gemini"];
    // 自訂 AI 在選單裡的值是 custom:<名字>，要真的有登記才收
    const customs = loadAgents();
    const roleArg = (x) => {
      const val = String(x ?? "");
      if (AIS.includes(val)) return val;
      if (val.startsWith("custom:")) return customs.find((a) => a.name === val.slice(7))?.name ?? null;
      return null;
    };
    const leadArg = roleArg(body.lead), coderArg = roleArg(body.coder);
    if (!resume && String(body.lead ?? "").startsWith("custom:") && !leadArg) return Promise.resolve({ ok: false, error: "找不到選的自訂 AI，請重新整理頁面" });
    if (!resume && String(body.coder ?? "").startsWith("custom:") && !coderArg) return Promise.resolve({ ok: false, error: "找不到選的自訂 AI，請重新整理頁面" });
    if (!resume && leadArg && coderArg && (!AIS.includes(leadArg) || !AIS.includes(coderArg))) args.push("--lead", leadArg, "--coder", coderArg);
    else if (!resume && AIS.includes(body.lead) && AIS.includes(body.coder)) args.push("--lead", body.lead, "--coder", body.coder);
    else if (!resume && AIS.includes(body.pair)) args.push("--lead", body.pair, "--coder", body.pair);
    else if (!resume && body.swap) args.push("--swap");
    // 子代理：Claude、Codex、Gemini 各自要分幾個（0–6，合計最多 8）
    const wk = Object.fromEntries(AIS.map((a) => [a, Math.min(6, Math.max(0, Number.parseInt(body[`${a}Workers`], 10) || 0))]));
    if (AIS.reduce((t, a) => t + wk[a], 0) > 8) return Promise.resolve({ ok: false, error: "子代理合計最多 8 個" });
    for (const a of AIS) if (wk[a]) args.push(`--${a}-workers`, String(wk[a]));
    const perm = ["full", "workspace", "edits"].includes(body.perm) ? body.perm : body.allowShell ? "workspace" : "full";
    args.push("--perm", perm);
    if (body.mock && process.env.COLLAB_TEST_MOCK === "1") args.push("--mock"); // 只給自動測試用，畫面上沒有這個選項
    if (body.autoSwitch) args.push("--auto-switch");
    const checkUrl = String(body.checkUrl ?? "").trim();
    if (checkUrl) {
      const okUrl = /^https?:\/\/[^\s"'<>]{1,490}$/i.test(checkUrl) || (/^[\w\-./\u4e00-\u9fff ]{1,200}$/.test(checkUrl) && !checkUrl.split(/[\\/]/).includes("..") && !path.isAbsolute(checkUrl));
      if (!okUrl) return Promise.resolve({ ok: false, error: "要測的網址看起來不對：要是 http:// 或 https:// 開頭的網址，或工作資料夾裡的檔名（例如 index.html）" });
      args.push("--check-url", checkUrl);
    }
    for (const [key, flag] of [["claudeModel", "--claude-model"], ["codexModel", "--codex-model"], ["geminiModel", "--gemini-model"], ["claudeSubModel", "--claude-sub-model"], ["codexSubModel", "--codex-sub-model"], ["geminiSubModel", "--gemini-sub-model"]]) {
      const m = String(body[key] ?? "").trim();
      if (!m) continue;
      if (!MODEL_RE.test(m)) return Promise.resolve({ ok: false, error: `模型名稱看起來不對：${m}` });
      args.push(flag, m);
    }
    for (const agent of AIS) {
      const raw = body[`${agent}Account`];
      if (raw === undefined || raw === null || raw === "") continue;
      const chk = checkName(raw);
      if (!chk.ok || !accounts.exists(agent, chk.name)) return Promise.resolve({ ok: false, error: `找不到 ${AGENT_LABEL[agent]} 帳號：${raw}` });
      args.push(`--${agent}-account`, chk.name);
    }
    if (body.spec && !resume) args.push("--spec");
    // PRD：存成 .collab/PRD.md，交給 collab.mjs 讀（會自動用規格書模式）
    if (!resume && typeof body.prd === "string") {
      const f = path.join(ws, ".collab", "PRD.md");
      try {
        if (prd) {
          mkdirSync(path.dirname(f), { recursive: true });
          writeFileSync(f, prd + "\n", "utf8");
          args.push("--prd", f);
        } else if (existsSync(f)) rmSync(f, { force: true });
      } catch (err) {
        return Promise.resolve({ ok: false, error: `存不了 PRD.md：${err?.message ?? err}` });
      }
    }
    if (body.autoClose) args.push("--auto-close");
    if (body.learn) args.push("--learn");
    if (body.skills === true) args.push("--skills");
    if (body.guard === true) args.push("--guard");
    if (body.pipeline === true) args.push("--pipeline");
    if (body.swarm === true) args.push("--swarm");
    if (body.secure === true) args.push("--secure");
    // 登入方式：每位 AI 用方案帳號（預設）或 API key（按用量計費，金鑰由 collab.mjs 從系統保險箱拿）
    const keyList = AIS.filter((a) => body[`${a}Auth`] === "key");
    for (const a of keyList) if (!readAuth()[a].last4) return Promise.resolve({ ok: false, error: `${AGENT_LABEL[a]} 選了 API key，但還沒存金鑰` });
    args.push("--api-key", keyList.length ? keyList.join(",") : "none");
    const budget = String(body.budget ?? "").trim();
    if (keyList.length && budget) {
      if (!/^\d{1,9}$/.test(budget)) return Promise.resolve({ ok: false, error: "用量上限要是數字（token）" });
      args.push("--budget-tokens", budget);
    }
    args.push("--lang", normLang(body.lang) || savedLang() || "zh");
    // 專案指示、匯入的規格／流程圖：寫進工作資料夾的 .collab，每一棒都會讀
    for (const [key, name] of [["project", "PROJECT.md"], ["imported", "IMPORTED.md"]]) {
      if (typeof body[key] !== "string") continue;
      const text = body[key].replace(/\r\n/g, "\n").trim();
      if (text.length > MAX_DOC) return Promise.resolve({ ok: false, error: `${key === "project" ? "專案指示" : "匯入的規格"}太長了（最多 ${MAX_DOC} 字）` });
      const f = path.join(ws, ".collab", name);
      try {
        if (text) {
          mkdirSync(path.dirname(f), { recursive: true });
          writeFileSync(f, text + "\n", "utf8");
        } else if (existsSync(f)) rmSync(f, { force: true });
      } catch (err) {
        return Promise.resolve({ ok: false, error: `存不了 ${name}：${err?.message ?? err}` });
      }
    }
    if (!resume && goal) args.push("--", goal); // -- 之後一律當目標，目標以 - 開頭也不會被當成選項

    addRecent(ws);
    saveFormPrefs(body);
    savePrefs(ws, Object.fromEntries(["claudeModel", "codexModel", "geminiModel", "claudeSubModel", "codexSubModel", "geminiSubModel"].map((k) => [k, String(body[k] ?? "").trim()])));
    const launcherUrl = `http://127.0.0.1:${actualPort}/?t=${token}&new=1`; // 結案後「開新專案」回到這裡
    // no-timeout: 這就是整個任務本身（有停止按鈕）；等儀表板網址最多 20 秒，見下面的 setTimeout
    const child = spawn(process.execPath, args, { cwd: baseDir, env: { ...process.env, COLLAB_LAUNCHER_URL: launcherUrl }, stdio: ["ignore", "pipe", "pipe"], windowsHide: false });
    job = { child, goal: resume ? lastRunInfo(wsRaw).unfinished?.goal ?? "（接著上次）" : goal || "照 PRD 開發", workspace: ws, startedAt: new Date().toISOString(), url: null, lines: [], exitCode: undefined };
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
        const m = !me.url && line.match(/(?:儀表板|dashboard)\s*[：:]\s*(http:\/\/\S+)/i); // 英文模式印的是 dashboard:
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

  // 自訂 AI：列出（附上找不找得到指令）、新增、拿掉；存在 ~/.claude-codex-collab/agents.json
  function agentList() {
    return loadAgents().map((x) => ({ name: x.name, command: x.command, found: findOnPath(x.bin) }));
  }
  function agentAction(body) {
    const lang = body?.lang === "en" ? "en" : "zh";
    if (body?.action === "add") {
      const r = upsertAgent(String(body.spec ?? "").slice(0, 430), { lang });
      return r.ok ? { ok: true, agent: { name: r.agent.name }, agents: agentList() } : { ok: false, error: r.error };
    }
    if (body?.action === "remove") {
      const r = removeAgent(String(body.name ?? ""));
      return r.ok ? { ok: true, agents: agentList() } : { ok: false, error: lang === "en" ? "No such custom AI" : "沒有這位自訂 AI" };
    }
    return { ok: false, error: "不認得的動作" };
  }

  /** API key：存（金鑰只進系統保險箱，回應裡只有末四碼）、刪、切換方案／key */
  async function keyAction(body) {
    const agent = String(body?.agent ?? "");
    if (!KEY_AGENTS.includes(agent)) return { ok: false, error: "不認得的 AI" };
    if (job && job.exitCode === undefined) return { ok: false, error: "任務跑完再改登入方式" };
    if (body.action === "set") {
      const r = await setKey(agent, String(body.key ?? ""));
      if (!r.ok) return { ok: false, error: r.error === "format" ? "看起來不像 API key（英數字和 - _ . :，16 個字以上）" : `存不進去：${r.error}` };
      return { ok: true, auth: readAuth() };
    }
    if (body.action === "remove") {
      await removeKey(agent);
      return { ok: true, auth: readAuth() };
    }
    if (body.action === "mode") {
      const r = setMode(agent, body.mode === "key" ? "key" : "plan");
      return r.ok ? { ok: true, auth: readAuth() } : { ok: false, error: "還沒存金鑰" };
    }
    return { ok: false, error: "不認得的動作" };
  }

  function saveTemplate(body) {
    const name = String(body.name ?? "").trim().slice(0, 40);
    const goal = String(body.goal ?? "").replace(/\r\n/g, "\n").trim();
    if (!name || !goal) return { ok: false, error: "範本要有名字和目標" };
    if (goal.length > MAX_GOAL) return { ok: false, error: "目標太長了" };
    const list = myTemplates().filter((t) => t.name !== name);
    if (list.length >= 50) return { ok: false, error: "範本太多了（最多 50 個），請先在 templates.json 刪掉一些" };
    const ai = (x) => (["claude", "codex", "gemini"].includes(x) ? x : undefined);
    list.push({ name, goal, rounds: Math.min(10, Math.max(1, Number.parseInt(body.rounds, 10) || 3)), swap: Boolean(body.swap), lead: ai(body.lead), coder: ai(body.coder) });
    try {
      writeJson("templates.json", { templates: list });
    } catch (err) {
      return { ok: false, error: `存不進 templates.json：${err.message}` };
    }
    return { ok: true, templates: readTemplates() };
  }

  const server = http.createServer((req, res) => {
    // 一個請求出錯只回錯誤訊息，啟動頁和正在跑的任務都不能跟著掛掉
    const fail = (err) => {
      try {
        if (!res.headersSent) res.writeHead(500, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
        res.end(JSON.stringify({ ok: false, error: "啟動頁內部錯誤：" + String(err?.message ?? err).slice(0, 200) }));
      } catch {}
    };
    req.__fail = fail;
    try {
      const r = handle(req, res);
      if (r && typeof r.catch === "function") r.catch(fail);
    } catch (err) {
      fail(err);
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
        "x-frame-options": "DENY",
        "referrer-policy": "no-referrer",
        "content-security-policy": "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'", // logo、分頁圖示、圖示都是內嵌的 data: 圖片，要放行
      });
      res.end(body);
    };
    const json = (code, obj) => send(code, "application/json; charset=utf-8", JSON.stringify(obj));
    if (!okHost(req.headers.host)) return send(403, "text/plain; charset=utf-8", "只接受本機連線");
    if (serveFont(req, res)) return;
    if (!okToken(url.searchParams.get("t"))) return send(403, "text/plain; charset=utf-8", "需要通行碼：請用終端機上印出的完整網址打開。");
    if (req.method === "GET" && url.pathname === "/") return send(200, "text/html; charset=utf-8", PAGE.replace("<!--SOLANG-->", "<script>window.__LANG__=" + JSON.stringify(savedLang()) + "</script>").replace("<!--SOSOUND-->", soundScript()));
    if (req.method === "GET" && url.pathname === "/api/info") {
      return json(200, { baseDir, templates: readTemplates(), templatesFile: myTemplatesFile, prefs: readFormPrefs(), auth: readAuth(), keyBackend: backendName(), settingsHome: settingsHome(), job: jobInfo(), ws: lastRunInfo(url.searchParams.get("w") ?? "workspace") });
    }
    if (req.method === "GET" && url.pathname === "/api/agents") {
      return json(200, { agents: agentList() });
    }
    if (req.method === "GET" && url.pathname === "/api/models") {
      const toolDir = path.dirname(collabPath);
      const set = loadModelSettings(toolDir);
      return codexModels({ bin: bins.codex, toolDir, refresh: url.searchParams.get("refresh") === "1" }).then((cx) => {
        const codexList = cx.list.map(({ id, label, note }) => ({ id, label, note }));
        const subs = (agent, list) => Object.fromEntries(["", ...list.map((m) => m.id)].map((id) => [id, subModelFor({ lead: id, sub: "", list, families: set[agent].families, subWhenDefault: set[agent].subWhenDefault })]));
        json(200, {
          claude: { list: set.claude.list, subs: subs("claude", set.claude.list), families: set.claude.families, subWhenDefault: set.claude.subWhenDefault },
          codex: { list: codexList, from: cx.from, subs: subs("codex", codexList), families: set.codex.families, subWhenDefault: set.codex.subWhenDefault },
          gemini: { list: set.gemini.list, subs: subs("gemini", set.gemini.list), families: set.gemini.families, subWhenDefault: set.gemini.subWhenDefault },
          settingsFile: userModelsFile(),
        });
      }, (e) => json(500, { ok: false, error: String(e) }));
    }
    if (req.method === "GET" && url.pathname === "/api/wsprefs") {
      const ws = resolveWs(url.searchParams.get("w") || "workspace");
      const rd = (f) => { try { return existsSync(f) ? readFileSync(f, "utf8").slice(0, MAX_DOC) : ""; } catch { return ""; } };
      const rdPrd = (f) => { try { return existsSync(f) ? readFileSync(f, "utf8").slice(0, MAX_PRD) : ""; } catch { return ""; } };
      return json(200, { ...readPrefs(ws), project: rd(path.join(ws, ".collab", "PROJECT.md")), imported: rd(path.join(ws, ".collab", "IMPORTED.md")), prd: rdPrd(path.join(ws, ".collab", "PRD.md")), hasSpec: existsSync(path.join(ws, "SPEC.md")) });
    }
    if (req.method === "GET" && url.pathname === "/api/newws") {
      // 開新專案：建議一個還沒用過的資料夾名稱（workspace-2、workspace-3…）
      const used = new Set(listRecent().map((x) => path.resolve(x.path)));
      for (let i = 2; i < 1000; i++) {
        const name = `workspace-${i}`;
        const full = resolveWs(name);
        if (!existsSync(full) && !used.has(path.resolve(full))) return json(200, { name, path: full });
      }
      return json(200, { name: `workspace-${Date.now().toString(36)}` });
    }
    if (req.method === "GET" && url.pathname === "/api/recent") return json(200, { recent: listRecent(), baseDir, home: os.homedir() });
    if (req.method === "GET" && url.pathname === "/api/dirs") return json(200, listDirs(url.searchParams.get("path") || os.homedir()));
    if (req.method === "GET" && url.pathname === "/api/wscheck") {
      const ws = resolveWs(url.searchParams.get("w") || "workspace");
      const items = [];
      try { checkWorkspace(ws, (level, title, detail, fix) => items.push({ level, title, detail, fix })); } catch (e) { items.push({ level: "warn", title: "檢查不了", detail: String(e.message ?? e) }); }
      return json(200, { workspace: ws, items });
    }
    if (req.method === "GET" && url.pathname === "/api/accounts") {
      const a = normAgent(url.searchParams.get("agent"));
      const n = url.searchParams.get("name");
      return accountsInfo(a, a && n ? n : null).then((info) => json(200, info), (e) => json(500, { ok: false, error: String(e) }));
    }
    if (req.method === "POST" && url.pathname === "/api/pickdir") {
      if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return json(415, { ok: false, error: "格式不對" });
      return readJson(req, async (err, body) => {
        if (err) return json(400, { ok: false, error: err });
        const start = typeof body.start === "string" && body.start.length < 500 ? resolveWs(body.start) : baseDir;
        console.log(color("\x1b[2m", "📁 打開選資料夾的視窗…"));
        return json(200, await pickFolderNative(start));
      });
    }
    // 上傳的 docx、pdf、pptx、html：在這台電腦上轉成文字（不會上傳到任何地方）
    if (req.method === "POST" && url.pathname === "/api/extract") {
      if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return json(415, { ok: false, error: "格式不對" });
      return readJson(req, (err, body) => {
        if (err) return json(400, { ok: false, error: err === "內容太長" ? `檔案太大了（最多 ${MAX_UPLOAD / 1024 / 1024} MB）` : err });
        const name = String(body.name ?? "").slice(0, 200);
        const data = typeof body.data === "string" ? body.data : "";
        if (!data || !/^[A-Za-z0-9+/=\s]+$/.test(data.slice(0, 2000))) return json(400, { ok: false, error: "檔案內容不對" });
        const buf = Buffer.from(data, "base64");
        if (buf.length > MAX_UPLOAD) return json(400, { ok: false, error: `檔案太大了（最多 ${MAX_UPLOAD / 1024 / 1024} MB）` });
        const out = extractText(buf, name);
        if (out.ok && out.text.length > MAX_PRD) {
          out.text = out.text.slice(0, MAX_PRD);
          out.warn = (out.warn ? out.warn + "；" : "") + `文字太長，只留前 ${MAX_PRD} 字`;
        }
        console.log(color("\x1b[2m", `📄 讀了 ${name || "上傳的檔案"}：${out.ok ? out.text.length + " 字" : out.error}`));
        return json(out.ok ? 200 : 400, out);
      }, Math.ceil(MAX_UPLOAD * 4 / 3) + 4096);
    }
    if (req.method === "POST" && url.pathname === "/api/stop") {
      if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return json(415, { ok: false, error: "格式不對" });
      console.log(color("\x1b[31m", "■ 啟動頁按了停止：正在關掉目前的任務和兩位 AI…"));
      return stopJob().then((out) => json(out.ok ? 200 : 400, out));
    }
    if (req.method === "POST" && url.pathname === "/api/sound") {
      if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return json(415, { ok: false, error: "格式不對" });
      return readJson(req, (err, body) => {
        if (err) return json(400, { ok: false, error: err });
        const out = saveSound(body);
        return json(out.ok ? 200 : 400, out);
      });
    }
    if (req.method === "POST" && url.pathname === "/api/lang") {
      if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return json(415, { ok: false, error: "格式不對" });
      return readJson(req, (err, body) => (err ? json(400, { ok: false, error: err }) : json(200, saveLang(body.lang))));
    }
    if (req.method === "POST" && ["/api/doctor", "/api/start", "/api/template", "/api/account", "/api/agent", "/api/key"].includes(url.pathname)) {
      if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return json(415, { ok: false, error: "格式不對" });
      return readJson(req, async (err, body) => {
        if (err) return json(400, { ok: false, error: err });
        if (url.pathname === "/api/doctor") return json(200, await runDoctor(body.workspace));
        if (url.pathname === "/api/account") {
          const out = await accountAction(body);
          return json(out.ok ? 200 : 400, out);
        }
        if (url.pathname === "/api/agent") {
          const out = agentAction(body);
          return json(out.ok ? 200 : 400, out);
        }
        if (url.pathname === "/api/key") {
          const out = await keyAction(body);
          return json(out.ok ? 200 : 400, out);
        }
        if (url.pathname === "/api/template") {
          const out = saveTemplate(body);
          return json(out.ok ? 200 : 400, out);
        }
        const out = await startJob(body);
        return json(out.ok ? 200 : 400, out);
      });
    }
    send(404, "text/plain; charset=utf-8", "not found");
  }

  /** 停止正在跑的任務：先留 STOP 檔讓它自己收好（會關掉所有 AI），等不到再整組強制關掉 */
  async function stopJob(waitMs = 15000) {
    const j = job;
    if (!j || j.exitCode !== undefined) return { ok: false, error: "現在沒有任務在跑" };
    try {
      mkdirSync(path.join(j.workspace, ".collab"), { recursive: true });
      writeFileSync(path.join(j.workspace, ".collab", "STOP"), "stop\n", "utf8");
    } catch {}
    if (process.platform !== "win32") {
      try {
        j.child.kill("SIGINT");
      } catch {}
    }
    const closed = await new Promise((resolve) => {
      if (j.exitCode !== undefined) return resolve(true);
      const t = setTimeout(() => resolve(false), waitMs);
      j.child.once("close", () => {
        clearTimeout(t);
        resolve(true);
      });
    });
    if (!closed) await new ProcTree(j.child, { intervalMs: 0 }).kill().catch(() => {});
    return { ok: true, forced: !closed };
  }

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
  console.log(color("\x1b[1m", "\nSoCollab 啟動頁"));
  console.log(color("\x1b[1m", `啟動頁：${pageUrl}`));
  console.log(color("\x1b[2m", "在瀏覽器選範本、填目標，按「開始」。這個視窗要開著；按 Ctrl+C 關掉（正在跑的任務也會緊急停止）。"));
  if (!noOpen && process.stdout.isTTY) openBrowser(pageUrl);

  return new Promise((resolve) => {
    let sigints = 0;
    process.on("SIGINT", () => {
      sigints++;
      const running = job && job.exitCode === undefined;
      if (running && sigints === 1) {
        // 不直接關子程式（Windows 上那樣會留下還在跑的 AI）：先請它自己停，等不到再整組關
        console.log(color("\x1b[33m", "\n正在停止目前的任務…（再按一次 Ctrl+C 立刻關掉）"));
        stopJob().then(() => {
          server.close();
          resolve(130);
        });
        return;
      }
      if (running) new ProcTree(job.child, { intervalMs: 0 }).kill().catch(() => {});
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

function readJson(req, cb, max = 400000) {
  let body = "";
  let tooBig = false;
  req.setEncoding("utf8");
  req.on("data", (d) => {
    if (tooBig) return;
    body += d;
    if (body.length > max) {
      tooBig = true;
      body = "";
    }
  });
  req.on("error", () => {});
  req.on("end", () => {
    if (tooBig) return cb("內容太長");
    let v;
    try {
      v = body ? JSON.parse(body) : {};
    } catch {
      return cb("格式不對");
    }
    // 處理時出錯（包括 async 的）交給伺服器回 500，不要變成沒人接的錯誤讓程式整個關掉
    try {
      const r = cb(null, v && typeof v === "object" && !Array.isArray(v) ? v : {});
      if (r && typeof r.catch === "function") r.catch((e) => req.__fail?.(e));
    } catch (e) {
      req.__fail?.(e);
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
<title>SoCollab 啟動頁</title>
<link rel="icon" href="${MARK_ICON}">
<!--SOLANG--><!--SOSOUND--><script>${THEME_BOOT_JS}</script><script>${FETCH_GUARD_JS}</script><script>${i18nScript(null)}</script>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-size: 15px; line-height: 1.55; }
${THEME_CSS}
${SFX_CSS}
  .wrap { max-width: 920px; margin: 0 auto; padding: 18px 18px 70px; }
  .tools { display: flex; align-items: center; justify-content: flex-end; gap: 10px; }
  .tools .sp { flex: 1; }
  .brandlogo { display: inline-flex; align-items: center; }
  .brandlogo .logo { display: block; height: 30px; width: auto; filter: drop-shadow(0 0 14px color-mix(in oklab, var(--accent) 35%, transparent)); }
  .intro .brandlogo .logo { animation: fadeUp .7s .15s ease both; }
  .tbtn { font: inherit; font-size: 12px; padding: 4px 12px; border-radius: 999px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--surface) 80%, transparent); color: var(--ink); cursor: pointer; }
  .tbtn.on { background: var(--codex-hi); color: var(--on-bright); border-color: var(--codex-hi); }

  /* 開場：兩個標誌面對面，中間一道光束 */
  .hero { display: grid; grid-template-columns: 144px 1fr 144px; align-items: center; gap: 10px; margin: 6px 0 10px; }
  .hero .side { width: 144px; height: 144px; }
  .hero .mid { text-align: center; min-width: 0; }
  .hero h1 { font-size: 44px; line-height: 1.1; margin: 0; }
  .hero .sub { color: var(--muted); margin: 8px auto 0; max-width: 34em; }
  .hero .beam { height: 54px; margin-top: 4px; }
  .hero .side.claude { animation: floatA 6s ease-in-out infinite; }
  .hero .side.codex { animation: floatA 6s ease-in-out -3s infinite; }
  .hero .mid-star { width: 64px; height: 64px; margin: 0 auto 2px; animation: floatA 5s steps(4, end) -1.5s infinite; }
  .hero .mid-star > svg { width: 100%; height: 100%; }
  .brand .c3 { color: var(--gemini); text-shadow: 0 0 18px color-mix(in oklab, var(--accent) 50%, transparent); }
  @keyframes floatA { 50% { transform: translateY(-6px); } }
  .hero .side.claude, .hero .side.codex { animation-timing-function: steps(4, end); }
  .hero.go .side { animation-duration: 1.2s; }
  .intro .hero .side.claude { animation: enterL .9s cubic-bezier(.2,.9,.2,1) both, floatA 6s ease-in-out .9s infinite; }
  .intro .hero .side.codex { animation: enterR .9s cubic-bezier(.2,.9,.2,1) both, floatA 6s ease-in-out -2.1s infinite; }
  .intro .hero .mid { animation: fadeUp .8s .35s ease both; }
  @keyframes enterL { from { opacity: 0; transform: translateX(-60px) scale(.7) rotate(-30deg); } }
  @keyframes enterR { from { opacity: 0; transform: translateX(60px) scale(.7) rotate(30deg); } }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } }

  .card { position: relative; background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 18px 20px; margin: 14px 0; -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
  .card h2 { font-family: ${FONT_DISPLAY}; font-size: 19px; font-weight: 600; letter-spacing: .02em; margin: 0 0 12px; display: flex; align-items: center; gap: 10px; }
  .card h2 .n { font-size: 13px; width: 24px; height: 24px; display: inline-grid; place-items: center; border-radius: 7px; border: 1px solid var(--line2); color: var(--codex-hi); }
  .field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .field > span { font-weight: 600; font-size: 14px; }
  .hint { color: var(--muted); font-size: 13px; font-weight: 400; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .grid3 { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 14px; }
  .modelnote { font-size: 12px; color: var(--muted); line-height: 1.6; padding-top: 4px; }
  .modelnote button { font: inherit; font-size: 12px; padding: 2px 8px; margin-left: 4px; }
  .gap { height: 14px; }
  textarea, input[type=text] { width: 100%; font: inherit; color: var(--ink); padding: 9px 12px; border-radius: 10px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--bg) 60%, transparent); transition: border-color .2s, box-shadow .2s; }
  textarea:focus, input[type=text]:focus { outline: none; border-color: var(--codex-hi); box-shadow: 0 0 0 3px color-mix(in oklab, var(--info) 16%, transparent); }
  textarea { min-height: 104px; resize: vertical; }
  input[type=text].mono, .mono { font-family: ${FONT_MONO}; font-size: 13px; }
  .btn.danger { border-color: color-mix(in oklab, var(--danger) 70%, transparent); color: var(--danger); background: color-mix(in oklab, var(--danger) 10%, transparent); }
  .btn.danger:hover { background: color-mix(in oklab, var(--danger) 22%, transparent); }
  .sel.danger select { border-color: color-mix(in oklab, var(--danger) 70%, transparent); color: var(--danger); }
  .sel.danger::after { border-color: var(--bad); }
  .warnline { color: var(--danger); font-size: 13px; }
  .field > label { font-weight: 600; font-size: 14px; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; } @media (max-width: 760px) { .grid2 { grid-template-columns: 1fr; } }
  .grid1 { display: grid; grid-template-columns: 1fr; gap: 14px; }
  /* 進階設定：平常收起來，摘要一行就看得到現在怎麼設 */
  details.more.adv { margin-top: 16px; padding: 0; }
  details.more.adv > summary { list-style: none; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; padding: 12px 14px; border-radius: 12px; }
  details.more.adv > summary::-webkit-details-marker { display: none; }
  details.more.adv > summary::before { content: "▸"; color: var(--muted); transition: transform .2s; display: inline-block; }
  details.more.adv[open] > summary::before { transform: rotate(90deg); }
  details.more.adv > summary b { color: var(--ink); font-weight: 600; }
  details.more.adv > summary:hover { background: color-mix(in oklab, var(--accent) 5%, transparent); }
  details.more.adv > *:not(summary) { margin: 0 14px; }
  details.more.adv[open] { padding-bottom: 14px; }
  .adv-sum { flex-basis: 100%; display: flex; flex-wrap: wrap; gap: 4px 8px; font-size: 13px; color: var(--muted); padding-left: 16px; }
  .adv-sum i { font-style: normal; opacity: .5; }
  .adv-sum .w { color: var(--review); }
  /* 開始列：一直留在畫面下方；列出開始前還差什麼，點一下就帶你過去 */
  .dock { position: sticky; bottom: 10px; z-index: 6; margin-top: 18px; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px 16px;
    padding: 10px 12px 10px 16px; border-radius: 16px; border: 1px solid color-mix(in oklab, var(--accent) 20%, transparent); background: color-mix(in oklab, var(--bg) 82%, transparent); backdrop-filter: blur(16px) saturate(140%); -webkit-backdrop-filter: blur(16px) saturate(140%);
    box-shadow: 0 18px 40px -18px color-mix(in oklab, var(--shadow-color) 80%, transparent), inset 0 1px 0 color-mix(in oklab, var(--fg) 6%, transparent); }
  .dock .btns { margin-top: 0; flex-wrap: nowrap; }
  .dock .btn.go { padding: 10px 30px; font-size: 18px; }
  .dock .btn:not(.go) { padding: 9px 14px; font-size: 14px; }
  .ready { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; line-height: 1.4; }
  .ready li { display: flex; align-items: center; gap: 6px; color: var(--muted); }
  .ready li.ok { color: var(--ok); }
  .ready li.no { color: var(--review); }
  .ready .mk { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; font-size: 11px; font-weight: 700; background: color-mix(in oklab, var(--fg) 6%, transparent); }
  .ready li.ok .mk { background: color-mix(in oklab, var(--success) 14%, transparent); }
  .ready li.no .mk { background: color-mix(in oklab, var(--warning) 16%, transparent); }
  .ready .mk-go { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; border-radius: 8px; padding: 2px 4px; text-decoration: underline dotted; text-underline-offset: 3px; }
  .ready .mk-go:hover { background: color-mix(in oklab, var(--fg) 5%, transparent); }
  .ready .mk-go:focus-visible { outline: 2px solid color-mix(in oklab, var(--codex) 70%, transparent); outline-offset: 2px; }
  .dock:not(.allok) .btn.go { filter: saturate(.75); }
  .flash { animation: flashRing 1.2s ease-out 1; }
  @keyframes flashRing { 0% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--codex) 70%, transparent); } 100% { box-shadow: 0 0 0 14px transparent; } }
  @media (max-width: 760px) { .dock { bottom: 6px; grid-template-columns: 1fr; } .dock .btns { width: 100%; } .dock .btn.go { flex: 1; } }
  body.still .flash { animation: none; }
  details.more { margin-top: 12px; border: 1px solid var(--line2); border-radius: 12px; padding: 8px 12px; background: color-mix(in oklab, var(--bg) 35%, transparent); }
  details.more summary { cursor: pointer; color: var(--muted); }
  details.more .field { margin-top: 10px; }
  #imp-file { margin-top: 6px; font-size: 13px; color: var(--muted); }
${MD_CSS}
  /* PRD：貼上或上傳需求文件 */
  .prd { margin-top: 14px; border: 1px solid var(--line2); border-radius: 14px; padding: 12px 14px; background: linear-gradient(135deg, color-mix(in oklab, var(--info) 6%, transparent), color-mix(in oklab, var(--accent) 5%, transparent)); }
  .prd.has { border-color: color-mix(in srgb, var(--codex-hi) 60%, transparent); box-shadow: 0 0 18px -8px var(--codex-hi); }
  .prd-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .prd-head b { font-size: 15px; }
  .prd-head .sp { flex: 1; }
  .prd-drop { margin-top: 8px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 10px 12px; border: 1.5px dashed var(--line2); border-radius: 12px; color: var(--muted); font-size: 13px; transition: border-color .2s, background .2s; }
  .prd-drop.over { border-color: var(--codex-hi); background: color-mix(in oklab, var(--info) 8%, transparent); color: var(--ink); }
  .prd-drop label.btn { cursor: pointer; }
  .prd-drop input[type=file] { display: none; }
  #prd { min-height: 150px; margin-top: 8px; font-family: ${FONT_MONO}; font-size: 13px; }
  .prd-view { margin-top: 8px; max-height: 460px; overflow: auto; padding: 12px 16px; border-radius: 10px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--bg) 55%, transparent); }
  .prd-info { margin-top: 6px; font-size: 13px; color: var(--muted); }
  .prd-info.warn { color: var(--review); }
  .wsrow { display: flex; gap: 8px; } .wsrow input { flex: 1; min-width: 0; } .wsrow .btn { white-space: nowrap; }
  .wscheck { list-style: none; margin: 0; padding: 0; font-size: 13px; color: var(--muted); }
  .wscheck li::before { content: "✔ "; color: var(--ok); } .wscheck li.warn::before { content: ""; display: inline-block; width: 1em; height: 1em; margin-right: .3em; vertical-align: -.15em; background-color: var(--review); -webkit-mask: var(--ico-triangle-alert) center/contain no-repeat; mask: var(--ico-triangle-alert) center/contain no-repeat; } .wscheck li.bad::before { content: "✖ "; color: var(--bad); }
  .wscheck li.bad { color: var(--danger); }
  .dirbox { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; background: color-mix(in oklab, var(--bg) 70%, transparent); }
  .dirbox[hidden] { display: none; }
  .dirbox .in { width: min(560px, 94vw); max-height: 80vh; display: flex; flex-direction: column; gap: 10px; background: var(--card); border: 1px solid var(--line2); border-radius: 16px; padding: 16px; }
  .dirbox .cur { font-family: ${FONT_MONO}; font-size: 13px; word-break: break-all; color: var(--codex-hi); }
  .dirbox ul { list-style: none; margin: 0; padding: 0; overflow: auto; flex: 1; border: 1px solid var(--line); border-radius: 10px; }
  .dirbox li button { width: 100%; text-align: left; font: inherit; font-size: 14px; color: var(--ink); background: none; border: 0; border-bottom: 1px solid var(--line); padding: 7px 12px; cursor: pointer; }
  .dirbox li button:hover { background: color-mix(in oklab, var(--info) 8%, transparent); }

  /* 帳號 */
  .accts { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; }
  .acc { border: 1px solid var(--line); border-radius: 14px; padding: 14px; background: color-mix(in oklab, var(--bg) 40%, transparent); display: flex; flex-direction: column; gap: 10px; transition: border-color .3s, box-shadow .3s; }
  .acc.claude { border-top: 2px solid var(--claude); }
  .acc.codex { border-top: 2px solid var(--codex); }
  .acc.gemini { border-top: 2px solid var(--gemini); }
  .acc .who { display: flex; align-items: center; gap: 10px; font-family: ${FONT_DISPLAY}; font-size: 18px; font-weight: 600; }
  .acc .who .mini { width: 34px; height: 34px; }
  .acc.claude .who { color: var(--claude); } .acc.codex .who { color: var(--codex); } .acc.gemini .who { color: var(--gemini); }
  .acc .st { font-size: 14px; min-height: 1.5em; display: flex; gap: 8px; align-items: baseline; }
  .acc .st .led { flex: 0 0 auto; width: 9px; height: 9px; border-radius: 50%; background: var(--muted); align-self: center; }
  .acc .st.ok .led { background: var(--ok); box-shadow: 0 0 10px var(--ok); }
  .acc .st.no .led { background: var(--review); box-shadow: 0 0 10px var(--review); }
  .acc .st.wait .led { background: var(--codex-hi); animation: blinkLed 1s steps(2) infinite; }
  .acc .st .t { word-break: break-all; }
  .acc .st.miss .led { background: var(--bad); box-shadow: 0 0 10px var(--bad); }
  .acc .fix { font-size: 13px; line-height: 1.6; color: var(--muted); border-left: 2px solid var(--review); padding: 4px 0 4px 10px; }
  .acc .fix b { color: var(--text); font-weight: 600; }
  .acc .fix code { display: block; font-family: ${FONT_MONO}; color: var(--codex-hi); background: color-mix(in oklab, var(--fg) 4%, transparent); border-radius: 6px; padding: 3px 8px; margin: 3px 0; word-break: break-all; user-select: all; }
  #acc-cmd.err { border-color: var(--review); }
  @keyframes blinkLed { 50% { opacity: .2; } }
  .acc .row { display: flex; gap: 8px; flex-wrap: wrap; }
  .acc.flash { box-shadow: 0 0 0 2px var(--ok), 0 0 30px -4px var(--ok); }

  /* 按鈕 */
  .btns { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-top: 18px; }
  .btn { position: relative; overflow: hidden; font: inherit; font-weight: 600; padding: 9px 16px; border-radius: 11px; border: 1px solid var(--line2); background: color-mix(in oklab, var(--surface) 85%, transparent); color: var(--ink); cursor: pointer; transition: transform .12s, box-shadow .2s, border-color .2s; }
  .btn:not(:disabled):hover { border-color: var(--accent); box-shadow: 0 4px 18px -6px color-mix(in oklab, var(--info) 45%, transparent); transform: translateY(-1px); }
  .btn:not(:disabled):active { transform: scale(.96); }
  .btn.sm { padding: 6px 12px; font-size: 14px; }
  .btn.bad { color: var(--danger); }
  .btn:disabled { opacity: .45; cursor: default; }
  .btn.go { font-family: ${FONT_DISPLAY}; font-size: 19px; letter-spacing: .04em; padding: 13px 34px; border: 0; color: var(--on-accent);
    background: linear-gradient(100deg, var(--claude), var(--danger) 48%, var(--accent)); background-size: 180% 100%;
    box-shadow: 0 10px 34px -10px color-mix(in oklab, var(--accent) 80%, transparent), inset 0 1px 0 color-mix(in oklab, var(--fg) 25%, transparent); animation: goShift 5s ease-in-out infinite alternate; }
  .btn.go:not(:disabled):hover { box-shadow: 0 14px 40px -8px var(--accent), inset 0 1px 0 color-mix(in oklab, var(--fg) 30%, transparent); transform: translateY(-2px); }
  .btn.go::after { content: ""; position: absolute; top: 0; bottom: 0; width: 40%; left: -60%; background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--fg) 35%, transparent), transparent); transform: skewX(-20deg); animation: shine 3.2s ease-in-out infinite; }
  @keyframes goShift { to { background-position: 100% 0; } }
  @keyframes shine { 60%, 100% { left: 130%; } }
  .ripple { position: absolute; border-radius: 50%; pointer-events: none; background: currentColor; opacity: .3; transform: scale(0); animation: ripple .6s ease-out forwards; }
  @keyframes ripple { to { transform: scale(2.6); opacity: 0; } }

  .msg { min-height: 1.4em; margin-top: 10px; font-size: 14px; }
  .msg.err { color: var(--bad); } .msg.ok { color: var(--ok); }
  pre { margin: 10px 0 0; padding: 12px 14px; white-space: pre-wrap; word-break: break-word; font: 13px/1.6 ${FONT_MONO}; background: color-mix(in oklab, var(--bg) 65%, transparent); border: 1px solid var(--line); border-radius: 12px; max-height: 380px; overflow: auto; }
  .card.resume { border-color: color-mix(in oklab, var(--warning) 60%, transparent); box-shadow: 0 0 0 1px color-mix(in oklab, var(--warning) 20%, transparent), 0 10px 40px -16px color-mix(in oklab, var(--warning) 50%, transparent); }
  .card.job { border-color: color-mix(in oklab, var(--info) 50%, transparent); }
  .job a { color: var(--codex-hi); font-weight: 700; }
  details summary { cursor: pointer; font-weight: 600; }
  .toasts { position: fixed; right: 16px; bottom: 16px; display: flex; flex-direction: column; gap: 8px; z-index: 40; width: min(340px, calc(100vw - 32px)); pointer-events: none; }
  .toast { background: var(--card-solid); border: 1px solid var(--line2); border-left: 4px solid var(--codex-hi); border-radius: 12px; padding: 10px 14px; box-shadow: 0 10px 30px color-mix(in oklab, var(--shadow-color) 40%, transparent); font-size: 14px; animation: toastin .4s cubic-bezier(.2,1.3,.4,1); }
  .toast.ok { border-left-color: var(--ok); } .toast.bad { border-left-color: var(--bad); }
  .toast.out { animation: toastout .3s ease forwards; }
  @keyframes toastin { from { opacity: 0; transform: translateX(40px) scale(.95); } }
  @keyframes toastout { to { opacity: 0; transform: translateX(40px); } }
  .reveal { animation: fadeUp .6s ease both; animation-delay: calc(var(--i, 0) * 90ms + .5s); }

  /* ── 依選項出現／消失的控制項：淡入＋往下滑，消失時縮回去 ── */
  .adapt.show { animation: adaptIn .36s cubic-bezier(.2, .9, .3, 1.15) both; }
  .adapt.leave { animation: adaptOut .22s ease-in forwards; pointer-events: none; }
  @keyframes adaptIn { from { opacity: 0; transform: translateY(-8px) scale(.97); filter: blur(2px); } }
  @keyframes adaptOut { to { opacity: 0; transform: translateY(-6px) scale(.97); } }
  .accts.one { grid-template-columns: 1fr; }

  /* 主代理：兩個小角色，選了誰就換成誰 */
  .duo { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); margin-top: 2px; }
  .duo > span:not(.duo-arrow) { width: 30px; height: 30px; display: inline-block; }
  .duo > span > * { width: 100%; height: 100%; }
  .duo i { font-style: normal; }
  .duo-arrow { color: var(--codex-hi); }
  .duo .pop { animation: duoPop .5s cubic-bezier(.3, 1.7, .5, 1); }
  @keyframes duoPop { 0% { transform: scale(.2) rotate(-25deg); opacity: 0; } 100% { transform: none; opacity: 1; } }

  /* 子代理：每個主代理一個計數器，加一個就彈出一個迷你分身 */
  .pool { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
  .pod { position: relative; border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px; background: color-mix(in oklab, var(--bg) 40%, transparent); display: flex; flex-direction: column; gap: 8px; transition: border-color .25s, box-shadow .25s; }
  .pod.claude { border-top: 2px solid var(--claude); } .pod.codex { border-top: 2px solid var(--codex); } .pod.gemini { border-top: 2px solid var(--gemini); }
  .pod.on.claude { box-shadow: 0 0 22px -10px var(--claude); } .pod.on.codex { box-shadow: 0 0 22px -10px var(--codex); } .pod.on.gemini { box-shadow: 0 0 22px -10px var(--gemini); }
  .roles { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; }
  .sel.gemini select { border-color: color-mix(in srgb, var(--gemini) 45%, var(--line2)); }
  .pod[hidden] { display: none; }
  .pod-head { display: flex; align-items: center; gap: 8px; }
  .pod-head .mini { width: 30px; height: 30px; }
  .pod-head .pod-sub { color: var(--muted); font-size: 12px; }
  .stepper { display: inline-flex; align-items: center; gap: 0; align-self: flex-start; border: 1px solid var(--line2); border-radius: 12px; overflow: hidden; background: color-mix(in oklab, var(--bg) 60%, transparent); }
  .stp { font: inherit; font-size: 18px; width: 38px; height: 36px; border: 0; background: transparent; color: var(--ink); cursor: pointer; transition: background .15s, transform .1s; }
  .stp:hover:not(:disabled) { background: color-mix(in oklab, var(--info) 12%, transparent); }
  .stp:active:not(:disabled) { transform: scale(.88); }
  .stp:disabled { opacity: .3; cursor: default; }
  .stepper output { min-width: 40px; text-align: center; font: 700 18px/36px ${FONT_MONO}; border-left: 1px solid var(--line2); border-right: 1px solid var(--line2); display: inline-block; }
  .stepper output.up { animation: rollUp .28s cubic-bezier(.2, .9, .3, 1.3); }
  .stepper output.down { animation: rollDown .28s cubic-bezier(.2, .9, .3, 1.3); }
  @keyframes rollUp { from { transform: translateY(12px); opacity: 0; } }
  @keyframes rollDown { from { transform: translateY(-12px); opacity: 0; } }
  .kids { display: flex; flex-wrap: wrap; gap: 4px; min-height: 26px; }
  .kids .k { width: 24px; height: 24px; display: inline-block; animation: kidPop .45s cubic-bezier(.3, 1.8, .5, 1) both; animation-delay: calc(var(--k, 0) * 40ms); }
  .kids .k > * { width: 100%; height: 100%; }
  .kids .k.bye { animation: kidBye .25s ease-in forwards; }
  @keyframes kidPop { 0% { transform: translate(-14px, 10px) scale(.1); opacity: 0; } 70% { transform: scale(1.18); opacity: 1; } 100% { transform: none; } }
  @keyframes kidBye { to { transform: translate(-14px, 10px) scale(.1); opacity: 0; } }
  .pool-sum { grid-column: 1 / -1; font-size: 13px; color: var(--muted); }
  .pool-sum b { color: var(--ink); }
  .pool-sum.full { color: var(--review); }
  .pod.shake { animation: podShake .35s; }
  @keyframes podShake { 20%, 60% { transform: translateX(-4px); } 40%, 80% { transform: translateX(4px); } }

  /* 讀取中的骨架 */
  .skel { display: block; height: 10px; margin: 6px 0; border-radius: 6px; background: linear-gradient(90deg, color-mix(in oklab, var(--fg) 5%, transparent) 25%, color-mix(in oklab, var(--fg) 14%, transparent) 50%, color-mix(in oklab, var(--fg) 5%, transparent) 75%); background-size: 200% 100%; animation: skel 1.2s linear infinite; }
  .skel.w60 { width: 60%; }
  @keyframes skel { from { background-position: 100% 0; } to { background-position: -100% 0; } }
  .acc .st .t:empty::before, .acc .st.loading .t::before { content: ""; }

  /* PRD：直接開工時收起來，點一下展開 */
  .prd.fold .prd-drop, .prd.fold #prd, .prd.fold .prd-view, .prd.fold .prd-info, .prd.fold .seg, .prd.fold .prd-head .hint { display: none; }
  .prd.fold { padding: 8px 14px; background: color-mix(in oklab, var(--bg) 30%, transparent); }
  .prd .prd-open { display: none; }
  .prd.fold .prd-open { display: inline-flex; }
  .prd.unfold { animation: adaptIn .38s cubic-bezier(.2, .9, .3, 1.1) both; }

  /* 開新專案：整張表單換新 */
  .fresh .card.reveal { animation: freshIn .55s cubic-bezier(.2, .9, .3, 1.1) both; animation-delay: calc(var(--i, 0) * 80ms); }
  @keyframes freshIn { from { opacity: 0; transform: translateY(14px) scale(.98); } }
  .newbanner { border-color: color-mix(in oklab, var(--success) 55%, transparent); box-shadow: 0 0 0 1px color-mix(in oklab, var(--success) 20%, transparent), 0 10px 40px -16px color-mix(in oklab, var(--success) 60%, transparent); }
  .newbanner h2 { color: var(--ok); }

  /* 卡片：滑鼠移過去微微浮起 */
  .card { transition: border-color .25s, box-shadow .25s, transform .25s; }
  .card:hover { border-color: var(--line2); box-shadow: 0 16px 46px -26px color-mix(in oklab, var(--info) 55%, transparent); }
  select { transition: border-color .2s, box-shadow .2s; }
  .field:focus-within > span:first-child { color: var(--codex-hi); transition: color .2s; }
  @media (max-width: 720px) { .pool { grid-template-columns: 1fr; } }

  @media (max-width: 720px) {
    .hero { grid-template-columns: 74px 1fr 74px; }
    .hero .side { width: 72px; height: 72px; }
    .hero h1 { font-size: 28px; }
    .hero .sub { font-size: 13px; }
    .grid2, .grid3, .accts { grid-template-columns: 1fr; }
  }
${HUD_CSS}
${TYPE_CSS}
  /* 上方按鈕列：窄螢幕自動換行，不會被切掉 */
  .wrap > .tools { flex-wrap: wrap; row-gap: 8px; }
  @media (max-width: 560px) { .wrap > .tools .sp { flex-basis: 100%; height: 0; } .wrap > .tools { justify-content: flex-start; } }
  /* 通知：貼在畫面最底部的一條，頁面底下留了空間，捲到最下面也不會壓到內容 */
  .toasts { left: 0; right: 0; bottom: 0; width: auto; padding: 8px 16px calc(8px + env(safe-area-inset-bottom)); gap: 0; align-items: center; background: color-mix(in oklab, var(--bg) 86%, transparent); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); border-top: 1px solid var(--line2); z-index: 45; }
  .toasts:empty { display: none; }
  .toasts .toast { width: min(720px, 100%); text-align: center; box-shadow: none; padding: 7px 14px; font-size: var(--fs-sm); line-height: 1.4; border-radius: 10px; }
  .toasts .toast:not(:last-child) { display: none; }
  @keyframes toastin { from { opacity: 0; transform: translateY(8px); } }
  @keyframes toastout { to { opacity: 0; transform: translateY(8px); } }
  .wrap { padding-bottom: calc(var(--dock-h, 0px) + 70px); }
${POLISH_CSS}
${SKY_CSS}
${DESIGN_CSS}
${SMOOTH_CSS}
${CUSTOM_UI_CSS}
${AUTH_CSS}
${TOKENS_CSS}
</style>
</head>
<body class="intro">
${SKY_HTML}
<div class="wrap">
  <div class="tools"><a class="brandlogo" href="#" title="SoCollab">${logoImg("logo", 30)}</a><span class="sp"></span><button class="tbtn" id="lang-toggle" translate="no">🌐 English</button><button class="tbtn" id="theme-toggle" type="button" data-theme-toggle title="切換深色、淺色或跟系統">主題：跟系統</button><button class="tbtn" id="motion">動態：開</button>${SFX_HTML}</div>

  <section class="hero" id="hero">
    <div class="side claude">${EMBLEM_CLAUDE}</div>
    <div class="mid">
      <div class="mid-star">${EMBLEM_GEMINI}</div>
      <h1 class="brand"><span class="c1">So</span><span class="c2">Coll</span><span class="c3">ab</span></h1>
      <p class="sub">Claude、Codex、Gemini 一起工作：一位規劃和審查，一位動手寫，做到驗收通過為止。填好目標，按「開始」。</p>
      <div class="beam"><canvas id="beam"></canvas></div>
    </div>
    <div class="side codex">${EMBLEM_CODEX}</div>
  </section>

  <section class="card job" id="jobcard" hidden></section>
  <section class="card resume" id="resumecard" hidden></section>

  <section class="card reveal" style="--i:0">
    <h2><span class="n">1</span>要做什麼</h2>
    <div class="grid2">
      <label class="field"><span>範本 <span class="hint">選一個會幫你填好目標</span></span>
        <span class="sel block"><select id="tpl"><option value="">自己寫</option></select></span></label>
      <div class="field"><label for="ws">工作資料夾 <span class="hint" id="ws-hint"></span></label>
        <div class="wsrow">
          <input type="text" id="ws" value="workspace" spellcheck="false" class="mono">
          <button class="btn sm" id="ws-browse" type="button" title="用電腦的視窗選一個資料夾">📁 瀏覽…</button>
        </div>
        <span class="sel block"><select id="ws-recent" aria-label="最近用過的資料夾"><option value="">最近用過的資料夾…</option></select></span>
        <ul class="wscheck" id="ws-check"></ul>
      </div>
    </div>
    <div class="gap"></div>
    <label class="field"><span>目標 <span class="hint">越具體越好：要做什麼、做到什麼程度算完成</span></span>
      <textarea id="goal" maxlength="4000" placeholder="例如：用 HTML + JS 做一個待辦清單，資料存在 localStorage" data-en-placeholder="e.g. a to-do list in HTML + JS that saves to localStorage"></textarea></label>
    <div class="prd fold" id="prd-box">
      <div class="prd-head"><b>📄 PRD（需求文件，選填）</b><button class="btn sm prd-open" type="button" id="prd-open">＋ 放一份 PRD</button><span class="hint">放進來後，PM 會先讀完、整理成規格書和任務清單給你確認，你按「照規格書開發」才開工</span><span class="sp"></span>
        <span class="seg" role="group" aria-label="PRD 顯示方式"><button type="button" id="prd-edit" class="on">編輯</button><button type="button" id="prd-pretty">排版預覽</button></span>
        <button class="btn sm" type="button" id="prd-clear" hidden>清掉</button></div>
      <div class="prd-drop" id="prd-drop">
        <label class="btn sm" for="prd-file">選檔案…</label><input type="file" id="prd-file" accept=".md,.markdown,.txt,.mmd,.mermaid,.csv,.json,.html,.htm,.docx,.pptx,.pdf">
        <span>或把檔案拖到這裡：Markdown、文字檔、Word（.docx）、PDF、PowerPoint（.pptx）、網頁。檔案只在這台電腦上轉成文字。</span>
      </div>
      <textarea id="prd" maxlength="120000" placeholder="也可以直接貼上 PRD 的內容（Markdown 最好）" data-en-placeholder="Or paste the PRD here (Markdown works best)"></textarea>
      <div class="prd-view md-doc" id="prd-view" translate="no" hidden></div>
      <div class="prd-info" id="prd-info"></div>
    </div>
    <div class="gap"></div>
    <div class="grid2">
      <label class="field"><span>開發方式</span>
        <span class="sel block"><select id="devmode">
          <option value="direct">直接開工</option>
          <option value="spec">📝 規格書：PM 先問清楚，我確認後才開工</option>
        </select></span>
        <span class="hint" id="spec-note"></span></label>
      <label class="field"><span>做到一個段落時</span>
        <span class="sel block"><select id="closemode">
          <option value="ask">PM 白話說明，等我結案或交代下一步</option>
          <option value="auto">PM 說明後自動結案</option>
        </select></span></label>
      <label class="field"><span>學習模式 <span class="hint">開了以後，每一棒做完 PM 會用白話說明改了什麼、為什麼這樣做；儀表板也能隨時開關</span></span>
        <span class="sel block"><select id="learnmode">
          <option value="off">不用</option>
          <option value="on">📚 開：每一棒都白話解說（會多用一些額度）</option>
        </select></span></label>
      <label class="field"><span>AI 自己挑 skill <span class="hint">預設關閉，流程和原本一樣。打開後，規劃時每項任務配一份做法說明書；缺的會建議你安裝，你按了才裝。這個選擇會記住</span></span>
        <span class="sel block"><select id="skillmode">
          <option value="off">關閉（預設）</option>
          <option value="on">🧩 打開：讓 AI 挑 skill、建議安裝</option>
        </select></span></label>
      <label class="field"><span>品質守門（改 B 不壞 A） <span class="hint">預設關閉，流程和原本一樣。打開後，每一棒實作完自動跑專案的測試（沒過不能驗收）、標出改到別的模組的檔案、找重複的程式碼，也要求 AI 寫精簡。這個選擇會記住</span></span>
        <span class="sel block"><select id="guardmode">
          <option value="off">關閉（預設）</option>
          <option value="on">🧪 打開：跑測試、檢查模組和重複</option>
        </select></span></label>
      <label class="field"><span>子代理排程 <span class="hint">預設照原本一批一批做（一批全部做完才開下一批）。流水線：誰等的那份做完就馬上開工、每份做完馬上合併，規劃也會少標依賴；同一個 AI 同時最多 3 份。這個選擇會記住</span></span>
        <span class="sel block"><select id="pipemode">
          <option value="off">一批一批（預設）</option>
          <option value="on">⚡ 流水線：做完就接著開工，少等</option>
        </select></span></label>
      <label class="field"><span>蜂群模式 <span class="hint">預設關閉，流程和原本一樣。打開後，規劃的 AI 當女王照模組分工，派出工蜂（沒設子代理也會派 2 隻）：每隻只拿自己模組的檔案，改到別的模組不放回；做完跑自己模組的測試，全部做完再跑整套，沒過不能驗收。同時最多 4 隻、同一個 AI 最多 2 隻。這個選擇會記住</span></span>
        <span class="sel block"><select id="swarmmode">
          <option value="off">關閉（預設）</option>
          <option value="on">🐝 打開：照模組派工蜂</option>
        </select></span></label>
      <label class="field"><span>資安防護 <span class="hint">預設關閉，流程和原本一樣。打開後：危險指令（sudo、git push、發佈套件、ssh、下載後直接執行…）先停下來問你；拿掉指向專案外面的捷徑；送給 AI 前遮掉金鑰；新套件標出來；審查多做資安檢查；儀表板只給這台電腦看。這個選擇會記住</span></span>
        <span class="sel block"><select id="securemode">
          <option value="off">關閉（預設）</option>
          <option value="on">🛡 打開：危險指令先問我</option>
        </select></span></label>
    </div>
    <details class="more"><summary>專案指示、匯入規格或流程圖（選填）</summary>
      <label class="field"><span>專案指示 <span class="hint">每一棒都會看，例如：用 TypeScript、介面用繁體中文、不要用外部套件</span></span>
        <textarea id="proj" maxlength="20000" placeholder="寫在這裡會存成 .collab/PROJECT.md" data-en-placeholder="Saved as .collab/PROJECT.md"></textarea></label>
      <label class="field"><span>匯入規格或流程圖 <span class="hint">貼上 Markdown 或 Mermaid，或選檔案（.md .txt .mmd，也可以選 Word、PDF、PowerPoint）</span></span>
        <textarea id="imp" maxlength="20000" placeholder="例如：flowchart TD&#10;  A[登入] --> B{有帳號?}&#10;  B -- 有 --> C[首頁]" data-en-placeholder="e.g. flowchart TD&#10;  A[Sign in] --> B{Has an account?}&#10;  B -- yes --> C[Home]"></textarea>
        <input type="file" id="imp-file" accept=".md,.markdown,.txt,.mmd,.mermaid,.csv,.json,.html,.htm,.docx,.pptx,.pdf,text/plain,text/markdown"></label>
    </details>
  </section>

  <section class="card reveal" style="--i:1">
    <h2><span class="n">2</span>怎麼做</h2>
    <div class="grid1">
      <div class="field"><span>主代理 <span class="hint">誰規劃審查、誰動手寫（可以選同一位）</span></span>
        <div class="roles">
          <span class="sel block"><select id="lead" aria-label="規劃審查">
            <option value="claude">規劃審查：Claude</option>
            <option value="codex">規劃審查：Codex</option>
            <option value="gemini">規劃審查：Gemini</option>
          </select></span>
          <span class="sel block"><select id="coder" aria-label="動手寫">
            <option value="claude">動手寫：Claude</option>
            <option value="codex" selected>動手寫：Codex</option>
            <option value="gemini">動手寫：Gemini</option>
          </select></span>
        </div>
        <span class="duo" id="duo" aria-hidden="true"><span class="duo-a"></span><i>規劃審查</i><span class="duo-arrow">⇄</span><i>動手寫</i><span class="duo-b"></span></span>
        ${CUSTOM_UI_HTML}</div>
    </div>
    <div class="gap"></div>
    <div class="field">
      <span>子代理 <span class="hint">設了就一定分工：每一棒實作都會拆成幾份同時做（各用一份資料夾副本，做完合併回來；模型比主代理低一階；合計最多 8 個）</span></span>
      <div class="pool" id="pool">
        <div class="pod claude" data-ai="claude" id="pod-claude">
          <div class="pod-head"><span class="mini">${EMBLEM_CLAUDE}</span><b>Claude</b><span class="pod-sub">小章魚分身</span></div>
          <div class="stepper"><button type="button" class="stp" data-ai="claude" data-d="-1" aria-label="Claude 子代理減一">−</button><output id="cw" aria-live="polite">0</output><button type="button" class="stp" data-ai="claude" data-d="1" aria-label="Claude 子代理加一">＋</button></div>
          <div class="kids" id="kids-claude"></div>
        </div>
        <div class="pod codex" data-ai="codex" id="pod-codex">
          <div class="pod-head"><span class="mini">${EMBLEM_CODEX}</span><b>Codex</b><span class="pod-sub">小雲朵分身</span></div>
          <div class="stepper"><button type="button" class="stp" data-ai="codex" data-d="-1" aria-label="Codex 子代理減一">−</button><output id="xw" aria-live="polite">0</output><button type="button" class="stp" data-ai="codex" data-d="1" aria-label="Codex 子代理加一">＋</button></div>
          <div class="kids" id="kids-codex"></div>
        </div>
        <div class="pod gemini" data-ai="gemini" id="pod-gemini">
          <div class="pod-head"><span class="mini">${EMBLEM_GEMINI}</span><b>Gemini</b><span class="pod-sub">小星星分身</span></div>
          <div class="stepper"><button type="button" class="stp" data-ai="gemini" data-d="-1" aria-label="Gemini 子代理減一">−</button><output id="gw" aria-live="polite">0</output><button type="button" class="stp" data-ai="gemini" data-d="1" aria-label="Gemini 子代理加一">＋</button></div>
          <div class="kids" id="kids-gemini"></div>
        </div>
        <div class="pool-sum" id="pool-sum">不分身：主代理自己做</div>
      </div>
    </div>
    <details class="more adv" id="adv"><summary><b>進階設定</b><span class="hint">輪數、權限、模型、沒額度時、要測的網址；不改也能直接開始</span><span class="adv-sum" id="adv-sum"></span></summary>
    <div class="grid3">
      <label class="field"><span>最多幾輪 <span class="hint">實作 → 審查</span></span>
        <span class="sel block"><select id="rounds"></select></span></label>
      <label class="field"><span>AI 的權限</span>
        <span class="sel block danger" id="shell-wrap"><select id="shell">
          <option value="full">全開（預設：不會停下來問）</option>
          <option value="workspace">改檔案 + 跑指令（較保守）</option>
          <option value="edits">只能改檔案（最保守）</option>
        </select></span>
        <span class="warnline" id="shell-warn">⚡ 全開：AI 可以改檔案、跑任何指令。受保護的檔案、一次刪很多檔、緊急停止仍然有效。</span></label>
    </div>
    <div class="gap"></div>
    <div class="grid3 models">
      <label class="field adapt" data-ai="claude"><span>Claude 主代理模型 <span class="hint" id="cm-hint"></span></span>
        <span class="sel block claude"><select id="cm"><option value="">預設（Claude Code 自己決定）</option><option value="__other">自己輸入…</option></select></span>
        <input type="text" id="cm-x" class="mono" placeholder="例如 claude-opus-5-5" spellcheck="false" hidden></label>
      <label class="field adapt" data-ai="codex"><span>Codex 主代理模型 <span class="hint" id="xm-hint"></span></span>
        <span class="sel block"><select id="xm"><option value="">預設（Codex 自己決定）</option><option value="__other">自己輸入…</option></select></span>
        <input type="text" id="xm-x" class="mono" placeholder="例如 gpt-6.3-astra" spellcheck="false" hidden></label>
      <label class="field adapt" data-ai="gemini"><span>Gemini 主代理模型 <span class="hint" id="gm-hint"></span></span>
        <span class="sel block gemini"><select id="gm"><option value="">預設（Gemini CLI 自己決定）</option><option value="__other">自己輸入…</option></select></span>
        <input type="text" id="gm-x" class="mono" placeholder="例如 gemini-4-argon" spellcheck="false" hidden></label>
      <label class="field adapt" data-sub="claude"><span>Claude 子代理模型 <span class="hint">預設比主代理低一階</span></span>
        <span class="sel block claude"><select id="csm"><option value="">自動</option><option value="__other">自己輸入…</option></select></span>
        <input type="text" id="csm-x" class="mono" placeholder="模型名稱" spellcheck="false" hidden></label>
      <label class="field adapt" data-sub="codex"><span>Codex 子代理模型 <span class="hint">預設比主代理低一階</span></span>
        <span class="sel block"><select id="xsm"><option value="">自動</option><option value="__other">自己輸入…</option></select></span>
        <input type="text" id="xsm-x" class="mono" placeholder="模型名稱" spellcheck="false" hidden></label>
      <label class="field adapt" data-sub="gemini"><span>Gemini 子代理模型 <span class="hint">預設比主代理低一階</span></span>
        <span class="sel block gemini"><select id="gsm"><option value="">自動</option><option value="__other">自己輸入…</option></select></span>
        <input type="text" id="gsm-x" class="mono" placeholder="模型名稱" spellcheck="false" hidden></label>
      <div class="field"><span>模型清單</span>
        <div class="modelnote" id="model-note"><span class="skel"></span><span class="skel w60"></span></div></div>
    </div>
    <div class="gap"></div>
    <div class="grid3">
      <label class="field"><span>要測的網址（選填） <span class="hint">實作完用瀏覽器打開檢查</span></span>
        <input type="text" id="checkurl" class="mono" placeholder="例如 http://localhost:5173 或 index.html" spellcheck="false" maxlength="500"></label>
      <label class="field"><span>AI 沒額度時</span>
        <span class="sel block"><select id="autosw">
          <option value="ask">先問我要換誰</option>
          <option value="auto" id="autosw-auto">自動換（先換帳號，再換另一位 AI）</option>
        </select></span></label>
      <div class="field adapt" id="pw-field" hidden><span>瀏覽器檢查</span>
        <div class="modelnote" id="pw-note">只看不動：不點按鈕、不填表單、不登入。第一次要先在終端機執行 <code>node collab.mjs browser install</code></div></div>
    </div>
    </details>
  </section>

  <section class="card reveal" style="--i:2">
    <h2><span class="n">3</span>帳號</h2>
    <div class="accts">
      <div class="acc claude adapt" id="acc-claude" data-ai="claude">
        <div class="who"><span class="mini">${EMBLEM_CLAUDE}</span>Claude Code</div>
        <span class="sel block claude"><select id="acc-claude-sel" aria-label="Claude 帳號"></select></span>
        <div class="st" id="acc-claude-st"><span class="led"></span><span class="t">讀取中…</span></div>
        <div class="fix" id="acc-claude-fix" hidden></div>
        ${authHtml("claude")}
        <div class="row">
          <button class="btn sm" data-act="login" data-agent="claude">登入</button>
          <button class="btn sm" data-act="logout" data-agent="claude">登出</button>
          <button class="btn sm bad" data-act="remove" data-agent="claude">刪除這個帳號</button>
        </div>
      </div>
      <div class="acc codex adapt" id="acc-codex" data-ai="codex">
        <div class="who"><span class="mini">${EMBLEM_CODEX}</span>Codex</div>
        <span class="sel block"><select id="acc-codex-sel" aria-label="Codex 帳號"></select></span>
        <div class="st" id="acc-codex-st"><span class="led"></span><span class="t">讀取中…</span></div>
        <div class="fix" id="acc-codex-fix" hidden></div>
        ${authHtml("codex")}
        <div class="row">
          <button class="btn sm" data-act="login" data-agent="codex">登入</button>
          <button class="btn sm" data-act="logout" data-agent="codex">登出</button>
          <button class="btn sm bad" data-act="remove" data-agent="codex">刪除這個帳號</button>
        </div>
      </div>
      <div class="acc gemini adapt" id="acc-gemini" data-ai="gemini">
        <div class="who"><span class="mini">${EMBLEM_GEMINI}</span>Gemini CLI</div>
        <span class="sel block gemini"><select id="acc-gemini-sel" aria-label="Gemini 帳號"></select></span>
        <div class="st" id="acc-gemini-st"><span class="led"></span><span class="t">讀取中…</span></div>
        <div class="fix" id="acc-gemini-fix" hidden></div>
        ${authHtml("gemini")}
        <div class="row">
          <button class="btn sm" data-act="login" data-agent="gemini">登入</button>
          <button class="btn sm" data-act="logout" data-agent="gemini">登出</button>
          <button class="btn sm bad" data-act="remove" data-agent="gemini">刪除這個帳號</button>
        </div>
      </div>
    </div>
    <p class="hint">每個帳號是一個獨立的登入。按「登入」會開一個新視窗，在瀏覽器裡登入你要的帳號；這個頁面不會看到密碼。「平常的登入」就是你直接打 claude、codex、gemini 時用的那個。Gemini CLI 需要 Google AI Pro／Ultra、Workspace（Code Assist）或 API 金鑰；免費版和 Google One 從 2026-06-18 起改用 Antigravity CLI。</p>
    <p class="hint" data-en="Sign-in method: by default every AI uses your plan account. Pick API key only if you have no plan; that is billed by usage, the key goes into your computer's own safe, and the page only ever shows its last 4 characters.">登入方式：預設每位 AI 都用你的方案帳號。沒有方案、只有 API key 時才選「用 API key」：會按用量計費，金鑰放進電腦自己的保險箱，頁面只會顯示末四碼。</p>
    <pre id="acc-cmd" hidden></pre>
    ${BUDGET_HTML}
  </section>

  <div class="dock reveal" style="--i:3" id="dock">
    <ul class="ready" id="ready" aria-live="polite"></ul>
    <div class="btns">
      <button class="btn go" id="start">開始</button>
      <button class="btn" id="doctor" title="檢查 Node、AI 指令、選的帳號有沒有登入、資料夾能不能寫">健檢</button>
      <button class="btn" id="save" title="把目標、輪數和主代理存起來，下次從「範本」選">存成範本</button>
    </div>
  </div>
  <div class="msg" id="msg"></div>
  <div class="dirbox" id="dirbox" hidden><div class="in" role="dialog" aria-label="選資料夾">
    <b>選工作資料夾</b>
    <div class="cur" id="dir-cur" translate="no"></div>
    <ul id="dir-list" translate="no"></ul>
    <div class="btns"><button class="btn sm" id="dir-up" type="button">⬆ 上一層</button><button class="btn sm go" id="dir-ok" type="button">用這個資料夾</button><button class="btn sm" id="dir-cancel" type="button">取消</button></div>
    <div class="hint">只能選家目錄底下的資料夾。要用別的地方，直接在框裡打完整路徑。</div>
  </div></div>
  <pre id="out" hidden></pre>
</div>
<div class="toasts" id="toasts" aria-live="polite"></div>

<script>
${MD_JS}
const token = new URLSearchParams(location.search).get("t") || "";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const api = (p, q = "") => p + "?t=" + encodeURIComponent(token) + q;
window.__LANG_SAVE__ = (l) => { post("/api/lang", { lang: l }).catch(() => {}); };
// ─────────── 可愛音效（和儀表板同一套；按「開始」時有一段傳輸聲） ───────────
${SFX_JS}
SFX.bind("sfx-btn", "sfx-vol", (c) => { post("/api/sound", c).catch(() => {}); });
document.addEventListener("click", (e) => {
  const b = e.target && e.target.closest ? e.target.closest("button") : null;
  if (b && b.id !== "sfx-btn" && b.id !== "start" && !b.disabled) SFX.play("click");
}, true);
const post = (p, body) => fetch(api(p), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
const ST = { stopped: "被緊急停止", failed: "出錯停下來", not_approved: "輪數用完還沒通過" };
const LABEL = { claude: "Claude Code", codex: "Codex", gemini: "Gemini CLI" };
const AIS = ["claude", "codex", "gemini"];
const AI_NAME = { claude: "Claude", codex: "Codex", gemini: "Gemini" };
const AI_KID = { claude: "小章魚", codex: "小雲朵", gemini: "小星星" };
const MSEL = { claude: ["cm", "csm"], codex: ["xm", "xsm"], gemini: ["gm", "gsm"] };
let templates = [];
let busy = false;
let accInfo = null;

// ── 動態開關（系統設定「減少動態效果」時預設關）──
const motionPref = (() => { try { return localStorage.getItem("collab-motion"); } catch { return null; } })();
const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
let motionOn = motionPref ? motionPref === "on" : !reduced;
function applyMotion() {
  document.body.classList.toggle("still", !motionOn);
  $("motion").classList.toggle("on", motionOn);
  $("motion").textContent = motionOn ? "動態：開" : "動態：關";
}
$("motion").addEventListener("click", () => { motionOn = !motionOn; try { localStorage.setItem("collab-motion", motionOn ? "on" : "off"); } catch {} applyMotion(); });
applyMotion();
setTimeout(() => document.body.classList.remove("intro"), 1800);
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest(".btn");
  if (!b || b.disabled || !motionOn) return;
  const r = b.getBoundingClientRect(); const d = Math.max(r.width, r.height);
  const s = document.createElement("span"); s.className = "ripple";
  s.style.width = s.style.height = d + "px"; s.style.left = (e.clientX - r.left - d / 2) + "px"; s.style.top = (e.clientY - r.top - d / 2) + "px";
  b.appendChild(s); setTimeout(() => s.remove(), 650);
});
(function dockSize() {
  const box = $("toasts");
  const set = () => document.documentElement.style.setProperty("--dock-h", Math.ceil(box.getBoundingClientRect().height) + "px");
  set();
  if (window.ResizeObserver) new ResizeObserver(set).observe(box);
})();
function toast(text, cls) {
  const t = document.createElement("div"); t.className = "toast" + (cls ? " " + cls : ""); t.textContent = text;
  $("toasts").appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), motionOn ? 320 : 0); }, 3800);
}

// 光束：平常兩邊慢慢飄；按下開始時流向動手寫的那一位
let beamDir = 0;
${BEAM_JS}
startBeam($("beam"), () => beamDir, () => motionOn);

function say(text, cls) { $("msg").textContent = text; $("msg").className = "msg" + (cls ? " " + cls : ""); }
$("rounds").innerHTML = Array.from({ length: 10 }, (_, i) => '<option value="' + (i + 1) + '"' + (i === 2 ? " selected" : "") + ">" + (i + 1) + " 輪</option>").join("");

function modelOf(sel, other) { return ($(sel).value === "__other" ? $(other).value : $(sel).value).trim(); }
let modelData = null;
const MODEL_SELS = [["cm", "cm-x"], ["xm", "xm-x"], ["gm", "gm-x"], ["csm", "csm-x"], ["xsm", "xsm-x"], ["gsm", "gsm-x"]];
for (const [sel, other] of MODEL_SELS) {
  $(sel).addEventListener("change", () => { $(other).hidden = $(sel).value !== "__other"; if (!$(other).hidden) $(other).focus(); drawSubHints(); });
  $(other).addEventListener("input", drawSubHints);
}
function fillModels(sel, list, first) {
  const keep = $(sel).value;
  $(sel).innerHTML = '<option value="">' + esc(first) + "</option>" + list.map((m) => '<option value="' + esc(m.id) + '"' + (m.note ? ' title="' + esc(m.note) + '"' : "") + ">" + esc(m.label && m.label !== m.id ? m.label + "　" + m.id : m.id) + "</option>").join("") + '<option value="__other">自己輸入…</option>';
  keepOption(sel, keep);
  if ([...$(sel).options].some((o) => o.value === keep)) $(sel).value = keep;
}
function autoSub(agent, lead) {
  const d = modelData && modelData[agent];
  if (!d) return "";
  const hit = d.subs[lead];
  if (hit) return hit.model;
  const fam = (m) => { const x = String(m || "").toLowerCase(); let hit = -1; d.families.forEach((f, i) => { if (x.indexOf(f) >= 0) hit = i; }); return hit; };
  const i = fam(lead);
  if (!lead || lead === "auto") return d.subWhenDefault || "";
  if (i < 0) return lead;
  for (let j = i + 1; j < d.families.length; j++) { const m = d.list.find((x) => fam(x.id) === j); if (m) return m.id; }
  return lead;
}
function drawSubHints() {
  for (const [agent, lead, sub] of [["claude", "cm", "csm"], ["codex", "xm", "xsm"], ["gemini", "gm", "gsm"]]) {
    const l = modelOf(lead, lead + "-x");
    const a = autoSub(agent, l);
    const o = $(sub).options[0];
    if (o) o.textContent = "自動（比主代理低一階" + (a ? "：" + a : "，用 CLI 預設") + "）";
  }
}
// 上次選的模型如果不在這版的清單裡（例如更新後清單換了），把它加回清單當一個選項，不要變成要自己打字
function keepOption(sel, val) {
  if (!val || val === "__other" || [...$(sel).options].some((o) => o.value === val)) return;
  const o = document.createElement("option");
  o.value = val; o.textContent = val + "（上次用的）"; o.dataset.en = val + " (used last time)";
  $(sel).insertBefore(o, $(sel).querySelector('option[value="__other"]'));
}
function setModelValue(sel, val) {
  if (!val) { $(sel).value = ""; $(sel + "-x").hidden = true; return; }
  keepOption(sel, val);
  $(sel).value = val; $(sel + "-x").hidden = true;
}
async function loadModels(refresh) {
  try {
    modelData = await fetch(api("/api/models", refresh ? "&refresh=1" : ""), { cache: "no-store" }).then((r) => r.json());
    fillModels("cm", modelData.claude.list, "預設（Claude Code 自己決定）");
    fillModels("csm", modelData.claude.list, "自動");
    fillModels("xm", modelData.codex.list, "預設（Codex 自己決定）");
    fillModels("xsm", modelData.codex.list, "自動");
    if (modelData.gemini) { fillModels("gm", modelData.gemini.list, "預設（Gemini CLI 自己決定）"); fillModels("gsm", modelData.gemini.list, "自動"); }
    $("model-note").innerHTML = "Claude：" + modelData.claude.list.length + " 個（models.json）<br>Codex：" + modelData.codex.list.length + " 個（" + (modelData.codex.from === "codex" ? "問 codex 本身" : "models.json") + "）" + (modelData.gemini ? "<br>Gemini：" + modelData.gemini.list.length + " 個（models.json）" : "") + "<br>清單沒有的可以選「自己輸入…」" + '<button type="button" id="model-refresh">重新整理</button>';
    $("model-refresh").addEventListener("click", () => { $("model-note").textContent = "讀取中…"; loadModels(true); });
    await loadWsPrefs();
  } catch (e) { $("model-note").textContent = "讀不到模型清單：" + e; }
  drawSubHints();
}
let projTouched = false, impTouched = false;
$("proj").addEventListener("input", () => { projTouched = true; });
$("imp").addEventListener("input", () => { impTouched = true; });
// 讀檔案變成文字：純文字直接讀；Word、PDF、PowerPoint、網頁交給啟動程式在這台電腦上轉
const PLAIN_EXT = /\.(md|markdown|txt|mmd|mermaid|csv|json)$/i;
const RICH_EXT = /\.(docx|pptx|pdf|html?)$/i;
async function fileToText(f) {
  if (!f) return { ok: false, error: "沒有選檔案" };
  if (!PLAIN_EXT.test(f.name) && !RICH_EXT.test(f.name)) return { ok: false, error: "不支援這種檔案：請用 .md .txt .docx .pdf .pptx .html" };
  if (f.size > 15 * 1024 * 1024) return { ok: false, error: "檔案太大了（最多 15 MB）" };
  if (PLAIN_EXT.test(f.name)) {
    const buf = new Uint8Array(await f.arrayBuffer());
    let text;
    if (buf[0] === 0xff && buf[1] === 0xfe) text = new TextDecoder("utf-16le").decode(buf.subarray(2));
    else if (buf[0] === 0xfe && buf[1] === 0xff) text = new TextDecoder("utf-16be").decode(buf.subarray(2));
    else text = new TextDecoder("utf-8").decode(buf);
    return { ok: true, text: text.replace(/^\uFEFF/, "") };
  }
  const buf = new Uint8Array(await f.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  try { return await post("/api/extract", { name: f.name, data: btoa(bin) }); }
  catch { return { ok: false, error: "和啟動程式的連線中斷了" }; }
}
$("imp-file").addEventListener("change", async () => {
  const f = $("imp-file").files && $("imp-file").files[0];
  if (!f) return;
  const r = await fileToText(f);
  $("imp-file").value = "";
  if (!r.ok) { toast(r.error || "讀不出來", "bad"); return; }
  if (r.text.length > 20000) toast("內容太長，只留前 2 萬字（很長的文件請放到 PRD）", "bad");
  $("imp").value = r.text.slice(0, 20000); impTouched = true; toast("匯入了 " + f.name + (r.warn ? "（" + r.warn + "）" : ""), r.warn ? "" : "ok");
});

// ── PRD ──
let prdTouched = false, prdView = "edit";
function prdChanged() {
  const t = $("prd").value.trim();
  $("prd-box").classList.toggle("has", !!t);
  $("prd-clear").hidden = !t;
  $("goal").placeholder = t ? "選填：沒寫就用 PRD 的標題當目標（例如：先做會員登入和預約功能）" : "例如：用 HTML + JS 做一個待辦清單，資料存在 localStorage";
  if (t && $("devmode").value !== "spec") { $("devmode").value = "spec"; $("devmode").dispatchEvent(new Event("change")); }
  $("spec-note").textContent = t ? "有 PRD：PM 會先把它整理成規格書給你確認（規格書模式）。" : ($("spec-note").dataset.base || "");
  if (prdView === "pretty") $("prd-view").innerHTML = renderMarkdown($("prd").value);
}
function setPrdView(v) {
  prdView = v;
  $("prd-edit").className = v === "edit" ? "on" : ""; $("prd-pretty").className = v === "pretty" ? "on" : "";
  $("prd").hidden = v !== "edit"; $("prd-view").hidden = v !== "pretty";
  if (v === "pretty") $("prd-view").innerHTML = $("prd").value.trim() ? renderMarkdown($("prd").value) : '<p class="md-muted">還沒有 PRD。</p>';
}
async function loadPrdFile(f) {
  if (!f) return;
  $("prd-info").className = "prd-info"; $("prd-info").textContent = "正在讀 " + f.name + "…";
  const r = await fileToText(f);
  if (!r.ok) { $("prd-info").className = "prd-info warn"; $("prd-info").textContent = "讀不出來：" + (r.error || "不明原因"); return; }
  $("prd").value = r.text.slice(0, 120000); prdTouched = true;
  $("prd-info").className = "prd-info" + (r.warn ? " warn" : "");
  $("prd-info").textContent = "讀好了：" + f.name + "，" + r.text.length + " 字" + (r.kind ? "（" + r.kind + "）" : "") + (r.warn ? "。注意：" + r.warn : "") + "。可以按「排版預覽」看看有沒有讀對。";
  prdChanged();
  setPrdView("pretty");
}
$("prd").addEventListener("input", () => { prdTouched = true; prdChanged(); });
$("prd-file").addEventListener("change", async () => { await loadPrdFile($("prd-file").files && $("prd-file").files[0]); $("prd-file").value = ""; });
$("prd-edit").addEventListener("click", () => setPrdView("edit"));
$("prd-pretty").addEventListener("click", () => setPrdView("pretty"));
$("prd-clear").addEventListener("click", () => { $("prd").value = ""; prdTouched = true; $("prd-info").textContent = ""; prdChanged(); setPrdView("edit"); });
const drop = $("prd-drop");
["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) loadPrdFile(f); });
async function loadWsPrefs() {
  try {
    const p = await fetch(api("/api/wsprefs", "&w=" + encodeURIComponent($("ws").value)), { cache: "no-store" }).then((r) => r.json());
    if (!p || !Object.keys(p).length) return;
    if (typeof p.project === "string" && !projTouched) $("proj").value = p.project;
    if (typeof p.imported === "string" && !impTouched) $("imp").value = p.imported;
    $("spec-note").dataset.base = p.hasSpec ? "這個資料夾已經有 SPEC.md：直接開工也會照它做；選規格書模式會在它的基礎上再問。" : "";
    $("spec-note").textContent = $("spec-note").dataset.base;
    if (typeof p.prd === "string" && !prdTouched) { $("prd").value = p.prd; if (p.prd) $("prd-info").textContent = "這個資料夾上次用的 PRD（.collab/PRD.md）。"; prdChanged(); }
    if (p.project || p.imported) document.querySelector("details.more").open = true;
    setModelValue("cm", p.claudeModel); setModelValue("xm", p.codexModel); setModelValue("gm", p.geminiModel); setModelValue("csm", p.claudeSubModel); setModelValue("xsm", p.codexSubModel); setModelValue("gsm", p.geminiSubModel);
    drawSubHints();
  } catch {}
}
$("shell").addEventListener("change", () => {
  const on = $("shell").value === "full";
  $("shell-wrap").classList.toggle("danger", on); $("shell-warn").hidden = !on;
});

// ── 選項不同，能選的按鈕也不同 ──
// 主代理：分工決定用到哪幾位 AI；只用 Claude 就只顯示 Claude 的模型、子代理、帳號，反之亦然
const pool = { claude: 0, codex: 0, gemini: 0 };
const POOL_MAX = 6, POOL_TOTAL = 8;
const EMB = { claude: document.querySelector(".pod.claude .mini").innerHTML, codex: document.querySelector(".pod.codex .mini").innerHTML, gemini: document.querySelector(".pod.gemini .mini").innerHTML };
const poolTotal = () => AIS.reduce((t, a) => t + pool[a], 0);
// 這次會上場的 AI：規劃審查、動手寫的那兩位；第三位也能只開分身（有開分身時才顯示它的模型和帳號）
function mainAis() {
  const out = [];
  for (const a of [$("lead").value, $("coder").value]) if (!out.includes(a)) out.push(a);
  return out;
}
function showAdapt(el, on) {
  if (!el) return;
  const was = !el.hidden && !el.classList.contains("leave");
  if (on === was) return;
  clearTimeout(el._t);
  if (on) {
    el.classList.remove("leave"); el.hidden = false;
    if (motionOn && adaptReady) { el.classList.remove("show"); void el.offsetWidth; el.classList.add("show"); }
  } else if (motionOn && adaptReady) {
    el.classList.remove("show"); el.classList.add("leave");
    el._t = setTimeout(() => { el.hidden = true; el.classList.remove("leave"); }, 220);
  } else el.hidden = true;
}
let adaptReady = false;
function drawDuo(first) {
  const lead = $("lead").value, coder = $("coder").value;
  for (const [cls, ai] of [["duo-a", lead], ["duo-b", coder]]) {
    const el = document.querySelector("#duo ." + cls);
    if (el.dataset.ai === ai) continue;
    el.dataset.ai = ai; el.innerHTML = aiEmb(ai); el.title = aiName(ai) + "（" + aiKid(ai) + "）";
    if (!first && motionOn) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
  }
}
function adapt() {
  const ais = mainAis();
  let shown = 0;
  for (const ai of AIS) {
    const used = ais.includes(ai) || pool[ai] > 0;
    if (used) shown++;
    showAdapt($("acc-" + ai), used);
    showAdapt(document.querySelector('.models [data-ai="' + ai + '"]'), used);
    showAdapt(document.querySelector('.models [data-sub="' + ai + '"]'), pool[ai] > 0);
    $("pod-" + ai).classList.toggle("main", ais.includes(ai));
  }
  document.querySelector(".accts").classList.toggle("one", shown === 1);
  showAdapt($("pw-field"), !!$("checkurl").value.trim());
  drawPoolSum();
  drawDuo(!adaptReady);
}
function drawKids(ai) {
  const box = $("kids-" + ai);
  const have = box.querySelectorAll(".k:not(.bye)");
  const n = pool[ai];
  if (have.length < n) {
    for (let k = have.length; k < n; k++) {
      const el = document.createElement("span"); el.className = "k"; el.style.setProperty("--k", k - have.length); el.innerHTML = EMB[ai];
      el.title = AI_NAME[ai] + " 子代理 " + (k + 1);
      box.appendChild(el);
    }
  } else for (let k = have.length - 1; k >= n; k--) {
    const el = have[k];
    if (motionOn) { el.classList.add("bye"); setTimeout(() => el.remove(), 260); } else el.remove();
  }
}
function setPool(ai, n, dir) {
  n = Math.max(0, Math.min(POOL_MAX, n, POOL_TOTAL - (poolTotal() - pool[ai])));
  if (n === pool[ai]) return false;
  pool[ai] = n;
  const out = $({ claude: "cw", codex: "xw", gemini: "gw" }[ai]);
  out.textContent = String(n);
  if (dir && motionOn) { out.classList.remove("up", "down"); void out.offsetWidth; out.classList.add(dir > 0 ? "up" : "down"); }
  $("pod-" + ai).classList.toggle("on", n > 0);
  drawKids(ai);
  return true;
}
function drawPoolSum() {
  const t = poolTotal();
  const parts = [];
  for (const a of AIS) if (pool[a]) parts.push(AI_NAME[a] + " <b>" + pool[a] + "</b> 個");
  $("pool-sum").innerHTML = t === 1 ? "每一棒實作一定分成 <b>2</b> 份：主代理做一份，子代理做一份（" + parts.join("、") + "），做完合併回來"
    : t ? "每一棒實作一定分成 <b>" + t + "</b> 份，由子代理同時做（" + parts.join("、") + "），做完合併回來，回到各自的 AI 身上" + (t >= POOL_TOTAL ? "。已經是上限 8 個" : "")
    : "不分身：主代理自己做。按 ＋ 讓它分出迷你分身一起做";
  $("pool-sum").classList.toggle("full", t >= POOL_TOTAL);
  for (const b of document.querySelectorAll(".stp")) {
    const ai = b.dataset.ai, d = Number(b.dataset.d);
    b.disabled = d < 0 ? pool[ai] <= 0 : pool[ai] >= POOL_MAX || t >= POOL_TOTAL;
  }
}
document.querySelectorAll(".stp").forEach((b) => b.addEventListener("click", () => {
  const ai = b.dataset.ai, d = Number(b.dataset.d);
  if (!setPool(ai, pool[ai] + d, d)) { const p = $("pod-" + ai); p.classList.remove("shake"); void p.offsetWidth; if (motionOn) p.classList.add("shake"); return; }
  adapt();
}));
$("lead").addEventListener("change", adapt);
$("coder").addEventListener("change", adapt);
$("checkurl").addEventListener("input", () => showAdapt($("pw-field"), !!$("checkurl").value.trim()));
// 開發方式：規格書模式才把 PRD 區塊整個打開；直接開工時收成一行
function drawDevmode() {
  const box = $("prd-box");
  const open = $("devmode").value === "spec" || !!$("prd").value.trim();
  const was = !box.classList.contains("fold");
  box.classList.toggle("fold", !open);
  if (open && !was && adaptReady && motionOn) { box.classList.remove("unfold"); void box.offsetWidth; box.classList.add("unfold"); }
}
$("devmode").addEventListener("change", drawDevmode);
$("prd-open").addEventListener("click", () => { $("devmode").value = "spec"; $("devmode").dispatchEvent(new Event("change")); });

function form() {
  return {
    goal: $("goal").value, workspace: $("ws").value, rounds: $("rounds").value,
    lead: $("lead").value, coder: $("coder").value, swap: $("lead").value !== "claude" && $("coder").value === "claude", claudeWorkers: pool.claude, codexWorkers: pool.codex, geminiWorkers: pool.gemini, perm: $("shell").value,
    claudeModel: modelOf("cm", "cm-x"), codexModel: modelOf("xm", "xm-x"), geminiModel: modelOf("gm", "gm-x"),
    claudeSubModel: modelOf("csm", "csm-x"), codexSubModel: modelOf("xsm", "xsm-x"), geminiSubModel: modelOf("gsm", "gsm-x"),
    checkUrl: $("checkurl").value.trim(), autoSwitch: $("autosw").value === "auto",
    spec: $("devmode").value === "spec", autoClose: $("closemode").value === "auto", learn: $("learnmode").value === "on", skills: $("skillmode").value === "on", guard: $("guardmode").value === "on", pipeline: $("pipemode").value === "on", swarm: $("swarmmode").value === "on", secure: $("securemode").value === "on",
    project: $("proj").value, imported: $("imp").value, prd: $("prd").value,
    lang: window.SoLang ? SoLang.lang : "zh",
    claudeAccount: $("acc-claude-sel").value, codexAccount: $("acc-codex-sel").value, geminiAccount: $("acc-gemini-sel").value,
    claudeAuth: $("auth-claude-mode").value, codexAuth: $("auth-codex-mode").value, geminiAuth: $("auth-gemini-mode").value, budget: $("budget").value.trim(),
  };
}
// ── 一眼看懂：進階設定的摘要、開始之前還差什麼 ──
// 句子是程式組出來的，用 data-en 直接附英文（切成英文時就換）
const both = (zh, en, cls) => '<span' + (cls ? ' class="' + cls + '"' : "") + ' data-en="' + esc(en) + '">' + esc(zh) + "</span>";
function drawAdvSum() {
  const el = $("adv-sum"); if (!el) return;
  const r = $("rounds").value, sh = $("shell").value;
  const models = ["cm", "xm", "gm"].some((id) => $(id).value) ? both("自選模型", "custom models") : both("模型預設", "default models");
  const parts = [
    both("最多 " + r + " 輪", "up to " + r + " round" + (r === "1" ? "" : "s")),
    sh === "full" ? both("權限全開", "full permissions", "w") : sh === "workspace" ? both("改檔案＋跑指令", "edit files + run commands") : both("只能改檔案", "edit files only"),
    models,
    $("autosw").value === "auto" ? both("沒額度自動換", "auto-switch on quota") : both("沒額度先問我", "ask me on quota"),
  ];
  if ($("checkurl").value.trim()) parts.push(both("會測網址", "tests a URL"));
  const html = parts.join('<i aria-hidden="true">·</i>');
  if (el.dataset.k !== html) { el.dataset.k = html; el.innerHTML = html; }
}
function aiReady(ai) {
  const a = accInfo && accInfo[ai];
  if (!a) return { state: "wait" };
  const x = a.list.find((y) => y.name === a.active) || a.list[0] || {};
  if ((a.tool && a.tool.found === false) || x.notFound) return { state: "miss" };
  return { state: x.loggedIn ? "ok" : "no" };
}
function drawReady() {
  const ul = $("ready"); if (!ul) return;
  const f = form();
  const items = [];
  const hasGoal = Boolean(f.goal.trim() || f.prd.trim());
  items.push({ ok: hasGoal, go: "goal", html: hasGoal ? both("目標寫好了", "Goal is set") : both("還沒寫目標（或放 PRD、選範本）", "No goal yet (or add a PRD, pick a template)") });
  for (const ai of [...new Set([f.lead, f.coder])]) {
    const r = aiReady(ai), n = AI_NAME[ai];
    const role = f.lead === f.coder ? both("（規劃＋實作）", " (plans + builds)") : ai === f.lead ? both("（規劃審查）", " (plans & reviews)") : both("（動手寫）", " (builds)");
    const txt = r.state === "ok" ? both(n + " 已登入", n + " is signed in")
      : r.state === "miss" ? both("這台電腦還沒裝 " + n, n + " isn't installed on this computer")
      : r.state === "no" ? both(n + " 還沒登入", n + " isn't signed in yet")
      : both(n + " 檢查中…", "Checking " + n + "…");
    items.push({ ok: r.state === "ok", wait: r.state === "wait", go: "acc-" + ai, html: txt + role });
  }
  const html = items.map((it) => '<li class="' + (it.ok ? "ok" : it.wait ? "wait" : "no") + '">' + (it.ok ? '<span class="mk" aria-hidden="true">✓</span>' + it.html : '<button type="button" class="mk-go" data-go="' + it.go + '"><span class="mk" aria-hidden="true">' + (it.wait ? "…" : "!") + "</span>" + it.html + "</button>") + "</li>").join("");
  const allOk = items.every((it) => it.ok);
  if (ul.dataset.k !== html) { ul.dataset.k = html; ul.innerHTML = html; }
  $("dock").classList.toggle("allok", allOk);
}
// 點「還差什麼」那一項：直接帶你到要填、要登入的地方
$("ready").addEventListener("click", (e) => {
  const b = e.target.closest("[data-go]"); if (!b) return;
  const el = $(b.dataset.go); if (!el) return;
  el.scrollIntoView({ behavior: motionOn ? "smooth" : "auto", block: "center" });
  if (el.focus && el.tagName === "TEXTAREA") setTimeout(() => el.focus({ preventScroll: true }), motionOn ? 350 : 0);
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
});
document.addEventListener("input", () => { drawAdvSum(); drawReady(); });
document.addEventListener("change", () => { drawAdvSum(); drawReady(); });
function drawTemplates() {
  const cur = $("tpl").value;
  const en = window.SoLang && SoLang.lang === "en";
  $("tpl").innerHTML = '<option value="">自己寫</option>' + templates.map((t, i) => '<option value="' + i + '"' + (t.name_en ? ' data-en="1" translate="no"' : "") + ">" + esc(en && t.name_en ? t.name_en : t.name) + "</option>").join("");
  if (cur && templates[Number(cur)]) $("tpl").value = cur;
}
// 換語言時，範本名字跟著換（內建範本有英文版）
window.addEventListener("solang", () => { if (templates.length) drawTemplates(); });
$("tpl").addEventListener("change", () => {
  const t = templates[Number($("tpl").value)];
  if (!$("tpl").value || !t) return;
  $("goal").value = window.SoLang && SoLang.lang === "en" ? t.goal_en || SoLang.t(t.goal) : t.goal;
  if (t.rounds) $("rounds").value = String(Math.min(10, Math.max(1, t.rounds)));
  const okAi = (x) => AIS.includes(x);
  $("lead").value = okAi(t.lead) ? t.lead : t.swap ? "codex" : "claude"; $("coder").value = okAi(t.coder) ? t.coder : t.swap ? "claude" : "codex";
  adapt();
});

// ── 帳號 ──
function accName(n) { return n === "default" ? "平常的登入" : n; }
function drawAccounts() {
  if (!accInfo) return;
  for (const agent of AIS) {
    const a = accInfo[agent]; if (!a) continue;
    const sel = $("acc-" + agent + "-sel");
    sel.innerHTML = a.list.map((x) => '<option value="' + esc(x.name) + '">' + esc(accName(x.name)) + (x.loggedIn ? "　●" : "　○") + "</option>").join("") +
      '<option value="__new">＋ 新增帳號…</option>';
    sel.value = a.active;
    drawAccStatus(agent);
  }
}
function fixHtml(lines) {
  return lines.map((l) => (l.cmd ? "<code>" + esc(l.cmd) + "</code>" : "<div>" + (l.b ? "<b>" + esc(l.b) + "</b> " : "") + esc(l.t || "") + "</div>")).join("");
}
function drawAccStatus(agent, waiting) {
  const a = accInfo && accInfo[agent]; if (!a) return;
  const x = a.list.find((y) => y.name === a.active) || a.list[0];
  const st = $("acc-" + agent + "-st");
  const fix = $("acc-" + agent + "-fix");
  const tool = a.tool || {};
  const missing = tool.found === false || x.notFound;
  st.className = "st " + (waiting ? "wait" : missing ? "miss" : x.loggedIn ? "ok" : "no");
  st.querySelector(".t").textContent = waiting ? "等你在新視窗登入…"
    : missing ? "這台電腦找不到 " + (tool.bin || agent) + " 指令"
    : x.loggedIn ? "已登入　" + (x.text && x.text !== "已登入" ? x.text : "")
    : x.oldCli ? x.text
    : x.detail && x.text !== "還沒登入" ? "看不出有沒有登入：" + x.text
    : "還沒登入，按「登入」";
  st.title = tool.file ? "位置：" + tool.file + (tool.via && tool.via !== "PATH" ? "（" + tool.via + "）" : "") : "";
  let lines = [];
  if (missing && !waiting) {
    lines.push({ b: "先安裝：", t: "在" + (accInfo.term || "終端機") + "執行下面其中一行" });
    for (const c of tool.install || []) lines.push({ cmd: c });
    lines.push({ t: "裝完把" + (accInfo.term || "終端機") + "關掉重開，再執行一次 node collab.mjs ui。" });
    if (tool.override) lines.push({ t: tool.override });
  } else if (x.oldCli && !waiting) {
    lines.push({ b: "要先更新：", t: x.hint || "" });
    if (x.detail) lines.push({ t: "訊息：" + x.detail });
  }
  fix.hidden = !lines.length;
  fix.innerHTML = fixHtml(lines);
  document.querySelector('#acc-' + agent + ' [data-act="login"]').disabled = missing;
  document.querySelector('#acc-' + agent + ' [data-act="remove"]').disabled = a.active === "default";
  document.querySelector('#acc-' + agent + ' [data-act="logout"]').disabled = !x.loggedIn;
  drawReady();
}
function showAccCmd(text, isErr) {
  const p = $("acc-cmd");
  p.hidden = false;
  p.classList.toggle("err", !!isErr);
  p.textContent = text;
}
async function loadAccounts() {
  try { accInfo = await fetch(api("/api/accounts"), { cache: "no-store" }).then((r) => r.json()); drawAccounts(); }
  catch { for (const a of AIS) $("acc-" + a + "-st").querySelector(".t").textContent = "讀不到帳號狀態"; }
}
async function accountDo(action, agent, name) {
  const r = await post("/api/account", { action, agent, name });
  if (!r.ok) {
    toast(r.error || "沒成功", "bad");
    if (r.hint) showAccCmd(r.error + "\n" + r.hint, true);
    return r;
  }
  if (r.message) toast(r.message, "ok");
  return r;
}
for (const agent of AIS) {
  $("acc-" + agent + "-sel").addEventListener("change", async (e) => {
    const sel = e.target;
    if (sel.value === "__new") {
      const name = prompt("新的 " + LABEL[agent] + " 帳號叫什麼名字？（例如：工作、個人）", "");
      if (!name) { sel.value = accInfo[agent].active; return; }
      const r = await accountDo("add", agent, name.trim());
      await loadAccounts();
      if (r.ok && confirm("要現在登入「" + name.trim() + "」嗎？會開一個新視窗。")) login(agent, name.trim());
      return;
    }
    await accountDo("use", agent, sel.value);
    await loadAccounts();
  });
}
let loginTimer = null;
async function login(agent, name) {
  const clicked = Date.now() - 2000;
  const r = await accountDo("login", agent, name);
  if (!r.ok) { await loadAccounts(); return; }
  showAccCmd(r.opened
    ? "已開一個新視窗登入 " + LABEL[agent] + "「" + accName(name) + "」。如果沒看到視窗，也可以自己在終端機執行：\n" + r.command
    : (r.note ? r.note + "\n" : "") + "請在另一個終端機執行這一行，照畫面登入：\n" + r.command, !r.opened && !!r.note);
  drawAccStatus(agent, true);
  clearInterval(loginTimer);
  const until = Date.now() + 5 * 60 * 1000;
  loginTimer = setInterval(async () => {
    if (Date.now() > until) { clearInterval(loginTimer); loadAccounts(); return; }
    try {
      const one = await fetch(api("/api/accounts", "&agent=" + agent + "&name=" + encodeURIComponent(name)), { cache: "no-store" }).then((x) => x.json());
      const x = one[agent] && one[agent].list[0];
      const last = one[agent] && one[agent].lastLogin;
      if (x && !x.loggedIn && last && last.name === name && !last.ok && last.at >= clicked) {
        // 登入視窗那邊結束了，但沒成功：把它的錯誤訊息搬到這裡
        clearInterval(loginTimer);
        toast(LABEL[agent] + "「" + accName(name) + "」登入沒有完成", "bad");
        showAccCmd("登入沒有完成。\n" + (last.error ? "訊息：" + last.error + "\n" : "") + (last.hint ? last.hint + "\n" : "") + "可以再按一次「登入」，或自己在終端機執行：\n" + r.command, true);
        await loadAccounts();
        return;
      }
      if (x && x.loggedIn) {
        clearInterval(loginTimer);
        toast(LABEL[agent] + "「" + accName(name) + "」登入成功", "ok");
        await loadAccounts();
        const box = $("acc-" + agent); box.classList.add("flash"); setTimeout(() => box.classList.remove("flash"), 1600);
      }
    } catch {}
  }, 3000);
}
document.querySelectorAll(".acc [data-act]").forEach((b) => b.addEventListener("click", async () => {
  const agent = b.dataset.agent, act = b.dataset.act;
  const name = $("acc-" + agent + "-sel").value;
  if (name === "__new") return;
  if (act === "login") return login(agent, name);
  if (act === "remove" && !confirm("刪掉 " + LABEL[agent] + " 帳號「" + accName(name) + "」和它的登入？之後要用要重新登入。")) return;
  if (act === "logout" && !confirm("登出 " + LABEL[agent] + "「" + accName(name) + "」？")) return;
  b.disabled = true;
  await accountDo(act, agent, name);
  await loadAccounts();
}));

function drawJob(j) {
  const c = $("jobcard");
  if (!j) { c.hidden = true; return; }
  c.hidden = false;
  const link = j.url ? '<a href="' + esc(j.url) + '">打開儀表板 ↗</a>' : "";
  c.innerHTML = "<h2>" + (j.running ? "任務進行中" : "上一個任務：" + esc(j.result)) + "</h2>" +
    "<div>" + esc(j.goal) + '</div><div class="hint mono">' + esc(j.workspace) + "</div>" +
    (link ? "<p>" + link + "</p>" : "") +
    (j.running ? '<div class="btns"><button class="btn danger" id="job-stop">■ 停止這個任務</button><span class="hint" id="job-stop-msg">會關掉兩位 AI 和它們叫出來的所有程式</span></div>' : "") +
    "<details><summary>終端機最後幾行</summary><pre>" + esc((j.tail || []).join("\n")) + "</pre></details>";
  $("start").disabled = j.running || busy;
  $("hero").classList.toggle("go", !!j.running);
  const sb = $("job-stop");
  if (sb) sb.addEventListener("click", async () => {
    if (!confirm("確定要停止這個任務嗎？兩位 AI 會馬上停下來，做到一半的改動會留著，之後可以「接著上次做」。")) return;
    sb.disabled = true; $("job-stop-msg").textContent = "停止中…";
    try { const r = await post("/api/stop", {}); $("job-stop-msg").textContent = r.ok ? (r.forced ? "已強制關掉" : "已停止") : (r.error || "沒成功"); }
    catch { $("job-stop-msg").textContent = "和啟動頁的連線中斷了"; }
    refresh();
  });
}
function drawResume(w) {
  const c = $("resumecard");
  $("ws-hint").textContent = w ? (w.exists ? "" : "還不存在，會自動建立") : "";
  if (!w || !w.unfinished) { if (!c.classList.contains("newbanner")) c.hidden = true; return; }
  c.classList.remove("newbanner");
  c.hidden = false;
  c.innerHTML = "<h2>這個資料夾有上次沒做完的任務</h2><div>" + esc(w.unfinished.goal) + '</div><div class="hint">上次：' + esc(ST[w.unfinished.status] || w.unfinished.status) + "</div>" +
    '<div class="btns"><button class="btn" id="resume">接著上次做</button></div>';
  $("resume").addEventListener("click", () => start(true));
}

function viewAnchor() {
  if ((window.scrollY || 0) < 4) return null;
  let hit = null, below = null;
  document.querySelectorAll(".wrap [id]").forEach((el) => {
    if (el.hidden || el.closest(".dirbox, [hidden]")) return;
    const r = el.getBoundingClientRect();
    if (!r.height) return;
    if (r.top <= 8 && r.bottom > 8) hit = el;
    else if (!below && r.top > 8) below = el;
  });
  const el = hit || below;
  return el ? { el, top: el.getBoundingClientRect().top } : null;
}
function keepView(a) {
  if (!a || !a.el.isConnected) return;
  const d = a.el.getBoundingClientRect().top - a.top;
  if (Math.abs(d) > 0.5) window.scrollBy({ top: d, left: 0, behavior: "instant" });
}
async function refresh() {
  try {
    const r = await fetch(api("/api/info", "&w=" + encodeURIComponent($("ws").value)), { cache: "no-store" });
    const info = await r.json();
    try { authInfo(info); } catch (e) { console.error(e); }
    // 畫面不跳：更新前記住你正在看的地方，更新後放回原位
    const anchor = viewAnchor();
    try {
      if (!templates.length || JSON.stringify(templates) !== JSON.stringify(info.templates)) { templates = info.templates; drawTemplates(); }
      $("ws").title = "相對於 " + info.baseDir;
      drawJob(info.job);
      drawResume(info.ws);
      drawReady();
    } finally { keepView(anchor); }
    return info;
  } catch { say("和啟動程式的連線中斷了（終端機那邊可能關掉了）", "err"); }
}

async function start(resume) {
  const f = form();
  if (!resume && !f.goal.trim() && !f.prd.trim()) { say("先寫目標、選一個範本，或放一份 PRD", "err"); $("goal").focus(); return; }
  if (f.claudeAccount === "__new" || f.codexAccount === "__new" || f.geminiAccount === "__new") { say("先選好帳號", "err"); return; }
  busy = true; $("start").disabled = true;
  beamDir = f.swap ? -1 : 1; $("hero").classList.add("go");
  say(resume ? "接著上次的任務，啟動中…" : "啟動中…（第一次可能要等幾秒）");
  $("out").hidden = true;
  try {
    const r = await post("/api/start", Object.assign(f, { resume: Boolean(resume) }));
    if (r.ok) SFX.play("transmit", { dir: beamDir });
    if (r.ok && r.url) { say("開始了！正在打開儀表板…", "ok"); setTimeout(() => { location.href = r.url; }, motionOn ? 700 : SFX.ready() ? 450 : 0); return; }
    if (r.ok) say(r.note || "開始了，請看終端機。", "ok");
    else {
      say("沒開始：" + (r.error || "不明原因"), "err");
      SFX.play("warn");
      if (r.url) say("已經有一個任務在跑了。", "err");
      if (r.output) { $("out").textContent = r.output; $("out").hidden = false; }
    }
  } catch { say("和啟動程式的連線中斷了", "err"); }
  busy = false; beamDir = 0; $("hero").classList.remove("go");
  refresh();
  loadRecent();
}
$("start").addEventListener("click", () => start(false));

$("doctor").addEventListener("click", async () => {
  $("doctor").disabled = true;
  say("健檢中…（會檢查 Node、兩個 CLI、選的帳號有沒有登入、資料夾）");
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
  const r = await post("/api/template", { name, goal: f.goal, rounds: f.rounds, swap: f.swap, lead: f.lead, coder: f.coder });
  if (r.ok) { templates = r.templates; drawTemplates(); toast("範本存好了", "ok"); say("存好了，下次打開就看得到（存在 templates.json）", "ok"); }
  else say("沒存成：" + r.error, "err");
});

let wsTimer;
$("ws").addEventListener("input", () => { clearTimeout(wsTimer); wsTimer = setTimeout(() => { refresh(); checkWs(); }, 400); });

// ── 工作資料夾：瀏覽、最近用過、檢查 ──
async function checkWs() {
  if (modelData) loadWsPrefs();
  try {
    const r = await fetch(api("/api/wscheck", "&w=" + encodeURIComponent($("ws").value)), { cache: "no-store" }).then((x) => x.json());
    $("ws-check").innerHTML = r.items.map((i) => '<li class="' + esc(i.level) + '" title="' + esc(i.fix || "") + '">' + esc(i.title) + (i.level !== "ok" && i.fix ? "：" + esc(i.fix) : "") + "</li>").join("");
  } catch {}
}
async function loadRecent() {
  try {
    const r = await fetch(api("/api/recent"), { cache: "no-store" }).then((x) => x.json());
    const sel = $("ws-recent");
    sel.innerHTML = '<option value="">' + (r.recent.length ? "最近用過的資料夾…" : "還沒有用過的資料夾") + "</option>" +
      r.recent.map((x) => '<option translate="no" value="' + esc(x.path) + '">' + esc(x.path) + (x.exists ? "" : (window.SoLang ? SoLang.t("（已不存在）") : "（已不存在）")) + "</option>").join("");
  } catch {}
}
function setWs(p) { $("ws").value = p; refresh(); checkWs(); toast("工作資料夾：" + p, "ok"); }
$("ws-recent").addEventListener("change", (e) => { if (e.target.value) setWs(e.target.value); e.target.value = ""; });
let dirCur = "";
async function showDir(p) {
  const r = await fetch(api("/api/dirs", "&path=" + encodeURIComponent(p || "")), { cache: "no-store" }).then((x) => x.json());
  dirCur = r.path;
  $("dir-cur").textContent = r.path + (r.ok ? "" : "（打不開：" + r.error + "）");
  $("dir-up").disabled = !r.parent;
  $("dir-up").dataset.p = r.parent || "";
  $("dir-list").innerHTML = r.dirs.length ? r.dirs.map((d) => '<li><button type="button" data-d="' + esc(d) + '">📁 ' + esc(d) + "</button></li>").join("") : '<li class="hint" style="padding:8px 12px">（沒有子資料夾）</li>';
  $("dirbox").hidden = false;
}
$("dir-list").addEventListener("click", (e) => { const b = e.target.closest("button[data-d]"); if (b) showDir(dirCur + (dirCur.endsWith("/") || dirCur.endsWith("\\") ? "" : (dirCur.includes("\\") ? "\\" : "/")) + b.dataset.d); });
$("dir-up").addEventListener("click", () => showDir($("dir-up").dataset.p));
$("dir-cancel").addEventListener("click", () => { $("dirbox").hidden = true; });
$("dir-ok").addEventListener("click", () => { $("dirbox").hidden = true; setWs(dirCur); });
$("ws-browse").addEventListener("click", async () => {
  const b = $("ws-browse");
  b.disabled = true; b.textContent = "📁 等你選…";
  let r = null;
  try { r = await post("/api/pickdir", { start: $("ws").value }); } catch {}
  b.disabled = false; b.textContent = "📁 瀏覽…";
  if (r && r.ok && r.path) return setWs(r.path);
  if (r && r.cancelled) return;
  // 叫不出電腦的視窗：改在頁面裡選
  showDir("");
});
// 結案後從儀表板按「開新專案」回來：表單清空、換一個新資料夾（上次的紀錄都留著）
async function freshStart() {
  for (const id of ["goal", "prd", "proj", "imp", "checkurl"]) $(id).value = "";
  $("tpl").value = ""; $("devmode").value = "direct"; $("closemode").value = "ask"; $("learnmode").value = "off";
  prdTouched = projTouched = impTouched = true; $("prd-info").textContent = ""; prdChanged(); setPrdView("edit");
  document.querySelector("details.more").open = false;
  try {
    const r = await fetch(api("/api/newws"), { cache: "no-store" }).then((x) => x.json());
    if (r && r.name) { $("ws").value = r.name; }
  } catch {}
  document.body.classList.add("fresh");
  setTimeout(() => document.body.classList.remove("fresh"), 1600);
  const c = $("resumecard");
  c.hidden = false; c.classList.add("newbanner");
  c.innerHTML = "<h2>＋ 開新專案</h2><div>表單清空了，也幫你換了一個新的工作資料夾：<b class=\"mono\">" + esc($("ws").value) + "</b>（不想要可以改）。上一個專案的紀錄、報告都還在原本的資料夾。</div>";
  setTimeout(() => { c.classList.remove("newbanner"); }, 8000);
  try { history.replaceState(null, "", location.pathname + "?t=" + encodeURIComponent(token)); } catch {}
  toast("開新專案：寫下新的目標就可以開始", "ok");
  $("goal").focus();
  refresh(); checkWs();
}
// 自訂 AI 和登入方式的程式要放在下面這幾行「一打開就執行」的程式之前：
// 它們用 const 宣告的東西，在宣告之前被呼叫會讓整頁程式停掉（範本、模型、帳號都讀不出來）
${customUiJs()}
${AUTH_JS}
const isNew = new URLSearchParams(location.search).get("new") === "1";
adapt(); drawDevmode();
setTimeout(() => { adaptReady = true; }, 50);
loadRecent();
loadModels(false);
if (isNew) freshStart(); else { checkWs(); refresh(); }
drawAdvSum(); drawReady();
loadAccounts();
setInterval(refresh, 2500);
${SMOOTH_JS}
// 遮擋檢查：網址加 #overlap 才會跑（開發用）
${OVERLAP_JS}
${SKY_JS}
</script>
<script>${THEME_TOGGLE_JS}</script>
</body>
</html>`;
