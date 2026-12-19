// 每個頁面的程式「一打開就不能壞」：啟動頁、儀表板展示、介紹頁
//   node scripts/test-pagejs.mjs   （先跑 node scripts/build-pages.mjs 產生 docs/）
// v0.18.0～v0.22.0 的啟動頁一打開就有程式錯誤（自訂 AI 的程式放太後面），
// 範本、模型清單、帳號都讀不出來；這個測試就是防它再發生。

import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { codeErrors, runPageScripts } from "./page-sandbox.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failed = 0;
const ok = (c, m) => { console.log(`${c ? "✔" : "✖"} ${m}`); if (!c) failed++; };

// 啟動頁：用真的啟動頁伺服器產生（和使用者打開的一樣）
const { BUILTIN_TEMPLATES } = await import("../lib/launcher.mjs");
const pages = [
  ["docs/launcher.html", "啟動頁（展示版）"],
  ["docs/demo.html", "儀表板展示（中文）"],
  ["docs/demo-en.html", "儀表板展示（英文）"],
  ["docs/index.html", "介紹頁（中文）"],
  ["docs/en.html", "介紹頁（英文）"],
];
for (const [rel, name] of pages) {
  const f = path.join(ROOT, rel);
  if (!existsSync(f)) { ok(false, `${name}：找不到 ${rel}（先跑 node scripts/build-pages.mjs）`); continue; }
  for (const lang of ["zh", "en"]) {
    const html = readFileSync(f, "utf8");
    const { errors } = await runPageScripts(html, { fetchJson: () => ({ templates: BUILTIN_TEMPLATES, auth: {}, prefs: {} }), lang });
    const bad = codeErrors(errors);
    ok(!bad.length, `${name}${lang === "en" ? "（切成英文）" : ""}：打開時程式沒有出錯${bad.length ? "\n    " + bad.join("\n    ") : ""}`);
  }
}
console.log(failed ? `\n✖ ${failed} 項沒過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
