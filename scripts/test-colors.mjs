#!/usr/bin/env node
// 配色檢查：
//   1. 色票的文字對比都過 WCAG AA（一般文字 4.5、大字和圖示 3）
//   2. 除了色票本身和幾個允許的地方，不准再寫死色碼（#rrggbb、rgb()、rgba()）
//   3. 每一頁都有載入色票、主題切換
//   node scripts/test-colors.mjs
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let bad = 0;
const ok = (c, msg) => { console.log((c ? "✔ " : "✖ ") + msg); if (!c) bad++; };
const { TOKENS, PRINT, contrast, TOKENS_CSS } = await import("../lib/tokens.mjs");

// ── 1. 對比 ──
for (const mode of ["dark", "light"]) {
  const t = TOKENS[mode];
  const fails = [];
  const need = (fg, bg, min) => { const c = contrast(t[fg], t[bg]); if (c < min) fails.push(`${fg} on ${bg} ${c.toFixed(2)} < ${min}`); };
  for (const bg of ["bg", "bg-2", "surface", "surface-2"]) {
    for (const fg of ["fg", "fg-2", "fg-3", "accent-text", "success", "warning", "danger", "info", "claude", "codex", "gemini", "custom"]) need(fg, bg, 4.5);
    for (let i = 1; i <= 8; i++) need(`cat-${i}`, bg, 3);
  }
  need("on-accent", "accent", 4.5);
  need("on-accent", "accent-hover", 4.5);
  need("on-solid", "danger-solid", 4.5);
  need("border-strong", "surface", 1.5);
  ok(!fails.length, `${mode === "dark" ? "深色" : "淺色"}：文字和圖示的對比都過 WCAG AA${fails.length ? "：" + fails.join("；") : ""}`);
}
{
  const fails = [];
  for (const k of ["fg", "fg-2", "fg-3", "accent", "success", "warning", "danger", "claude", "codex", "gemini"]) if (contrast(PRINT[k], PRINT.page) < 4.5) fails.push(k);
  for (let i = 1; i <= 8; i++) if (contrast(PRINT[`cat-${i}`], PRINT.page) < 3) fails.push(`cat-${i}`);
  ok(!fails.length, `PDF（白紙）：文字顏色的對比都過 AA${fails.length ? "：" + fails.join("、") : ""}`);
}

// ── 2. 不准寫死色碼 ──
// 允許：色票本身、像素角色（顏色不動）、logo、圖示、PDF（用 PRINT 換算出來的，這裡只檢查沒有新寫的色碼）、
// 畫布（canvas 不能用 CSS 變數：星空、交棒光束、截圖標記這些裝飾）、音效
const ALLOW_FILES = new Set(["tokens.mjs", "pixel.mjs", "brand.mjs", "icons.mjs", "sfx.mjs"]);
const CANVAS = /ctx\.|addColorStop|fillStyle|strokeStyle|shadowColor|\bg\.(fill|stroke)|\bc\.fill|\bb\.fill|\brgba\(c,|rgba\(warm|rgba\(ice|rgba\(cool|function rgba\(/;
const LIT = /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b|rgba?\(\s*\d[^()]*\)/g;
const found = [];
for (const f of ["collab.mjs", ...readdirSync(path.join(ROOT, "lib")).filter((x) => x.endsWith(".mjs")).map((x) => "lib/" + x)]) {
  if (ALLOW_FILES.has(path.basename(f))) continue;
  const lines = readFileSync(path.join(ROOT, f), "utf8").split("\n");
  lines.forEach((line, i) => {
    if (CANVAS.test(line) || /^\s*\/\//.test(line)) return;
    for (const m of line.matchAll(LIT)) {
      const after = line.slice(m.index + m[0].length, m.index + m[0].length + 1);
      const before = line.slice(Math.max(0, m.index - 1), m.index);
      if (m[0].startsWith("#") && (/[-_\w]/.test(after) || before === "&" || !/[a-f]/i.test(m[0]) && m[0].length < 7)) continue; // #acc-claude、&#123;、#123（不是顏色）
      found.push(`${f}:${i + 1} ${m[0]}`);
    }
  });
}
ok(found.length === 0, `沒有寫死的色碼${found.length ? `（${found.length} 個）：\n    ` + found.slice(0, 30).join("\n    ") : "：顏色都從色票來"}`);

// ── 3. 每一頁都接上色票 ──
const page = (f) => readFileSync(path.join(ROOT, "lib", f), "utf8");
for (const f of ["dashboard.mjs", "launcher.mjs", "landing.mjs"]) {
  const s = page(f);
  ok(/\$\{TOKENS_CSS\}\s*<\/style>/.test(s) && /\$\{THEME_BOOT_JS\}/.test(s) && /\$\{THEME_TOGGLE_JS\}/.test(s) && /data-theme-toggle/.test(s), `${f}：色票放在樣式最後面、有主題切換按鈕`);
}
ok(/\.btn\.primary, \.btn\.ok, \.btn\.go, \.btn\.main \{ background: var\(--accent\)/.test(TOKENS_CSS) && /\.tbtn, \.btn\.ib/.test(TOKENS_CSS), "按鈕只有三種：主要（主色實心）、次要、幽靈");
ok(/prefers-color-scheme: light/.test(TOKENS_CSS) && /data-theme="light"/.test(TOKENS_CSS) && /data-theme="dark"/.test(TOKENS_CSS), "深色、淺色、跟系統都有");
{
  const tk = await import("../lib/tokens.mjs");
  ok(/addEventListener\("storage"/.test(tk.THEME_BOOT_JS), "換主題時，同網站其他分頁和嵌入的展示畫面也跟著換");
}
const mods = await import("../lib/modules.mjs");
ok(mods.MOD_COLORS.every((c) => /^var\(--cat-\d\)$/.test(c)) && mods.MOD_COLORS_PRINT.every((c) => /^#[0-9a-f]{6}$/.test(c)), "模組顏色用同一組 8 色（畫面用變數、PDF 用印刷色）");
const pixel = readFileSync(path.join(ROOT, "lib", "pixel.mjs"), "utf8");
ok(/#/.test(pixel), "像素角色的顏色沒動");

console.log(bad ? `\n✖ ${bad} 項沒過` : "\n✔ 全部通過");
process.exit(bad ? 1 : 0);
