// ── 用真的瀏覽器檢查網站 ─────────────────────────────────────
// 每次實作完，打開你指定的網址（或工作資料夾裡的 index.html），
// 截一張圖、記下頁面的錯誤，交給審查的那一位看。
//
// 只看不動：打開頁面、等它載入、截圖，不點按鈕、不填表單、不登入。
// 用的是 Playwright（另外裝，不是這個專案的相依套件）：
//   node collab.mjs browser install   會先問你，再裝到 ~/.claude-codex-collab/browser
// 電腦上有 Chrome 或 Edge 的話，會直接用它，不用另外下載瀏覽器。

import { createReadStream, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

export function browserDir(env = process.env) {
  return env.COLLAB_BROWSER_DIR ? path.resolve(env.COLLAB_BROWSER_DIR) : path.join(os.homedir(), ".claude-codex-collab", "browser");
}

/** 可能裝了 playwright 的地方 */
export function playwrightCandidates({ workspace, toolDir, env = process.env, platform = process.platform } = {}) {
  const exe = path.dirname(process.execPath);
  const list = [];
  if (env.COLLAB_PLAYWRIGHT) list.push(path.resolve(env.COLLAB_PLAYWRIGHT));
  const add = (dir) => dir && list.push(path.join(dir, "node_modules", "playwright"));
  add(browserDir(env));
  add(workspace);
  add(toolDir);
  if (platform === "win32") {
    add(path.join(env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "npm"));
    add(exe);
  } else {
    add(path.join(exe, "..", "lib"));
    for (const p of ["/opt/homebrew/lib", "/usr/local/lib", path.join(os.homedir(), ".npm-global", "lib")]) add(p);
  }
  if (env.NPM_CONFIG_PREFIX) add(platform === "win32" ? env.NPM_CONFIG_PREFIX : path.join(env.NPM_CONFIG_PREFIX, "lib"));
  return [...new Set(list)];
}

/** 找到並載入 playwright；找不到回傳 null */
export async function loadPlaywright(opts = {}) {
  for (const dir of playwrightCandidates(opts)) {
    if (!existsSync(path.join(dir, "package.json"))) continue;
    try {
      const req = createRequire(path.join(dir, "package.json"));
      const entry = req.resolve(dir);
      const mod = await import(pathToFileURL(entry).href);
      const pw = mod.chromium ? mod : mod.default;
      if (pw?.chromium) return { pw, from: dir };
    } catch {
      /* 壞掉的安裝：試下一個 */
    }
  }
  return null;
}

/** 啟動瀏覽器：先用 Playwright 自己的，沒有就用電腦上的 Chrome、Edge */
export async function launchBrowser(pw) {
  const errors = [];
  for (const [name, opts] of [["Chromium", {}], ["Chrome", { channel: "chrome" }], ["Edge", { channel: "msedge" }]]) {
    try {
      const browser = await pw.chromium.launch({ headless: true, ...opts });
      return { browser, name };
    } catch (err) {
      errors.push(`${name}：${String(err?.message ?? err).split("\n")[0]}`);
    }
  }
  return { browser: null, errors };
}

const TYPES = { ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2" };

/** 把工作資料夾開成一個只有自己看得到的小網站（127.0.0.1、只能讀、不能跑出資料夾） */
export function serveFolder(root) {
  const base = path.resolve(root);
  const server = http.createServer((req, res) => {
    let rel;
    try {
      rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    let file = path.resolve(base, "." + rel);
    const inside = path.relative(base, file);
    if (inside.startsWith("..") || path.isAbsolute(inside) || inside.split(path.sep).includes(".collab")) {
      res.writeHead(403).end();
      return;
    }
    try {
      if (statSync(file).isDirectory()) file = path.join(file, "index.html");
    } catch {}
    if (!existsSync(file)) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream", "cache-control": "no-store" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve({ url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(() => r())) }));
  });
}

/** 使用者給的目標：網址照用；其他當成工作資料夾裡的檔案（例如 index.html） */
export function describeTarget(target) {
  const t = String(target ?? "").trim();
  if (/^https?:\/\//i.test(t)) {
    const u = new URL(t);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
    return { kind: local ? "local" : "public", url: u.href };
  }
  return { kind: "file", file: t.replace(/^[\\/]+/, "") || "index.html" };
}

/**
 * 打開一次頁面，回傳檢查結果。不點、不填、不登入。
 * shotFile：截圖存哪裡（jpg）
 */
export async function checkSite({ pw, target, workspace, shotFile, timeoutMs = 30_000 }) {
  const t = describeTarget(target);
  let served = null;
  const out = { at: Date.now(), target: String(target), kind: t.kind, url: null, ok: false, title: "", status: null, loadMs: null, consoleErrors: [], pageErrors: [], badRequests: [], shot: null, browser: null };
  let url = t.url;
  if (t.kind === "file") {
    if (!existsSync(path.join(workspace, t.file))) {
      out.error = `工作資料夾裡還沒有 ${t.file}`;
      return out;
    }
    served = await serveFolder(workspace);
    url = `${served.url}/${t.file.split(/[\\/]/).map(encodeURIComponent).join("/")}`;
  }
  out.url = t.kind === "file" ? t.file : url;
  const { browser, name, errors } = await launchBrowser(pw);
  if (!browser) {
    await served?.close();
    out.error = "開不了瀏覽器";
    out.detail = errors;
    out.needBrowser = true;
    return out;
  }
  out.browser = name;
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: false, serviceWorkers: "block" });
    const page = await ctx.newPage();
    const keep = (arr, s) => { if (arr.length < 30) arr.push(String(s).slice(0, 300)); };
    page.on("console", (m) => { if (m.type() === "error") keep(out.consoleErrors, m.text()); });
    page.on("pageerror", (e) => keep(out.pageErrors, e?.message ?? e));
    page.on("response", (r) => { if (r.status() >= 400) keep(out.badRequests, `${r.status()} ${shortUrl(r.url(), served?.url)}`); });
    page.on("requestfailed", (r) => keep(out.badRequests, `失敗 ${shortUrl(r.url(), served?.url)}（${r.failure()?.errorText ?? ""}）`));
    page.on("dialog", (d) => d.dismiss().catch(() => {}));
    const t0 = Date.now();
    const resp = await page.goto(url, { waitUntil: "load", timeout: timeoutMs });
    out.loadMs = Date.now() - t0;
    out.status = resp ? resp.status() : null;
    await page.waitForTimeout(800); // 等一下晚一點才出現的錯誤
    out.title = (await page.title()).slice(0, 200);
    if (shotFile) {
      mkdirSync(path.dirname(shotFile), { recursive: true });
      await page.screenshot({ path: shotFile, type: "jpeg", quality: 70 });
      out.shot = path.basename(shotFile);
    }
    out.ok = (out.status == null || out.status < 400) && !out.pageErrors.length && !out.consoleErrors.length;
  } catch (err) {
    out.error = String(err?.message ?? err).split("\n")[0].slice(0, 300);
  } finally {
    await browser.close().catch(() => {});
    await served?.close();
  }
  return out;
}

function shortUrl(u, base) {
  const s = base && u.startsWith(base) ? u.slice(base.length) || "/" : u;
  return s.length > 140 ? s.slice(0, 140) + "…" : s;
}

/** 給審查者看的一段文字 */
export function siteSummary(r) {
  if (!r) return "";
  if (process.env.SOCOLLAB_LANG === "en") {
    if (r.error && !r.title) return `The browser check didn't finish: ${r.error}`;
    const out = [`Address: ${r.url} (${String(r.browser ?? "").replace("（示範）", " (demo)")}, ${r.status ?? "?"}, ${r.loadMs ?? "?"} ms), title: ${r.title || "(none)"}`];
    if (r.pageErrors.length) out.push(`JavaScript errors (${r.pageErrors.length}):\n- ${r.pageErrors.slice(0, 8).join("\n- ")}`);
    if (r.consoleErrors.length) out.push(`Console errors (${r.consoleErrors.length}):\n- ${r.consoleErrors.slice(0, 8).join("\n- ")}`);
    if (r.badRequests.length) out.push(`Failed resource loads (${r.badRequests.length}):\n- ${r.badRequests.slice(0, 8).join("\n- ")}`);
    if (r.error) out.push(`Also: ${r.error}`);
    if (out.length === 1) out.push("No errors found.");
    return out.join("\n");
  }
  if (r.error && !r.title) return `瀏覽器檢查沒有完成：${r.error}`;
  const lines = [`網址：${r.url}（${r.browser}，${r.status ?? "?"}，${r.loadMs ?? "?"} ms），標題：${r.title || "（沒有）"}`];
  if (r.pageErrors.length) lines.push(`JavaScript 錯誤 ${r.pageErrors.length} 個：\n- ${r.pageErrors.slice(0, 8).join("\n- ")}`);
  if (r.consoleErrors.length) lines.push(`主控台錯誤 ${r.consoleErrors.length} 個：\n- ${r.consoleErrors.slice(0, 8).join("\n- ")}`);
  if (r.badRequests.length) lines.push(`載入失敗的資源 ${r.badRequests.length} 個：\n- ${r.badRequests.slice(0, 8).join("\n- ")}`);
  if (r.error) lines.push(`另外：${r.error}`);
  if (lines.length === 1) lines.push("沒有發現錯誤。");
  return lines.join("\n");
}

/** 最近一次截圖（給儀表板）：只認 .collab/shots 裡的檔名 */
export function shotPath(collabDir, name) {
  if (!/^[\w.-]{1,80}\.jpg$/.test(String(name))) return null;
  const f = path.join(collabDir, "shots", name);
  return existsSync(f) ? f : null;
}

export function listShots(collabDir) {
  try {
    return readdirSync(path.join(collabDir, "shots")).filter((f) => f.endsWith(".jpg"));
  } catch {
    return [];
  }
}

/** 模擬模式用的假截圖（一張畫著網頁樣子的小 jpg） */
export const MOCK_SHOT_JPG = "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";
