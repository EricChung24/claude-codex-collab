#!/usr/bin/env node
// 介紹頁（GitHub Pages 首頁）有沒有跟上新功能：
//   - 每次升版，lib/landing.mjs 的 LANDING_CHECKED 要改成新版號（代表有人回頭核對過介紹頁）
//   - LANDING_FEATURES 列的功能，介紹頁中英文、README 中英文都要提到
//   - 中英文介紹頁的功能卡、步驟數量一樣，英文頁沒有中文
//   node scripts/test-landing.mjs
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LANDING_CHECKED, LANDING_FEATURES, landingHtml } from "../lib/landing.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? "✔" : "✖"} ${msg}`); if (!cond) failed++; };
const read = (f) => readFileSync(path.join(ROOT, f), "utf8");
const pkg = JSON.parse(read("package.json")).version;

ok(LANDING_CHECKED === pkg, `介紹頁核對過的版本（${LANDING_CHECKED}）跟現在的版本（${pkg}）一樣` + (LANDING_CHECKED === pkg ? "" : "：請看一次 lib/landing.mjs 的功能卡、步驟、安裝說明有沒有跟上這一版，改好再把 LANDING_CHECKED 改成新版號"));

// 只看畫面上的字：拿掉 <style>、<script>、標籤
const text = (html) => html.replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ");
const zh = text(landingHtml("zh", pkg));
const en = text(landingHtml("en", pkg));
const readmeZh = read("README.md");
const readmeEn = read("README.en.md");
for (const [z, e] of LANDING_FEATURES) {
  const lo = e.toLowerCase();
  ok(zh.includes(z) && readmeZh.includes(z), `中文介紹頁和 README 都有寫「${z}」`);
  ok(en.toLowerCase().includes(lo) && readmeEn.toLowerCase().includes(lo), `English landing page and README mention "${e}"`);
}
ok(!/[一-龥]/.test(en), "英文介紹頁沒有中文");
const count = (html, re) => (html.match(re) || []).length;
const zhHtml = landingHtml("zh", pkg), enHtml = landingHtml("en", pkg);
ok(count(zhHtml, /<article class="feat/g) === count(enHtml, /<article class="feat/g), `中英文功能卡一樣多（${count(zhHtml, /<article class="feat/g)}）`);
ok(count(zhHtml, /role="tab" id="st-/g) === count(enHtml, /role="tab" id="st-/g), "中英文步驟一樣多");
ok(zhHtml.includes(`v${pkg}`) && enHtml.includes(`v${pkg}`), `介紹頁顯示的版本是 v${pkg}`);

console.log(failed ? `\n✖ ${failed} 項沒通過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
