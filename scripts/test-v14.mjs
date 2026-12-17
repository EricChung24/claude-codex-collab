// 測試 v0.14 的新東西：架構圖、本機預覽伺服器的安全、學習模式的 PM 解說
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { request } from "node:http";
import { archMermaid, parseArch, parseFlow, withArchDiagram } from "../lib/archdiagram.mjs";
import { findWebRoot, startPreview } from "../lib/preview.mjs";
import { parseClarify } from "../lib/pm.mjs";
import { ICON_EMOJI, ICON_SVG, iconCss } from "../lib/icons.mjs";
import { makeTr, i18nScript } from "../lib/i18n.mjs";
import { readFileSync } from "node:fs";
import { SMOOTH_CSS, SMOOTH_JS } from "../lib/smooth.mjs";

let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? "✔" : "✖"} ${msg}`); if (!cond) failed++; };

// ── 安全規則（CSP）要放行內嵌圖片：logo、分頁圖示、Lucide 圖示都是 data: 圖片，被擋掉就會破圖 ──
for (const f of ["lib/launcher.mjs", "lib/dashboard.mjs"]) {
  const src = readFileSync(new URL("../" + f, import.meta.url), "utf8");
  const csp = [...src.matchAll(/"content-security-policy":\s*"([^"]+)"/g)].map((m) => m[1]);
  ok(csp.length > 0 && csp.every((c) => /img-src[^;]*'self'[^;]*data:/.test(c)), `${f} 的安全規則放行內嵌圖片（logo 不會破圖）`);
}

// ── 架構圖 ──
const spec = "# 待辦清單\n\n## 目標\n做待辦\n\n## 技術架構\n- 前後端：分開的前端 + API 後端\n- 前端：React（使用者選的）\n- 後端：Node.js + Express\n- 資料庫：PostgreSQL\n- 部署：Vercel\n\n## 不做的事\n- 登入\n";
const a = parseArch(spec);
ok(a && a.front.startsWith("React") && a.back.startsWith("Node.js") && a.db === "PostgreSQL", "讀得出規格書的技術架構");
const once = withArchDiagram(spec);
ok(/## 架構圖\n/.test(once) && /```mermaid\nflowchart LR/.test(once), "規格書自動加上架構圖（Mermaid）");
ok(withArchDiagram(once) === once, "再跑一次不會重複加圖");
ok(once.indexOf("## 架構圖") > once.indexOf("## 技術架構") && once.indexOf("## 架構圖") < once.indexOf("## 不做的事"), "架構圖放在技術架構後面");
const flow = parseFlow(archMermaid(a, false));
ok(flow && flow.nodes.length >= 4 && flow.edges.length >= 3, "畫圖用的流程圖讀得懂（" + (flow?.nodes.length ?? 0) + " 個方塊）");
const en = withArchDiagram("# App\n\n## Technical architecture\n- Front end / back end: front end only\n- Front end: plain HTML\n- Back end: not needed\n- Database: not needed\n- Deployment: GitHub Pages\n", true);
ok(/## Architecture diagram/.test(en) && !/[一-龥]/.test(en), "英文規格書的架構圖全是英文");
ok(withArchDiagram("# 沒有架構\n\n## 目標\n做東西\n") === "# 沒有架構\n\n## 目標\n做東西\n", "沒有技術架構就不畫");

// ── 架構討論的問題有「為什麼」 ──
const q = parseClarify('```clarify\n{"questions":[{"cat":"架構","q":"前端用什麼？","options":["React","Vue"],"default":0,"why":"大家最常用"}]}\n```');
ok(q.questions?.[0]?.why === "大家最常用", "架構問題帶著建議的理由");

// ── 本機預覽伺服器 ──
const ws = mkdtempSync(path.join(tmpdir(), "socollab-pv-"));
mkdirSync(path.join(ws, "dist"));
writeFileSync(path.join(ws, "dist", "index.html"), "<h1>hi</h1>");
writeFileSync(path.join(ws, "dist", ".env"), "SECRET=1");
writeFileSync(path.join(ws, "secret.txt"), "nope");
try { symlinkSync(path.join(ws, "secret.txt"), path.join(ws, "dist", "link.txt")); } catch {}
const root = findWebRoot(ws);
ok(root.root === "dist", "找到網站資料夾 dist");
const pv = await startPreview(root.dir);
const port = new URL(pv.url).port;
const get = (p, { host = `127.0.0.1:${port}`, method = "GET" } = {}) => new Promise((resolve) => {
  const r = request({ host: "127.0.0.1", port, path: p, method, headers: { host } }, (res) => {
    let body = "";
    res.on("data", (c) => (body += c));
    res.on("end", () => resolve({ code: res.statusCode, body }));
  });
  r.on("error", () => resolve({ code: 0, body: "" }));
  r.end();
});
ok((await get("/")).body.includes("hi"), "本機預覽打得開首頁");
ok(pv.url.startsWith("http://127.0.0.1:"), "只開在這台電腦（127.0.0.1）");
ok((await get("/.env")).code === 404, "看不到 .env 這種點開頭的檔案");
ok((await get("/../secret.txt")).code !== 200 && (await get("/%2e%2e/secret.txt")).code !== 200, "不能跑出網站資料夾");
ok((await get("/link.txt")).code === 404, "連結到資料夾外面的檔案也看不到");
ok((await get("/", { host: "evil.example" })).code === 403, "別的網域名稱連進來會被擋");
ok((await get("/", { method: "POST" })).code === 405, "只能看，不能寫");
ok((await get("/some/page")).body.includes("hi"), "單頁應用的路徑會回首頁");
pv.close();

// ── 圖示（Lucide，可商用）──
ok(Object.values(ICON_EMOJI).every((n) => ICON_SVG[n] && ICON_SVG[n].startsWith("<")), "每個 emoji 都有對應的 Lucide 圖示（" + Object.keys(ICON_EMOJI).length + " 個）");
const css = iconCss();
ok(css.includes("ISC License") && css.includes("Cole Bemis") && css.includes("lucide.dev"), "網頁裡的圖示帶著授權說明");
ok(readFileSync(new URL("../third_party/lucide/LICENSE", import.meta.url), "utf8").includes("ISC License"), "third_party/lucide/LICENSE 授權檔在");
ok(i18nScript(null).includes("so-icons"), "網頁會自動把 emoji 換成圖示");
const trEn = makeTr("en");
ok(trEn(" 部署預覽") === " Deploy preview", "換成圖示之後英文翻譯照樣對得上");

// ── 平滑 ──
ok(!/`|\$\{/.test(SMOOTH_CSS + SMOOTH_JS), "平滑的程式可以放進頁面樣板（沒有反引號）");
ok((() => { try { new Function(SMOOTH_JS); return true; } catch { return false; } })(), "平滑的程式語法正確");
ok(/prefers-reduced-motion/.test(SMOOTH_CSS) && /prefers-reduced-motion/.test(SMOOTH_JS) && /still/.test(SMOOTH_JS), "減少動態效果、關掉動態時不動");
ok(/@property --p/.test(SMOOTH_CSS), "輪數環會慢慢轉到新的位置");
ok(/startViewTransition/.test(i18nScript(null)), "切換語言時交叉淡入淡出");
ok(!/transition:[^;]*\b(top|left|margin|padding)\b/.test(SMOOTH_CSS), "只用便宜的屬性做動畫");

console.log(failed ? `\n${failed} 項沒過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
