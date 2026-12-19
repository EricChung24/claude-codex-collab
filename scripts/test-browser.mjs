#!/usr/bin/env node
// 真的開瀏覽器，把啟動頁、儀表板、PM 面板、結案後的每一個按鈕都按一次：
// 每一個按下去都要有反應（畫面變了、送出請求、跳出視窗或下載），而且頁面不能有程式錯誤。
//   npm i --no-save playwright && npx playwright install chromium
//   node scripts/test-browser.mjs            （沒裝 Playwright 會跳過）
//   COLLAB_REQUIRE_BROWSER=1 node scripts/test-browser.mjs   （CI 用：沒裝就算失敗）
// 不連網路、不叫真的 AI（用假 AI）。失敗時的截圖放在 test-artifacts/。

import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ART = path.join(ROOT, "test-artifacts");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const ok = (c, msg) => { console.log((c ? "✔ " : "✖ ") + msg); if (!c) bad++; };

let pw = null;
try { pw = await import("playwright"); } catch {}
if (!pw) {
  if (process.env.COLLAB_REQUIRE_BROWSER) { console.log("✖ 這裡要求一定要跑瀏覽器測試，但沒有裝 Playwright"); process.exit(1); }
  console.log("- 跳過瀏覽器測試：沒有裝 Playwright（npm i --no-save playwright && npx playwright install chromium）");
  process.exit(0);
}

const CLEAN = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/KEY|TOKEN|SECRET|PASSWORD/i.test(k)));
const tmp = mkdtempSync(path.join(os.tmpdir(), "collab-browser-"));
mkdirSync(ART, { recursive: true });
const browser = await pw.chromium.launch();
const procs = [];

// 這些按鈕另外測，或按了會離開這一頁／開系統視窗／停掉任務
const SKIP = new Set(["start", "stop", "pause", "ms-close", "ms-new", "newproj", "ws-browse", "job-stop", "replay-start", "lang-toggle"]);
const skipEl = (id) => SKIP.has(id) || /^acc-/.test(id);

/** 開一頁，記下頁面錯誤、彈出視窗、下載、對話框 */
async function openPage(url) {
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const ev = { errors: [], popups: 0, downloads: 0, dialogs: 0, choosers: 0, requests: 0 };
  page.on("pageerror", (e) => ev.errors.push(String(e?.message ?? e)));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource|ERR_ABORTED|net::/i.test(m.text())) ev.errors.push(m.text()); });
  page.on("dialog", (d) => { ev.dialogs++; d.dismiss().catch(() => {}); });
  page.on("download", () => ev.downloads++);
  page.on("filechooser", () => ev.choosers++);
  page.on("request", (r) => { if (!/\/api\/(events|state)/.test(r.url())) ev.requests++; });
  ctx.on("page", (p) => { ev.popups++; p.close().catch(() => {}); });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    window.__mut = 0;
    new MutationObserver((m) => (window.__mut += m.length)).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  });
  return { ctx, page, ev };
}

/** 把畫面上看得到、可以按的每一個按鈕都按一次，檢查有沒有反應 */
async function sweep(p, label) {
  const { page, ev } = p;
  const home = page.url();
  const seen = new Set();
  let pressed = 0;
  for (let round = 0; round < 3; round++) {
    const list = await page.$$eval("button, a.btn, a.tbtn, summary, [role=button], .tabs > *", (els) => els.map((el, i) => {
      el.setAttribute("data-sweep", String(i));
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      return { i, id: el.id || "", text: (el.innerText || el.getAttribute("aria-label") || el.title || "").trim().slice(0, 40), vis: r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none", dis: el.disabled || el.getAttribute("aria-disabled") === "true" };
    }));
    let fresh = 0;
    for (const b of list) {
      const key = b.id || b.text;
      if (!b.vis || b.dis || !key || seen.has(key) || skipEl(b.id)) continue;
      seen.add(key);
      fresh++;
      const before = { mut: await page.evaluate(() => window.__mut).catch(() => 0), req: ev.requests, pop: ev.popups, dl: ev.downloads, dg: ev.dialogs, fc: ev.choosers };
      try {
        await page.click(`[data-sweep="${b.i}"]`, { timeout: 3000 });
      } catch (e) {
        if (/not attached|detached|not visible|outside of the viewport|intercepts pointer/i.test(String(e))) continue; // 畫面剛好重畫或被蓋住，不算
        ok(false, `${label}：「${b.text || b.id}」按不到：${String(e).split("\n")[0]}`);
        continue;
      }
      await sleep(700);
      const mut = await page.evaluate(() => window.__mut).catch(() => before.mut + 1);
      const moved = page.url() !== home;
      const reacted = mut > before.mut || ev.requests > before.req || ev.popups > before.pop || ev.downloads > before.dl || ev.dialogs > before.dg || ev.choosers > before.fc || moved;
      pressed++;
      if (!reacted) {
        ok(false, `${label}：「${b.text || b.id}」${b.id ? `（#${b.id}）` : ""}按下去沒有任何反應`);
        await page.screenshot({ path: path.join(ART, `${label}-${(b.id || "btn").replace(/\W/g, "")}.png`) }).catch(() => {});
      }
      if (moved) {
        await page.goto(home, { waitUntil: "domcontentloaded" });
        await page.evaluate(() => { window.__mut = 0; new MutationObserver((m) => (window.__mut += m.length)).observe(document, { subtree: true, childList: true, attributes: true, characterData: true }); });
      }
      await page.keyboard.press("Escape").catch(() => {});
      await sleep(150);
    }
    if (!fresh) break; // 按了以後才出現的按鈕，下一輪再按
  }
  ok(pressed > 0, `${label}：按了 ${pressed} 個按鈕，每個都有反應`);
  ok(ev.errors.length === 0, `${label}：頁面沒有程式錯誤${ev.errors.length ? "：" + ev.errors.slice(0, 3).join(" | ") : ""}`);
}

async function waitFor(fn, ms, what) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await sleep(200); }
  ok(false, `等不到：${what}`);
  return false;
}

try {
  for (const lang of ["zh", "en"]) {
    const home = path.join(tmp, "home-" + lang);
    const port = 21000 + Math.floor(Math.random() * 20000);
    const ui = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "ui", "--no-open", "--port", String(port), "--lang", lang], {
      cwd: tmp,
      env: { ...CLEAN, COLLAB_TEST_MOCK: "1", COLLAB_ACCOUNTS_DIR: path.join(home, "accounts"), COLLAB_MOCK_DELAY: "60", COLLAB_DASH_LINGER_MS: "300", COLLAB_CLOSE_LINGER_MS: "30000", NO_COLOR: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    procs.push(ui);
    let out = "";
    ui.stdout.on("data", (d) => (out += d));
    ui.stderr.on("data", (d) => (out += d));
    let url;
    for (let i = 0; i < 150 && !url; i++) { url = /http:\/\/127\.0\.0\.1:\d+\/\?t=[0-9a-f]+/.exec(out)?.[0]; await sleep(100); }
    ok(Boolean(url), `${lang}：啟動頁開起來了`);
    if (!url) { console.log(out.slice(-1500)); continue; }

    // ── 啟動頁 ──
    const L = await openPage(url);
    await L.page.waitForSelector("#goal", { timeout: 15000 });
    await sleep(800);
    await sweep(L, `${lang}-launcher`);

    // 按「開始」：用假 AI 跑（測試時把請求加上 mock）
    await L.page.goto(url, { waitUntil: "domcontentloaded" });
    await L.page.route("**/api/start*", (route) => {
      let b = {};
      try { b = JSON.parse(route.request().postData() || "{}"); } catch {}
      route.continue({ postData: JSON.stringify({ ...b, mock: true, lang }) });
    });
    await L.page.fill("#goal", "hello page");
    await L.page.fill("#ws", path.join(tmp, "ws-" + lang));
    await L.page.selectOption("#guardmode", { index: 1 }).catch(() => {});
    await L.page.selectOption("#skillmode", { index: 1 }).catch(() => {});
    await L.page.selectOption("#pipemode", { index: lang === "en" ? 1 : 0 }).catch(() => {}); // 英文那次用流水線
    await L.page.selectOption("#swarmmode", { index: lang === "en" ? 0 : 1 }).catch(() => {}); // 中文那次開蜂群
    await L.page.selectOption("#securemode", { index: lang === "en" ? 0 : 1 }).catch(() => {}); // 中文那次開資安防護
    await L.page.click("#start");
    const went = await waitFor(async () => /\/\?t=/.test(L.page.url()) && L.page.url() !== url, 30000, `${lang}：按「開始」以後跳到儀表板`);
    if (!went) { await L.page.screenshot({ path: path.join(ART, `${lang}-start.png`) }).catch(() => {}); continue; }
    const dashUrl = L.page.url();
    await L.ctx.close();

    // ── 儀表板：等到「階段成果」，把每個按鈕按一次 ──
    const D = await openPage(dashUrl);
    const base = dashUrl.split("/?")[0], tok = new URL(dashUrl).searchParams.get("t");
    const state = () => fetch(`${base}/api/state?t=${tok}`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json());
    await waitFor(async () => { const s = await state(); return s.status === "milestone" && s.milestone && !s.milestone.busy; }, 90000, `${lang}：跑到階段成果`);
    await D.page.waitForSelector("#ms-close", { timeout: 15000 });

    // 冷卻和繼續：不在階段成果時才有；這裡只檢查按鈕存在
    await sweep(D, `${lang}-dashboard`);

    // ── 結案：按下去馬上有進度，做好自動下載 PDF ──
    const dl = D.page.waitForEvent("download", { timeout: 60000 }).catch(() => null);
    const t0 = Date.now();
    await D.page.click("#ms-close");
    const progress = await waitFor(() => D.page.$eval("#mspanel", (el) => /正在結案|Closing out/.test(el.innerText)), 2000, `${lang}：按結案 2 秒內出現「正在結案」進度`);
    if (progress) ok(Date.now() - t0 < 2000, `${lang}：按結案馬上換成進度（${Date.now() - t0} ms）`);
    const d = await dl;
    ok(Boolean(d), `${lang}：結案好了自動下載 PDF`);
    if (d) ok(/\.pdf$/.test(d.suggestedFilename()), `${lang}：下載的是 PDF（${d.suggestedFilename()}）`);
    const doneText = await D.page.$eval("#mspanel", (el) => el.innerText).catch(() => "");
    ok(/PDF 報告做好了|PDF report ready/.test(doneText), `${lang}：結案面板寫出 PDF 存在哪`);
    if (lang === "en") ok(!/[\u4e00-\u9fff]/.test(doneText.replace(/[\u4e00-\u9fff]+\.pdf/g, "")), "en：結案面板全是英文");
    const open = await D.page.$("#ms-open");
    ok(Boolean(open), `${lang}：有「在瀏覽器打開 PDF」`);
    if (open) {
      const href = await open.getAttribute("href");
      const r = await fetch(new URL(href, base).href, { signal: AbortSignal.timeout(20000) });
      ok(r.status === 200 && r.headers.get("content-type") === "application/pdf", `${lang}：「在瀏覽器打開 PDF」拿得到 PDF`);
    }
    await sweep(D, `${lang}-closed`);
    await D.page.screenshot({ path: path.join(ART, `${lang}-closed.png`) }).catch(() => {});
    await D.ctx.close();
    ui.kill();
  }
} catch (e) {
  ok(false, "測試出錯：" + (e?.stack ?? e));
} finally {
  await browser.close().catch(() => {});
  for (const p of procs) try { p.kill(); } catch {}
  try { rmSync(tmp, { recursive: true, force: true }); } catch {}
}
console.log(bad ? `\n✖ ${bad} 項沒過（截圖在 test-artifacts/）` : "\n✔ 全部通過");
process.exit(bad ? 1 : 0);
