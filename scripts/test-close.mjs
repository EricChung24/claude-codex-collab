#!/usr/bin/env node
// 結案：按下去一定有回應、每一步看得到、不會無聲卡住
//   node scripts/test-close.mjs
// 不連網路、不叫真的 AI（用 --mock）。

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tmp = mkdtempSync(path.join(os.tmpdir(), "collab-close-"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const ok = (c, msg) => { console.log((c ? "✔ " : "✖ ") + msg); if (!c) bad++; };
const CLEAN = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/KEY|TOKEN|SECRET|PASSWORD/i.test(k)));

/** 跑一次假 AI，停在「階段成果」等你按結案 */
async function startRun(name, extra = [], { files = 0, closeLinger = "0", lang = "zh" } = {}) {
  const ws = path.join(tmp, name);
  mkdirSync(ws, { recursive: true });
  const port = 20000 + Math.floor(Math.random() * 20000);
  const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "--mock", "--no-open", "--lang", lang, "--port", String(port), ...extra, "-w", ws, "hello page"], {
    env: { ...CLEAN, COLLAB_MOCK_BULK: String(files), COLLAB_MOCK_DELAY: "20", NO_COLOR: "1", COLLAB_DASH_LINGER_MS: "300", COLLAB_CLOSE_LINGER_MS: closeLinger, COLLAB_ACCOUNTS_DIR: path.join(tmp, "home", "accounts") },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const run = { ws, child, out: "", exit: undefined };
  child.stdout.on("data", (d) => (run.out += d));
  child.stderr.on("data", (d) => (run.out += d));
  child.on("exit", (c) => (run.exit = c));
  for (let i = 0; i < 150 && !run.url; i++) { run.url = /http:\/\/127\.0\.0\.1:\d+\/\?t=[0-9a-f]+/.exec(run.out)?.[0]; await sleep(100); }
  if (!run.url) throw new Error("沒看到儀表板網址：\n" + run.out.slice(-1500));
  run.base = run.url.split("/?")[0];
  run.tok = run.url.split("t=")[1];
  run.state = () => fetch(`${run.base}/api/state?t=${run.tok}`, { signal: AbortSignal.timeout(60000) }).then((r) => r.json()).catch(() => null);
  run.post = (body) => fetch(`${run.base}/api/milestone?t=${run.tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) }).then((r) => r.json()).catch((e) => ({ err: String(e) }));
  let st;
  for (let i = 0; i < 600; i++) { st = await run.state(); if (st?.status === "milestone" && st.milestone && !st.milestone.busy) break; await sleep(200); }
  ok(st?.status === "milestone", `${name}：跑到階段成果，等你按結案`);
  return run;
}

/** 按結案，一路看進度，直到程式結束 */
async function closeAndWatch(run) {
  const t0 = Date.now();
  const r = await run.post({ action: "close" });
  const steps = [];
  let slowest = 0, last = null;
  while (run.exit === undefined && Date.now() - t0 < 120000) {
    const a = Date.now();
    const s = await run.state();
    slowest = Math.max(slowest, Date.now() - a);
    if (s) {
      last = s;
      const step = s.closing?.step;
      if (step && steps[steps.length - 1] !== step) steps.push(step);
    }
    await sleep(40);
  }
  return { r, steps, slowest, last, secs: (Date.now() - t0) / 1000 };
}

try {
  // ── 1. 中英文、守門、skill 各種組合：按下去有回應，一步一步走完，PDF 存好 ──
  for (const [name, extra, lang] of [["zh", [], "zh"], ["en-guard-skills", ["--guard", "--skills"], "en"], ["zh-workers", ["--claude-workers", "1", "--codex-workers", "1"], "zh"]]) {
    const run = await startRun(name, extra, { lang });
    const w = await closeAndWatch(run);
    ok(w.r.ok === true, `${name}：按結案馬上回「好」`);
    ok(["handoff", "cleanup", "html", "pdf", "done"].every((s) => w.steps.includes(s)), `${name}：儀表板看得到每一步（${w.steps.join(" → ")}）`);
    ok(w.last?.status === "closed" && w.last.closing?.step === "done" && w.last.closing.pdfOk === true && /^\.collab\/reports\/.+\.pdf$/.test(w.last.closing.pdf), `${name}：結案完成，告訴頁面 PDF 存在哪（${w.last?.closing?.pdf}）`);
    ok(w.slowest < 8000, `${name}：結案時儀表板一直有回應（最慢 ${(w.slowest / 1000).toFixed(1)} 秒）`);
    ok(run.exit === 0, `${name}：程式正常結束`);
    const reports = existsSync(path.join(run.ws, ".collab", "reports")) ? readdirSync(path.join(run.ws, ".collab", "reports")) : [];
    ok(reports.some((f) => f.endsWith(".pdf")), `${name}：PDF 真的存在工作資料夾`);
    const logLines = run.out.split("\n").filter((l) => /\[(結案|Close) \d\/4\]/.test(l));
    ok(logLines.length === 4, `${name}：終端機每一步都印一行（${logLines.length} 行）`);
    if (lang === "en") ok(logLines.every((l) => !/[\u4e00-\u9fff]/.test(l)), `${name}：英文模式的結案步驟全是英文`);
  }

  // ── 2. 再按一次、結案中拿 PDF、打開 PDF ──
  {
    const run = await startRun("again", [], { closeLinger: "20000" });
    const r1 = await run.post({ action: "close" });
    const r2 = await run.post({ action: "close" });
    ok(r1.ok && r2.ok, "結案中再按一次結案：一樣回「好」，不會說「現在不是看成果的時候」");
    let s;
    for (let i = 0; i < 600; i++) { s = await run.state(); if (s?.closing?.step === "done") break; await sleep(100); }
    ok(s?.closing?.pdfOk, "PDF 做好了");
    await sleep(800);
    ok(run.exit === undefined, "從儀表板按的結案：做好以後儀表板還開著，等頁面拿 PDF");
    const inl = await fetch(`${run.base}/api/report.pdf?inline=1&t=${run.tok}`, { signal: AbortSignal.timeout(20000) });
    const buf = Buffer.from(await inl.arrayBuffer());
    ok(inl.status === 200 && inl.headers.get("content-type") === "application/pdf" && /^inline/.test(inl.headers.get("content-disposition") ?? "") && !inl.headers.get("content-security-policy") && buf.subarray(0, 5).toString() === "%PDF-", "「在瀏覽器打開 PDF」：直接給 PDF，瀏覽器內建的檢視器打得開");
    const noTok = await fetch(`${run.base}/api/report.pdf?inline=1`, { signal: AbortSignal.timeout(5000) }).then((x) => x.status).catch(() => "closed");
    ok(noTok === 403 || noTok === 401, `沒有通行碼拿不到 PDF（${noTok}）`);
    const t0 = Date.now();
    while (run.exit === undefined && Date.now() - t0 < 16000) await sleep(100);
    ok(run.exit === 0 && Date.now() - t0 < 14000, `頁面拿到 PDF 以後 10 秒，程式自己結束（不用等滿；${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  }

  // ── 3. 幾千個檔案（像虛擬環境）也不會卡住 ──
  {
    const run = await startRun("many-files", [], { files: 3000 });
    const w = await closeAndWatch(run);
    ok(w.last?.closing?.pdfOk && run.exit === 0, `3000 個檔案：結案做得完（${w.secs.toFixed(1)} 秒）`);
    ok(w.slowest < 8000, `3000 個檔案：結案時儀表板一直有回應（最慢 ${(w.slowest / 1000).toFixed(1)} 秒；修之前會卡 27 秒以上）`);
    ok(!/m2999\.py/.test(run.out) && /等共 300\d 個/.test(run.out), "終端機不會把 3000 個檔名全部印出來");
    if (!/等共 300\d 個/.test(run.out)) console.log(run.out.split("\n").filter((l) => /\.venv/.test(l)).map((l) => l.slice(0, 300)).join("\n"));
  }

  // ── 4. 頁面上的程式 ──
  const pm = await import("../lib/pmui.mjs");
  const src = Object.values(pm).filter((v) => typeof v === "string").join("\n");
  ok(/act = async[\s\S]{0,200}mode !== "live"\) \{ toast\(/.test(src), "報告或展示版按結案：會跳出說明，不是沒反應");
  ok(/正在結案/.test(src) && /closeSteps\(cl\)/.test(src) && /CLOSE_STALL_MS = 45000/.test(src), "按下去馬上換成進度清單；同一步停超過 45 秒會說卡在哪一步");
  ok(/pmUi\.closeSent && !pmUi\.pdfAuto\) \{ pmUi\.pdfAuto = true; downloadPdf\(\)/.test(src), "PDF 做好自動下載");
  ok(/PDF 沒有做成：/.test(src) && /function msLost/.test(src), "PDF 沒做成、連線斷了：都會寫出原因");
  const ng = await import("../lib/netguard.mjs");
  ok(/AbortController/.test(ng.FETCH_GUARD_JS) && ng.FETCH_TIMEOUT_MS <= 60000, "網頁上每個請求都有時間上限，不會無聲一直等");
} catch (e) {
  ok(false, "測試出錯：" + (e?.stack ?? e));
} finally {
  try { rmSync(tmp, { recursive: true, force: true }); } catch {}
}
console.log(bad ? `\n✖ ${bad} 項沒過` : "\n✔ 全部通過");
process.exit(bad ? 1 : 0);
