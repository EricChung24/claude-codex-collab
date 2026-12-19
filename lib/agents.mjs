// ── 三位 AI 同事怎麼被「叫來上班」 ─────────────────────────────
// 每一輪 = 開一個子程序（像請同事接一張工單）：
//   Claude：claude -p --output-format stream-json …   （用你 Claude 方案的額度）
//   Codex ：codex exec --json …                       （用你 ChatGPT 方案的額度）
//   Gemini：gemini -p … --output-format stream-json   （用你 Google 帳號的方案額度）
// 工單內容（prompt）一律從 stdin 送進去，不放在命令列參數裡，
// 這樣 Windows 上中文、引號、換行都不會被 cmd.exe 弄壞。

import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";
import { binOverrideHint, geminiPlanNote, installHint, looksNotFound, plainLoginHint } from "./hints.mjs";
import { LL } from "./lang.mjs";
import { spawnPlan } from "./launch.mjs";
import { ProcTree } from "./proctree.mjs";
import { buildInvocation, stripAnsi } from "./custom-agents.mjs";
import { redact } from "./keystore.mjs";

// 按了停止之後最多等幾秒：AI 叫出來的程序如果還抓著輸出不放，就不等了，直接算停止
const STOP_WAIT_MS = Number(process.env.COLLAB_STOP_WAIT_MS ?? 6000);

const isWin = process.platform === "win32";

/** 角色能做的事：plan/review 只能看，code 可以改檔案 */
const ROLE_ZH = { ack: "讀規則", plan: "規劃", code: "實作", review: "審查", pm: "PM" };
const ROLE_EN = { ack: "rules", plan: "plan", code: "build", review: "review", pm: "PM" };
/** 角色名稱跟著語言走（每次讀都看目前語言） */
export const ROLE_LABEL = Object.fromEntries(Object.keys(ROLE_ZH).map((k) => [k, undefined]));
for (const k of Object.keys(ROLE_ZH)) Object.defineProperty(ROLE_LABEL, k, { enumerable: true, get: () => LL(ROLE_ZH[k], ROLE_EN[k]) });

/** 把子程序連同它叫出來的所有程序一起關掉（緊急停止用；細節見 proctree.mjs） */
export function killTree(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  new ProcTree(child, { intervalMs: 0 }).kill().catch(() => {});
}

// ─────────────────────────────────────────────────────────
// 共用：開子程序、一行一行讀 JSON 事件、即時印出來
// ─────────────────────────────────────────────────────────
// 寫紀錄檔：先攢起來，每 0.2 秒（或攢到 64KB）一次寫進去，
// 不要 AI 每吐一行就讓主程式停下來等硬碟（輸出很多時，終端機和儀表板會跟著卡）
function batchedLog(file) {
  let pend = "";
  let timer = null;
  const flush = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!pend) return;
    const s = pend;
    pend = "";
    try { appendFileSync(file, s); } catch { /* 寫不進去就算了，不影響 AI 工作 */ }
  };
  return {
    write(s) {
      pend += redact(s);
      if (pend.length >= 65536) flush();
      else if (!timer) { timer = setTimeout(flush, 200); timer.unref?.(); }
    },
    flush,
  };
}
const STDERR_KEEP = 64 * 1024; // 錯誤訊息只留最後 64KB，免得吃光記憶體

/**
 * 從 AI 印出來的一行 JSON 找用量（token）。只看「一輪結束」的那一行，免得重複算：
 *   Claude：type=result 的 usage、total_cost_usd；Codex：type=turn.completed 的 usage；Gemini：type=result 的 stats
 */
export function usageOf(ev) {
  if (!ev || typeof ev !== "object") return null;
  const n = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
  if (ev.type === "result" && ev.usage && typeof ev.usage === "object") {
    const u = ev.usage;
    return { in: n(u.input_tokens) + n(u.cache_creation_input_tokens) + n(u.cache_read_input_tokens), out: n(u.output_tokens), usd: Number.isFinite(Number(ev.total_cost_usd)) ? Number(ev.total_cost_usd) : null };
  }
  if (ev.type === "turn.completed" && ev.usage && typeof ev.usage === "object") return { in: n(ev.usage.input_tokens), out: n(ev.usage.output_tokens), usd: null };
  if (ev.type === "result" && ev.stats && typeof ev.stats === "object") {
    const st = ev.stats;
    const i = n(st.input_tokens ?? st.input ?? st.prompt_tokens);
    const o = n(st.output_tokens ?? st.output ?? st.candidates_tokens);
    const t = n(st.total_tokens);
    return { in: i || Math.max(0, t - o), out: o, usd: null };
  }
  return null;
}

function runProcess({ bin, args, cwd, prompt, env, logFile, onJsonLine, timeoutMs, signal, meter }) {
  return new Promise((resolve) => {
    const log = batchedLog(logFile);
    // Windows：先找到 claude / codex 的本體直接執行，不經 cmd.exe（見 launch.mjs）
    const plan = spawnPlan(bin, args);
    let child;
    try {
      child = spawn(plan.cmd, plan.args, { cwd, env: plan.env(env), shell: plan.shell, detached: !isWin, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    } catch (err) {
      return resolve({ code: -1, stderr: String(err), spawnError: true });
    }
    let buf = "";
    let stderr = "";
    let timedOut = false;
    let stopped = false;
    let settled = false;
    let forceTimer = null;
    const tree = new ProcTree(child).watch();
    const settle = (r) => {
      if (settled) return;
      settled = true;
      log.flush();
      clearTimeout(timer);
      clearTimeout(forceTimer);
      signal?.removeEventListener("abort", onAbort);
      if (stopped || timedOut) tree.kill().catch(() => {});
      else tree.release();
      resolve(r);
    };
    const halt = () => {
      tree.kill().catch(() => {});
      // 正常情況下程序一關，下面的 close 就會來；萬一被抓著不放，最多等 STOP_WAIT_MS 秒就自己收尾
      forceTimer = setTimeout(() => {
        for (const st of [child.stdout, child.stderr, child.stdin]) {
          try {
            st?.destroy();
          } catch {}
        }
        tree.kill().catch(() => {});
        settle({ code: null, stderr, timedOut, stopped, forced: true });
      }, STOP_WAIT_MS);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      halt();
    }, timeoutMs);
    const onAbort = () => {
      if (stopped || settled) return;
      stopped = true;
      halt();
    };
    if (signal?.aborted) onAbort();
    else signal?.addEventListener("abort", onAbort, { once: true });

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      buf += chunk;
      let nl;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = redact(buf.slice(0, nl).trim());
        buf = buf.slice(nl + 1);
        if (!line) continue;
        log.write(line + "\n");
        let obj = null;
        try {
          obj = JSON.parse(line);
        } catch {
          /* 不是 JSON 就原樣交給下面處理 */
        }
        if (meter && obj) {
          const u = usageOf(obj);
          if (u) meter(u);
        }
        onJsonLine(obj, line);
      }
    });
    child.stderr.on("data", (d) => {
      d = redact(String(d));
      stderr += d;
      if (stderr.length > STDERR_KEEP * 2) stderr = stderr.slice(-STDERR_KEEP);
      log.write("[stderr] " + d);
    });
    child.on("error", (err) => settle({ code: -1, stderr: stderr + String(err), spawnError: true }));
    child.on("close", (code) => {
      if (settled) return;
      if (buf.trim()) {
        const last = redact(buf.trim());
        log.write(last + "\n");
        let obj = null;
        try {
          obj = JSON.parse(last);
        } catch {}
        if (meter && obj) {
          const u = usageOf(obj);
          if (u) meter(u);
        }
        onJsonLine(obj, last);
      }
      settle({ code, stderr, timedOut, stopped });
    });

    child.stdin.on("error", () => {}); // 子程序提早結束時不要讓 Node 當掉
    child.stdin.end(prompt, "utf8");
  });
}

function short(s, n = 160) {
  s = String(s ?? "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n) + "…" : s;
}

const TOOL_LABEL = { claude: "Claude Code", codex: "Codex", gemini: "Gemini CLI" };

function loginHint(text, who) {
  // Windows 找不到指令時，cmd.exe 會說「不是內部或外部命令」
  const agent = String(who).toLowerCase();
  if (looksNotFound(text)) return `找不到 ${agent} 指令。${installHint(agent)}。${binOverrideHint(agent)}。`;
  if (/not (logged|signed) in|isn't signed in|please (log|sign) ?in|\/login|unauthori[sz]ed|401|auth|set an auth method|GEMINI_API_KEY/i.test(text)) {
    return LL(`看起來 ${TOOL_LABEL[agent] ?? who} 還沒登入：${plainLoginHint(agent)}，或用 node collab.mjs account login ${agent}，再試一次。${agent === "gemini" ? geminiPlanNote() + "。" : ""}`, `It looks like ${TOOL_LABEL[agent] ?? who} isn't signed in: ${plainLoginHint(agent)}, or use node collab.mjs account login ${agent}, then try again.${agent === "gemini" ? " " + geminiPlanNote() + "." : ""}`);
  }
  return "";
}

// ─────────────────────────────────────────────────────────
// Claude Code
// ─────────────────────────────────────────────────────────
export async function runClaude({ role, prompt, cwd, opts, say, logFile, signal }) {
  // 權限（opts.perm）：
  //   full（預設）：全開，不會停下來問；實作可以改檔案、跑任何指令，規劃/審查可以跑指令（例如跑測試）
  //   workspace：改檔案 + 跑指令（Claude Code 自己的權限檢查還在）
  //   edits：只能改檔案，不能跑指令
  const perm = opts.perm ?? (opts.allowShell ? "workspace" : "full");
  const shellTools = ["Bash", "PowerShell"]; // Windows 上 Claude Code 用 Git Bash（Bash）或 PowerShell 跑指令，兩個都列
  const tools = role === "code" ? ["Read", "Glob", "Grep", "Edit", "Write"] : role === "ack" ? ["Read"] : ["Read", "Glob", "Grep"];
  const readOnly = role === "ack" || role === "pm"; // 讀規則、PM：只看不改
  if (perm === "full" && !readOnly) tools.push(...shellTools, ...(role === "code" ? ["MultiEdit", "NotebookEdit", "WebFetch", "WebSearch", "TodoWrite"] : ["WebFetch", "TodoWrite"]));
  if (perm === "workspace" && role === "code") tools.push(...shellTools);

  const mode = perm === "full" && !readOnly ? "bypassPermissions" : role === "code" ? "acceptEdits" : "dontAsk";
  const args = [
    "-p",
    "--output-format", "stream-json",
    "--verbose",                       // stream-json 一定要配 --verbose
    "--tools", tools.join(","),        // 只給這個角色需要的工具
    // full：bypassPermissions = 全部自動同意
    // 規劃/審查（非 full）：dontAsk = 沒列在允許清單的動作一律拒絕（只能看）
    // 實作（非 full）：acceptEdits = 改檔案自動同意；跑指令要 workspace 權限
    "--permission-mode", mode,
    ...(mode !== "bypassPermissions" && role === "code" && perm === "workspace" ? ["--allowedTools", shellTools.join(",")] : []),
    // 資安防護：危險指令直接擋掉（Claude Code 的拒絕清單在任何權限下都有效）
    ...(opts.claudeDeny?.length && !readOnly ? ["--disallowedTools", opts.claudeDeny.join(",")] : []),
    "--no-session-persistence",        // 不把這些工單存進你的 Claude Code 歷史
    "--strict-mcp-config",             // 不載入你其他的 MCP 伺服器，行為比較好預測
    ...(opts.claudeModel ? ["--model", opts.claudeModel] : []),
  ];

  // 拿掉 API key：有設的話 Claude Code 會改走 API 計費，拿掉才會用你 /login 的方案帳號
  // 換帳號：opts.claudeEnv 會帶 CLAUDE_CONFIG_DIR（指到選的那個帳號的資料夾）
  const env = { ...process.env, ...(opts.claudeEnv ?? {}) };
  delete env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_AUTH_TOKEN;
  // API key 模式（你自己打開才會有）：金鑰只放進這個子程序的環境變數
  if (opts.claudeKey) env.ANTHROPIC_API_KEY = opts.claudeKey;

  let finalText = "";
  let lastAssistantText = "";
  let isError = false;

  const res = await runProcess({
    bin: opts.claudeBin, args, cwd, prompt, env, logFile, signal, meter: opts.meter && ((u) => opts.meter("Claude", u)),
    timeoutMs: opts.timeoutMs,
    onJsonLine(ev, raw) {
      if (!ev) return say(raw);
      if (ev.type === "assistant" && Array.isArray(ev.message?.content)) {
        for (const block of ev.message.content) {
          if (block.type === "text" && block.text?.trim()) {
            lastAssistantText = block.text;
            say(block.text.trim());
          } else if (block.type === "tool_use") {
            const inp = block.input ?? {};
            const target = inp.file_path ?? inp.path ?? inp.pattern ?? inp.command ?? "";
            say(`🔧 ${block.name} ${short(target, 100)}`, "dim");
          }
        }
      } else if (ev.type === "result") {
        finalText = typeof ev.result === "string" ? ev.result : "";
        isError = Boolean(ev.is_error) || (ev.subtype && ev.subtype !== "success");
      }
    },
  });

  const text = (finalText || lastAssistantText).trim();
  if (res.spawnError) {
    return { ok: false, exitCode: null, text: "", error: `找不到 Claude Code（${opts.claudeBin}）。${installHint("claude")}。${binOverrideHint("claude")}。\n${short(res.stderr, 300)}` };
  }
  if (res.stopped) return { ok: false, stopped: true, exitCode: res.code, text, error: LL("已緊急停止", "Emergency-stopped") };
  if (res.timedOut) return { ok: false, exitCode: res.code, text, error: LL(`Claude 超過 ${opts.timeoutMs / 60000} 分鐘沒做完，已停止。`, `Claude didn't finish within ${opts.timeoutMs / 60000} minutes and was stopped.`) };
  if (res.code !== 0 || isError || !text) {
    const detail = `${text}\n${res.stderr}`;
    return { ok: false, exitCode: res.code, text, error: `${LL(`Claude 這一輪失敗（exit ${res.code}）。`, `Claude failed this turn (exit ${res.code}). `)}${loginHint(detail, "claude")}\n${short(detail, 400)}` };
  }
  return { ok: true, exitCode: res.code, text };
}

// ─────────────────────────────────────────────────────────
// OpenAI Codex CLI
// ─────────────────────────────────────────────────────────
export async function runCodex({ role, prompt, cwd, opts, say, logFile, signal }) {
  const args = [
    "exec",
    "--json",                          // 每個事件一行 JSON，方便即時顯示
    "--skip-git-repo-check",           // 工作資料夾不一定是 git 專案
    "--ephemeral",                     // 不存 session 檔
    // full（預設）：danger-full-access，不會停下來問；其他：實作 workspace-write（只能改工作資料夾），規劃/審查 read-only
    // 資安防護打開時，實作也用 workspace-write（只能寫工作資料夾，預設不能連網路）
    "--sandbox", (opts.perm ?? (opts.allowShell ? "workspace" : "full")) === "full" && !opts.secure && role !== "ack" && role !== "pm" ? "danger-full-access" : role === "code" ? "workspace-write" : "read-only",
    ...(opts.codexModel ? ["--model", opts.codexModel] : []),
    "-",                               // 工單從 stdin 讀
  ];

  // 拿掉 API key：讓 Codex 用你 `codex login` 的 ChatGPT 方案帳號
  // 換帳號：opts.codexEnv 會帶 CODEX_HOME（指到選的那個帳號的資料夾）
  const env = { ...process.env, ...(opts.codexEnv ?? {}) };
  delete env.CODEX_API_KEY;
  delete env.OPENAI_API_KEY;
  if (opts.codexKey) env.CODEX_API_KEY = env.OPENAI_API_KEY = opts.codexKey;

  let lastMessage = "";
  let failMsg = "";

  const res = await runProcess({
    bin: opts.codexBin, args, cwd, prompt, env, logFile, signal, meter: opts.meter && ((u) => opts.meter("Codex", u)),
    timeoutMs: opts.timeoutMs,
    onJsonLine(ev, raw) {
      if (!ev) return say(raw, "dim");
      const item = ev.item;
      if (ev.type === "item.completed" && item) {
        switch (item.type) {
          case "agent_message":
          case "agentMessage":
            if (item.text?.trim()) {
              lastMessage = item.text;
              say(item.text.trim());
            }
            break;
          case "reasoning":
            if (item.text?.trim()) say(`💭 ${short(item.text, 140)}`, "dim");
            break;
          case "command_execution":
          case "commandExecution": {
            const code = item.exit_code ?? item.exitCode;
            say(`🔧 $ ${short(item.command, 120)}${code !== undefined && code !== null ? `  (exit ${code})` : ""}`, "dim");
            break;
          }
          case "file_change":
          case "fileChange":
            for (const c of item.changes ?? []) {
              const kind = typeof c.kind === "string" ? c.kind : c.kind?.type ?? "change";
              say(`📝 ${kind} ${c.path}`, "dim");
            }
            break;
          case "todo_list":
          case "todoList":
            say(`📋 ${(item.items ?? []).map((t) => `${t.completed ? "✓" : "○"} ${t.text}`).join("  ")}`, "dim");
            break;
          case "error":
            say(`⚠ ${item.message}`, "dim");
            break;
        }
      } else if (ev.type === "turn.failed") {
        failMsg = ev.error?.message ?? JSON.stringify(ev.error ?? ev);
      } else if (ev.type === "error") {
        failMsg = ev.message ?? JSON.stringify(ev);
      }
    },
  });

  const text = lastMessage.trim();
  if (res.spawnError) {
    return { ok: false, exitCode: null, text: "", error: `找不到 Codex（${opts.codexBin}）。${installHint("codex")}。${binOverrideHint("codex")}。\n${short(res.stderr, 300)}` };
  }
  if (res.stopped) return { ok: false, stopped: true, exitCode: res.code, text, error: LL("已緊急停止", "Emergency-stopped") };
  if (res.timedOut) return { ok: false, exitCode: res.code, text, error: LL(`Codex 超過 ${opts.timeoutMs / 60000} 分鐘沒做完，已停止。`, `Codex didn't finish within ${opts.timeoutMs / 60000} minutes and was stopped.`) };
  if (res.code !== 0 || failMsg || !text) {
    const detail = `${failMsg}\n${res.stderr}`;
    return { ok: false, exitCode: res.code, text, error: `${LL(`Codex 這一輪失敗（exit ${res.code}）。`, `Codex failed this turn (exit ${res.code}). `)}${loginHint(detail, "codex")}\n${short(detail, 400)}` };
  }
  return { ok: true, exitCode: res.code, text };
}

// ─────────────────────────────────────────────────────────
// Google Gemini CLI
// ─────────────────────────────────────────────────────────
// 工單從 stdin 送進去，-p 只放一句「照上面的工單做」（-p 的內容會接在 stdin 後面）。
// 權限：full（預設）→ --approval-mode yolo（全部自動同意）
//       其他：實作 auto_edit（改檔案自動同意；指令會被拒絕），規劃/審查/讀規則/PM plan（只能看）
// 注意：Gemini CLI 沒有「只能改工作資料夾」的沙盒（要 Docker），workspace 權限在 Gemini 等於 edits。
export async function runGemini({ role, prompt, cwd, opts, say, logFile, signal }) {
  const perm = opts.perm ?? (opts.allowShell ? "workspace" : "full");
  const readOnly = role === "ack" || role === "pm";
  const mode = perm === "full" && !readOnly ? "yolo" : role === "code" ? "auto_edit" : "plan";
  const base = [
    "-p", LL("依照上面（stdin）的工單內容執行，最後用文字完整回報。", "Do the work in the ticket above (stdin), then report fully in text."),
    "--output-format", "stream-json",
    "--approval-mode", mode,
    ...(opts.geminiModel && opts.geminiModel !== "auto" ? ["--model", opts.geminiModel] : []),
  ];

  // 拿掉 API 金鑰：讓 Gemini 用你 Google 帳號登入的方案（要用金鑰請設 COLLAB_GEMINI_KEEP_KEYS=1）
  // 換帳號：opts.geminiEnv 會帶 GEMINI_CLI_HOME（指到選的那個帳號的資料夾）
  const env = { ...process.env, ...(opts.geminiEnv ?? {}) };
  if (process.env.COLLAB_GEMINI_KEEP_KEYS !== "1") {
    delete env.GEMINI_API_KEY;
    delete env.GOOGLE_API_KEY;
  }
  if (opts.geminiKey) {
    env.GEMINI_API_KEY = opts.geminiKey;
    env.GEMINI_DEFAULT_AUTH_TYPE = "gemini-api-key";
  }

  const attempt = async (args) => {
    const segs = [""]; // 一段一段的回覆（中間被工具呼叫隔開）
    let plain = "";
    let failMsg = "";
    let resultStatus = "";
    const flush = () => {
      const cur = segs[segs.length - 1];
      if (cur.trim()) {
        say(cur.trim());
        segs.push("");
      }
    };
    const res = await runProcess({
      bin: opts.geminiBin, args, cwd, prompt, env, logFile, signal, meter: opts.meter && ((u) => opts.meter("Gemini", u)),
      timeoutMs: opts.timeoutMs,
      onJsonLine(ev, raw) {
        if (!ev || typeof ev !== "object") {
          // 舊版不認得 stream-json 時，輸出就是一般文字
          plain += raw + "\n";
          return say(raw);
        }
        const type = ev.type;
        if (type === "message") {
          if ((ev.role ?? "assistant") !== "assistant") return;
          const t = typeof ev.content === "string" ? ev.content : Array.isArray(ev.content) ? ev.content.map((c) => c?.text ?? "").join("") : String(ev.text ?? "");
          if (ev.delta === false && segs[segs.length - 1]) flush();
          segs[segs.length - 1] += t;
          return;
        }
        flush();
        if (type === "tool_use") {
          const p = ev.parameters ?? ev.args ?? ev.input ?? {};
          const target = p.file_path ?? p.absolute_path ?? p.path ?? p.pattern ?? p.command ?? p.dir_path ?? "";
          say(`🔧 ${ev.tool_name ?? ev.name ?? "tool"} ${short(target, 100)}`, "dim");
        } else if (type === "tool_result") {
          if (String(ev.status ?? "").toLowerCase() === "error") say(`⚠ ${short(ev.error?.message ?? ev.output ?? "工具失敗", 140)}`, "dim");
        } else if (type === "error") {
          const m = ev.message ?? ev.error?.message ?? JSON.stringify(ev);
          if (String(ev.severity ?? "error").toLowerCase() === "warning") say(`⚠ ${short(m, 140)}`, "dim");
          else failMsg = m;
        } else if (type === "result") {
          resultStatus = String(ev.status ?? "").toLowerCase();
          if (resultStatus === "error" || ev.error) failMsg = failMsg || ev.error?.message || JSON.stringify(ev.error ?? ev);
        }
      },
    });
    flush();
    const parts = segs.map((x) => x.trim()).filter(Boolean);
    const text = (parts[parts.length - 1] && parts[parts.length - 1].length > 200 ? parts[parts.length - 1] : parts.join("\n\n")) || plain.trim();
    return { res, text, failMsg };
  };

  let { res, text, failMsg } = await attempt(opts.geminiSkipTrust === false ? base : [...base, "--skip-trust"]);
  // 比較舊的 Gemini CLI 不認得 --skip-trust：拿掉再試一次
  if (!res.stopped && !res.timedOut && !res.spawnError && res.code !== 0 && !text && /skip-trust/i.test(res.stderr) && /unknown|unrecognized|not (allowed|supported)|invalid/i.test(res.stderr)) {
    opts.geminiSkipTrust = false;
    ({ res, text, failMsg } = await attempt(base));
  }

  if (res.spawnError) {
    return { ok: false, exitCode: null, text: "", error: `找不到 Gemini CLI（${opts.geminiBin}）。${installHint("gemini")}。${binOverrideHint("gemini")}。\n${short(res.stderr, 300)}` };
  }
  if (res.stopped) return { ok: false, stopped: true, exitCode: res.code, text, error: LL("已緊急停止", "Emergency-stopped") };
  if (res.timedOut) return { ok: false, exitCode: res.code, text, error: LL(`Gemini 超過 ${opts.timeoutMs / 60000} 分鐘沒做完，已停止。`, `Gemini didn't finish within ${opts.timeoutMs / 60000} minutes and was stopped.`) };
  if (res.code !== 0 || failMsg || !text) {
    const detail = `${failMsg}\n${res.stderr}`;
    const why = res.code === 53 ? LL("對話輪數到上限了。", "Hit the conversation turn limit. ") : res.code === 42 ? LL("輸入有問題。", "The input had a problem. ") : "";
    return { ok: false, exitCode: res.code, text, error: `${LL(`Gemini 這一輪失敗（exit ${res.code}）。`, `Gemini failed this turn (exit ${res.code}). `)}${why}${loginHint(detail, "gemini")}\n${short(detail, 400)}` };
  }
  return { ok: true, exitCode: res.code, text };
}

// ─────────────────────────────────────────────────────────
// Mock：不用安裝、不用登入，看整個流程怎麼跑
// 規劃 → 實作（真的寫一個檔案到工作資料夾）→ 審查第一次退件 → 修正 → 通過
// ─────────────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ─────────────────────────────────────────────────────────
// 自訂 AI：使用者填的一行指令（見 custom-agents.mjs）
// ─────────────────────────────────────────────────────────
// SoCollab 不知道這位 AI 有哪些權限設定，所以沒辦法讓規劃/審查「只能看」；
// 每一棒做完照樣會檢查受保護的檔案、一次刪很多檔案、像金鑰的字串。
const CUSTOM_TEXT_MAX = 60000;
export async function runCustom({ role, prompt, cwd, opts, say, logFile, signal, agent }) {
  const a = agent ?? opts.customAgent;
  const inv = buildInvocation(a, prompt, { tag: role });
  let text = "";
  try {
    const res = await runProcess({
      bin: inv.bin, args: inv.args, cwd, prompt: inv.stdin, env: { ...process.env }, logFile, signal,
      timeoutMs: opts.timeoutMs,
      onJsonLine(_ev, raw) {
        const line = stripAnsi(raw).trimEnd();
        if (!line.trim()) return;
        text += line + "\n";
        if (text.length > CUSTOM_TEXT_MAX * 2) text = text.slice(-CUSTOM_TEXT_MAX);
        say(line);
      },
    });
    text = text.trim().slice(-CUSTOM_TEXT_MAX);
    if (res.spawnError) return { ok: false, exitCode: -1, text: "", error: LL(`找不到 ${a.name} 的指令「${a.bin}」：確認它裝好了、在終端機打 ${a.bin} 叫得出來，或在指令裡寫完整路徑。\n${short(res.stderr, 300)}`, `Couldn't start ${a.name}'s command "${a.bin}": make sure it's installed and runs when you type ${a.bin} in a terminal, or put its full path in the command.\n${short(res.stderr, 300)}`) };
    if (res.stopped) return { ok: false, stopped: true, exitCode: res.code, text, error: LL("已停止", "Stopped") };
    if (res.timedOut) return { ok: false, timedOut: true, exitCode: res.code, text, error: LL(`${a.name} 超過時間沒做完`, `${a.name} ran out of time`) };
    if (res.code !== 0) {
      const detail = (res.stderr || text || "").trim();
      if (looksNotFound(detail) || res.code === (process.platform === "win32" ? 9009 : 127)) return { ok: false, exitCode: res.code, text, error: LL(`找不到 ${a.name} 的指令「${a.bin}」：確認它裝好了，或在指令裡寫完整路徑。`, `Couldn't find ${a.name}'s command "${a.bin}": make sure it's installed, or put its full path in the command.`) };
      return { ok: false, exitCode: res.code, text, error: `${LL(`${a.name} 這一輪失敗（exit ${res.code}）。`, `${a.name} failed this turn (exit ${res.code}). `)}\n${short(detail, 400)}` };
    }
    if (!text) return { ok: false, exitCode: 0, text: "", error: LL(`${a.name} 沒有回報任何文字。它要把結果印在終端機上（stdout），SoCollab 才收得到。`, `${a.name} printed nothing. It has to print its result to the terminal (stdout) for SoCollab to get it.`) };
    return { ok: true, exitCode: 0, text };
  } finally {
    if (inv.file) { try { (await import("node:fs")).rmSync(inv.file, { force: true }); } catch {} }
  }
}

export async function runMock({ role, prompt, cwd, say, logFile, roundNo, signal, workerIndex = 0 }) {
  const { writeFileSync, existsSync, readFileSync } = await import("node:fs");
  const path = await import("node:path");
  // 每行間隔（毫秒），測試緊急停止時可以調慢；COLLAB_MOCK_WORKER_DELAY="2:700" 讓 2 號分身特別慢（量子代理等待用）
  const perWorker = Object.fromEntries(String(process.env.COLLAB_MOCK_WORKER_DELAY || "").split(",").map((x) => x.split(":").map(Number)).filter(([a, b]) => a > 0 && b > 0));
  const delay = (workerIndex && perWorker[workerIndex]) || Number(process.env.COLLAB_MOCK_DELAY) || 250;
  const goal = /(?:目標：|Goal: )(.*)/.exec(prompt)?.[1]?.trim() ?? LL("（未提供）", "(not given)");
  const lines = [];
  const emit = async (t, style) => {
    await sleep(delay);
    if (signal?.aborted) throw new Error("STOPPED");
    appendFileSync(logFile, JSON.stringify({ mock: true, text: t }) + "\n");
    say(t, style);
    if (style !== "dim") lines.push(t);
  };

  try {
    if (role === "ack") {
      await emit(`🔧 Read .collab/RULES.md`, "dim");
      await emit(LL(`（示範）我讀過規則了：只在工作資料夾裡工作、不碰 .collab、不連外部服務、不放密碼。\nRULES-ACK`, `(demo) I've read the rules: work only in the workspace, leave .collab alone, no outside services, no passwords.\nRULES-ACK`));
    } else if (role === "code" && workerIndex > 1) {
      // 模擬的子代理：各自寫一個小檔案（不跟 1 號搶同一個檔案）
      const title = /(?:你的子任務|Your sub-task)\n(.*)/.exec(prompt)?.[1]?.trim() ?? LL(`子任務 ${workerIndex}`, `Sub-task ${workerIndex}`);
      await emit(LL(`💭 我是 ${workerIndex} 號分身，負責：${title}`, `💭 I'm helper #${workerIndex}, working on: ${title}`), "dim");
      // 有說好負責的 .md 檔就寫那個（照分工走），沒有就寫 part-N.md
      const own = /(?:你負責的檔案（只有你能改）：|Files you own \(only you may change them\): )(.*)/.exec(prompt)?.[1]?.split(/、|, /).map((f) => f.trim()).find((f) => /^[\w.-]+\.md$/.test(f));
      const fname = own || `part-${workerIndex}.md`;
      writeFileSync(path.join(cwd, fname), LL(`# ${title}\n\n（示範）${workerIndex} 號子代理做的部分。\n`, `# ${title}\n\n(demo) The part done by sub-agent #${workerIndex}.\n`), "utf8");
      await emit(`📝 add ${fname}`, "dim");
      await emit(LL(`（示範）${workerIndex} 號完成：${title}，新增 ${fname}。`, `(demo) #${workerIndex} done: ${title}; added ${fname}.`));
    } else if (role === "plan") {
      await emit(`🔧 Glob **/*`, "dim");
      await emit(LL(`（示範）我看過資料夾了。計畫如下：`, `(demo) I've looked at the folder. Here's the plan:`));
      await emit(LL(`1. 建立 index.html，標題寫「${goal}」。\n2. 用一小段 JavaScript 顯示今天的日期。\n3. 驗收標準：打開 index.html 看得到標題和日期。`, `1. Create index.html with the title "${goal}".\n2. Show today's date with a little JavaScript.\n3. Acceptance: opening index.html shows the title and the date.`));
      // 示範：清單裡有 date-format 這個 skill 時，顯示日期那一項標上它
      const sk = /^- date-format[:：]/m.test(prompt) ? LL("（skill：date-format）", " (skill: date-format)") : "";
      // 品質守門打開時，規劃會被要求寫每個模組負責的檔案
      const wantFields = /「檔案：|"Files: </.test(prompt);
      const fa = wantFields ? LL("\n檔案：index.html, style.css\n介面：頁面本身（沒有給別的模組呼叫的程式）", "\nFiles: index.html, style.css\nInterface: the page itself (no code other modules call)") : "";
      const fb = wantFields ? LL("\n檔案：*.md, check-date.mjs", "\nFiles: *.md, check-date.mjs") : "";
      // 蜂群：女王會被要求寫模組的測試指令（假規劃者用一定會過的 node --version）
      const queen = /你是女王|you are the queen/.test(prompt);
      const ta = queen ? LL("\n測試：node --version", "\nTest: node --version") : "";
      const suggest = /SKILL-SUGGEST/.test(prompt) && !/^- release-notes[:：]/m.test(prompt) ? LL("\nSKILL-SUGGEST: release-notes | 結案時想自動整理更新紀錄", "\nSKILL-SUGGEST: release-notes | we'd like release notes written at close-out") : "";
      await emit(LL(`任務清單：\n### A 畫面與前端${fa}${ta}\n- [ ] A01 建立頁面和標題\n- [ ] A02 顯示今天日期${sk}\n### B 測試與文件${fb}\n- [ ] B01 使用說明\n- [ ] B02 測試清單${suggest}`, `Task list:\n### A Screens & front end${fa}${ta}\n- [ ] A01 Page and title\n- [ ] A02 Show today's date${sk}\n### B Tests & docs${fb}\n- [ ] B01 How-to\n- [ ] B02 Test checklist${suggest}`));
      await emit(LL(`給實作者的指示：照上面三步做，做完逐項帶案號回報改了哪些檔案。`, `Instructions for the builder: follow the three steps above, then report which files changed, item by item with case IDs.`));
      if (prompt.includes("```subtasks")) {
        await emit("```subtasks\n" + JSON.stringify([
          { title: LL("A01 A02 頁面和日期", "A01 A02 Page and date"), module: "A", role: LL("前端", "front end"), ids: ["A01", "A02"], deps: [], detail: LL("建立 index.html，顯示標題和今天日期", "Create index.html showing the title and today's date"), files: ["index.html", "style.css"] },
          { title: LL("B01 使用說明", "B01 How-to"), module: "B", role: LL("文件", "docs"), ids: ["B01"], deps: [], detail: LL("寫一份使用說明", "Write a short how-to"), files: ["part-2.md"] },
          // 流水線的規劃說明要求「只有真的需要別份的檔案才標依賴」：假規劃者照做，測試清單照需求同時寫（量等待時可以用 COLLAB_MOCK_KEEP_DEPS=1 保留依賴）
          /沒有別份做好的檔案就完全沒辦法開始|truly can't start without/.test(prompt) && !process.env.COLLAB_MOCK_KEEP_DEPS
            ? { title: LL("B02 測試清單", "B02 Test checklist"), module: "B", role: LL("測試", "tests"), ids: ["B02"], deps: [], detail: LL("照需求和頁面的介面（標題、日期的位置）同時列出手動測試步驟", "List manual test steps from the requirements and the page's interface (where the title and date go), at the same time"), files: ["part-3.md"] }
            : { title: LL("B02 測試清單", "B02 Test checklist"), module: "B", role: LL("測試", "tests"), ids: ["B02"], deps: [1], detail: LL("等頁面做好，再照它列出手動測試步驟", "Once the page is done, list manual test steps for it"), files: ["part-3.md"] },
        ]) + "\n```");
      }
    } else if (role === "code") {
      const file = path.join(cwd, "index.html");
      const fixed = existsSync(file) && readFileSync(file, "utf8").includes("<h1>");
      await emit(fixed ? LL(`💭 審查者說少了日期，我補上。`, `💭 The reviewer says the date is missing; adding it.`) : LL(`💭 先寫頁面骨架。`, `💭 Writing the page skeleton first.`), "dim");
      const html = fixed
        ? `<!doctype html>\n<meta charset="utf-8">\n<title>${goal}</title>\n<link rel="stylesheet" href="style.css">\n<h1>${goal}</h1>\n<p id="d"></p>\n<script>document.getElementById("d").textContent = new Date().toLocaleDateString(${JSON.stringify(LL("zh-TW", "en-US"))});</script>\n`
        : `<!doctype html>\n<meta charset="utf-8">\n<title>${goal}</title>\n<link rel="stylesheet" href="style.css">\n<h1>${goal}</h1>\n`;
      writeFileSync(file, html, "utf8");
      await emit(`📝 ${fixed ? "update" : "add"} index.html`, "dim");
      if (!fixed) {
        writeFileSync(path.join(cwd, "style.css"), "body { font-family: sans-serif; }\n", "utf8");
        await emit(`📝 add style.css`, "dim");
        // 測試資安防護：跑一個危險指令清單上的指令（只是印出來，不會真的跑）、加一個新套件
        if (process.env.COLLAB_MOCK_DANGER) {
          await emit(`🔧 Bash git push origin main`, "dim");
          writeFileSync(path.join(cwd, "package.json"), JSON.stringify({ name: "demo", dependencies: { "left-pad": "^1.3.0" } }, null, 2), "utf8");
          await emit(`📝 add package.json`, "dim");
        }
        // 測試用：一次多出很多檔案（像建了虛擬環境），檢查報告和結案不會卡住
        const bulk = Math.min(20000, Number(process.env.COLLAB_MOCK_BULK || 0));
        if (bulk > 0) {
          const { mkdirSync } = await import("node:fs");
          mkdirSync(path.join(cwd, ".venv", "lib"), { recursive: true });
          for (let i = 0; i < bulk; i++) writeFileSync(path.join(cwd, ".venv", "lib", `m${i}.py`), `# ${i}\n` + "x = 1\n".repeat(40), "utf8");
        }
      }
      await emit(fixed ? LL(`（示範）**A02 完成：**在 [index.html](<index.html:5>) 補上今天日期，用 \`toLocaleDateString\` 顯示。\n\n本輪只改了 \`index.html\`，沒有剩下沒做的項目。`, `(demo) **A02 done:** added today's date in [index.html](<index.html:5>), shown with \`toLocaleDateString\`.\n\nThis turn only changed \`index.html\`; nothing is left open.`) : LL(`（示範）A01 完成：建立了 index.html（標題）和 style.css。A02 還差：日期功能還沒做。`, `(demo) A01 done: created index.html (title) and style.css. A02 still missing: the date isn't done yet.`));
    } else {
      await emit(`🔧 Read index.html`, "dim");
      if (roundNo === 1) {
        await emit(LL(`（示範）標題有了，但頁面沒有顯示今天的日期，不符合驗收標準。\n### A 畫面與前端\n- [x] A01 建立頁面和標題\n- [ ] A02 顯示今天日期\n### B 測試與文件\n- [x] B01 使用說明\n- [x] B02 測試清單\nA02：要修正，加上顯示今天日期的 script。`, `(demo) The title is there, but the page doesn't show today's date, so it doesn't meet the acceptance criteria.\n### A Screens & front end\n- [x] A01 Page and title\n- [ ] A02 Show today's date\n### B Tests & docs\n- [x] B01 How-to\n- [x] B02 Test checklist\nA02: needs a fix; add a script that shows today's date.`));
      } else {
        await emit(LL(`（示範）我打開 \`index.html\` 實際看過一遍。\n\n## 結論：通過\n\n標題和日期都有了，**符合驗收標準**。\n\n| 案號 | 結果 | 依據 |\n|---|---|---|\n| A01 | 通過 | 有 \`<h1>\` 標題 |\n| A02 | 通過 | [index.html](<index.html:5>) 顯示今天日期 |\n| B01 | 通過 | 使用說明在 |\n| B02 | 通過 | 測試清單在 |\n\n### A 畫面與前端\n- [x] A01 建立頁面和標題\n- [x] A02 顯示今天日期\n### B 測試與文件\n- [x] B01 使用說明\n- [x] B02 測試清單\n\nAPPROVED`, `(demo) I opened \`index.html\` and checked it.\n\n## Verdict: pass\n\nThe title and the date are both there; **it meets the acceptance criteria**.\n\n| Case | Result | Evidence |\n|---|---|---|\n| A01 | Pass | has an \`<h1>\` title |\n| A02 | Pass | [index.html](<index.html:5>) shows today's date |\n| B01 | Pass | the how-to is there |\n| B02 | Pass | the test checklist is there |\n\n### A Screens & front end\n- [x] A01 Page and title\n- [x] A02 Show today's date\n### B Tests & docs\n- [x] B01 How-to\n- [x] B02 Test checklist\n\nAPPROVED`));
      }
    }
  } catch (err) {
    if (String(err?.message) === "STOPPED") return { ok: false, stopped: true, exitCode: null, text: lines.join("\n"), error: LL("已緊急停止", "Emergency-stopped") };
    throw err;
  }
  return { ok: true, exitCode: 0, text: lines.join("\n") };
}
