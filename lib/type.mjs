// ── 字體與排版：統一字級、行高、數字等寬、按鈕高度 ─────────
// 啟動頁和儀表板都在 <style> 最後插入這一段，所以它說了算。
//
// 想法：
//   - 字級只用 7 種（11／12／13／14／15／17／20），不再有 12.5、13.5 這種半格
//   - 內文行高 1.6、標題 1.25，中英文混排時基線比較整齊
//   - 會跳動的數字（計數、時間、百分比、案號）一律等寬數字，數字變了版面不會左右晃
//   - 大數字用 DIN 風格的字體（Windows 的 Bahnschrift、Mac 的 DIN Alternate／SF），
//     跟粉圓體的圓潤感比較搭，也比等寬程式字體好讀
//   - 工具列按鈕同一個高度、不換行，排成整齊的一列
//
// 注意：這些字串會被塞進 String.raw 的頁面樣板，裡面不能出現反引號和 ${。

import { FONT_MONO } from "./theme.mjs";

export const FONT_NUM = `"Bahnschrift", "DIN Alternate", "SF Pro Display", "Segoe UI Variable Display", -apple-system, "Segoe UI", Roboto, "Noto Sans", system-ui, sans-serif`;

export const TYPE_CSS = `
  /* ── 字體與排版（lib/type.mjs）── */
  :root {
    --fs-2xs: 11px; --fs-xs: 12px; --fs-sm: 13px; --fs-md: 14px; --fs-base: 15px; --fs-lg: 17px; --fs-xl: 20px;
    --lh-tight: 1.25; --lh-body: 1.6;
    --mono: ${FONT_MONO};
    --num: ${FONT_NUM};
  }
  body { font-size: var(--fs-base); line-height: var(--lh-body); -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; font-kerning: normal; }
  h1, h2, h3, h4 { line-height: var(--lh-tight); }
  button, input, select, textarea { font-family: inherit; }
  /* 會變的數字：等寬，數字改變時不會推動旁邊的字 */
  .num b, .ring-c b, .stat .v, .tc, #rp-time, .conn, .meta, .req, .tid, .cap .v, .hz, .pill, .count, time, table, .dl, .ops { font-variant-numeric: tabular-nums lining-nums; }
  .num b, .ring-c b, .stat .v, #rp-time, .hz b { font-family: var(--num); letter-spacing: 0; }
  .num b { font-weight: 600; }
  .ring-c b { font-weight: 600; font-size: 22px; }
  .req, .tid { font-family: var(--num); letter-spacing: .02em; }
  /* 小標題：同一種粗細、同一種字距 */
  .panel > h2, .panel h2, .card h2 { font-size: var(--fs-lg); font-weight: 600; letter-spacing: .04em; line-height: var(--lh-tight); }
  .hud-cell > h3 { font-size: var(--fs-2xs); font-weight: 600; letter-spacing: .12em; line-height: var(--lh-tight); }
  /* 工具列按鈕：一樣高、文字置中、不斷行 */
  .tbtn { display: inline-flex; align-items: center; justify-content: center; gap: .35em; min-height: 30px; padding: 0 12px; font-size: var(--fs-xs); line-height: 1; white-space: nowrap; vertical-align: middle; }
  .sfx { display: inline-flex; align-items: center; gap: 6px; vertical-align: middle; }
  /* 長字串（路徑、網址、檔名）在窄螢幕斷開，不撐破版面 */
  code, .path, .fname { overflow-wrap: anywhere; }
`;
