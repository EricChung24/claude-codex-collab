// 像素風角色：橘色小章魚（Claude）、小雲朵（Codex）、紫色小星星（Gemini）、綠色小機器人（自訂 AI）
// 全部是原創的點陣圖，用字元畫格子，再轉成 SVG 的小方塊（shape-rendering: crispEdges，放大也是銳利的格子）。
// 動畫用「換格」的方式：同一個角色畫兩三張（腳、眼睛、雲邊），CSS 用 steps() 一格一格切換，像老遊戲機那樣。

// 調色盤（每個角色只用少少幾個顏色）
const OCTO_PAL = {
  O: "#6b2410", // 外框
  S: "#d9542a", // 陰影
  M: "#ff8a3d", // 身體
  L: "#ffb26b", // 亮面
  H: "#ffe3bd", // 反光
  K: "#2a1208", // 眼睛
  W: "#ffffff", // 眼睛的亮點
  P: "#ff5d7a", // 腮紅
  m: "#7a2a12", // 嘴巴
};
const CLOUD_PAL = {
  O: "#3a4596", // 外框
  S: "#8f9cff", // 陰影
  D: "#b9ccff", // 中間色
  M: "#e9f1ff", // 身體
  H: "#ffffff", // 反光
  K: "#1b2350", // 眼睛
  W: "#ffffff",
  P: "#ff7fb0", // 腮紅
  m: "#1b2350",
};

// 小章魚：24×24 格。頭（0–15 列）、腳（16–23 列，兩張輪流換）
const OCTO_HEAD = [
  "........................",
  "........................",
  "........OOOOOOOO........",
  "......OOHHLLLLMMOO......",
  ".....OHHHLLLMMMMMMO.....",
  "....OLHHLLMMMMMMMMMO....",
  "....OLHLLMMMMMMMMMMO....",
  "...OLLLMMMMMMMMMMMMMO...",
  "...OLMMMMMMMMMMMMMMMO...",
  "...OMMMMMMMMMMMMMMMMO...",
  "...OMMMMMMMMMMMMMMMMO...",
  "...OMMMMMMMMMMMMMMMMO...",
  "...OMMMMMMMMMMMMMMMMO...",
  "...OMPPMMMMMMMMMMPPMO...",
  "...OSMMMMMMMMMMMMMMSO...",
  "...OSSMMMMMMMMMMMMSSO...",
];
// 眼睛（睜開／閉上），疊在頭上
const OCTO_EYES_OPEN = [
  [9, ".......WK......WK......."],
  [10, ".......KK......KK......."],
  [11, ".......KK......KK......."],
];
const OCTO_EYES_SHUT = [
  [11, ".......KK......KK......."],
];
const OCTO_MOUTH = [
  [12, "...........m..m........."],
  [13, "............mm.........."],
];
// 六隻腳：每隻兩格寬，直直往下，腳尖往外（A 張）或往內（B 張）捲，兩張輪流換就像在划水
function octoLegs(offsets) {
  const W = 24, H = 8;
  const g = Array.from({ length: H }, () => Array(W).fill("."));
  const legs = [3, 6, 9, 13, 16, 19]; // 每隻腳左邊那一格
  const put = (y, x, ch) => { if (y >= 0 && y < H && x >= 0 && x < W && (ch !== "O" || g[y][x] === ".")) g[y][x] = ch; };
  legs.forEach((x0, i) => {
    const dir = i < 3 ? -1 : 1; // 左邊三隻往左、右邊三隻往右
    offsets.forEach((off, y) => {
      const last = y === offsets.length - 1;
      const a = x0 + dir * off;
      const cells = last ? [dir < 0 ? a : a + 1] : [a, a + 1];
      for (const x of cells) { put(y, x - 1, "O"); put(y, x + 1, "O"); put(y + 1, x, "O"); }
      for (const x of cells) g[y][x] = last ? "L" : "M";
    });
  });
  return g.map((r) => r.join(""));
}
const OCTO_LEGS_A = octoLegs([0, 0, 0, 1, 1, 2]);
const OCTO_LEGS_B = octoLegs([0, 0, 0, 0, -1, -1]);

// 小雲朵：24×20 格
const CLOUD_BODY_A = [
  "........................",
  "..........OOOO..........",
  "........OOHHMMOO........",
  ".......OHHMMMMMMO.OOO...",
  "...OOO.OHMMMMMMMMOMMMO..",
  "..OHMMOOMMMMMMMMMMMMMMO.",
  ".OHMMMMMMMMMMMMMMMMMMMMO",
  ".OMMMMMMMMMMMMMMMMMMMMMO",
  "OMMMMMMMMMMMMMMMMMMMMMMO",
  "OMMMMMMMMMMMMMMMMMMMMMMO",
  "OMMMMMMMMMMMMMMMMMMMMMMO",
  "OMMMMMMMMMMMMMMMMMMMMMMO",
  "ODMMMMMMMMMMMMMMMMMMMMDO",
  "ODDMMMMMMMMMMMMMMMMMMDDO",
  ".OSDDMMMDDMMMMDDMMMDDSO.",
  "..OSSDDSSDDDDDSSDDDSSO..",
  "...OOSSOOSSSSSSOOSSOO...",
  ".....OO..OOOOOO..OO.....",
];
// B 張：雲朵上緣鼓起來一點（呼吸）
const CLOUD_BODY_B = [
  "........................",
  ".........OOOOO..........",
  ".......OOHHMMMOO........",
  "......OHHMMMMMMMO.OOO...",
  "..OOO.OHMMMMMMMMMOMMMO..",
  ".OHMMOOMMMMMMMMMMMMMMMO.",
  ".OHMMMMMMMMMMMMMMMMMMMMO",
  ".OMMMMMMMMMMMMMMMMMMMMMO",
  "OMMMMMMMMMMMMMMMMMMMMMMO",
  "OMMMMMMMMMMMMMMMMMMMMMMO",
  "OMMMMMMMMMMMMMMMMMMMMMMO",
  "OMMMMMMMMMMMMMMMMMMMMMMO",
  "ODMMMMMMMMMMMMMMMMMMMMDO",
  "ODDMMMMMMMMMMMMMMMMMMDDO",
  ".OSDDMMMDDMMMMDDMMMDDSO.",
  "..OSSDDSSDDDDDSSDDDSSO..",
  "...OOSSOOSSSSSSOOSSOO...",
  ".....OO..OOOOOO..OO.....",
];
const CLOUD_EYES_OPEN = [
  [8, ".......WK......WK......."],
  [9, ".......KK......KK......."],
  [10, ".......KK......KK......."],
];
const CLOUD_EYES_SHUT = [
  [10, ".......KK......KK......."],
];
const CLOUD_FACE = [
  [11, ".....PP...........PP...."],
  [11, "..........m..m.........."],
  [12, "...........mm..........."],
];

// 小星星（Gemini）：24×21 格的胖胖五角星，紫色。原創造型（不是任何公司的標誌）。
// B 張：五個角尖亮一下（一閃一閃）
const STAR_PAL = {
  O: "#2a1670", // 外框
  S: "#6d45e0", // 陰影
  M: "#9b7bff", // 身體
  L: "#c0a8ff", // 亮面
  H: "#f1e9ff", // 反光
  K: "#1d0f4a", // 眼睛
  W: "#ffffff",
  P: "#ff8fc8", // 腮紅
  m: "#1d0f4a", // 嘴巴
};
const STAR_BODY = [
  "..........OOOO..........",
  ".........OLLLLO.........",
  ".........OHMMMO.........",
  "........OHHMMMLO........",
  "........OHMMMMMO........",
  ".......OLMMMMMMLO.......",
  ".OOOOOOOLMMMMMMMOOOOOOO.",
  "OLHHLLLLMMMMMMMMLLLLLLLO",
  "OSMMMMMMMMMMMMMMMMMMMMSO",
  ".OSMMMMMMMMMMMMMMMMMMSO.",
  "..OSMMMMMMMMMMMMMMMMSO..",
  "...OSMMMMMMMMMMMMMMSO...",
  "....OMMMMMMMMMMMMMSO....",
  "....OMMMMMMMMMMMMMSO....",
  "...OLMMMMMMMMMMMMMMSO...",
  "...OMMMMMMMMMMMMMMMSO...",
  "..OLMMMMSSSSSSSSMMMMSO..",
  "..OMMMMSOOOOOOOOSMMMSO..",
  ".OLMMMSO........OSMMMSO.",
  ".OSSSSO..........OSSSSO.",
  ".OOOOO............OOOOO.",
];
const STAR_TIPS = [[1, 11], [1, 12], [2, 11], [2, 12], [7, 1], [8, 1], [7, 22], [8, 22], [18, 2], [19, 2], [18, 21], [19, 21]];
const STAR_BODY_B = STAR_BODY.map((row, y) => row.split("").map((ch, x) => (STAR_TIPS.some(([ty, tx]) => ty === y && tx === x) ? "W" : ch)).join(""));
const STAR_EYES_OPEN = [
  [9, "........WK....WK........"],
  [10, "........KK....KK........"],
  [11, "........KK....KK........"],
];
const STAR_EYES_SHUT = [
  [11, "........KK....KK........"],
];
const STAR_FACE = [
  [12, "......PP..m..m..PP......"],
  [13, "...........mm..........."],
];

// 小機器人（自訂 AI 共用）：一台有天線的小終端機，螢幕就是臉。24×21 格，天線燈和腳兩張輪流換
const BOT_PAL = {
  O: "#0d3b2c", // 外框
  S: "#1f8f62", // 陰影
  M: "#3ecf8e", // 身體
  L: "#8ff0c0", // 亮面
  H: "#eafff4", // 天線燈
  A: "#ffd36b", // 天線燈（亮）
  D: "#0b2a22", // 螢幕
  E: "#b8ffd9", // 眼睛、嘴巴（螢幕上的字）
  K: "#b8ffd9",
  W: "#ffffff",
  P: "#ff8fb0", // 腮紅
};
const BOT_BODY = [
  "..........OOOO..........",
  "..........OHHO..........",
  "..........OOOO..........",
  "...........SS...........",
  "...........SS...........",
  "...OOOOOOOOOOOOOOOOOO...",
  "..OLLLLLLLLLLLLLLLLLLO..",
  "..OLMMMMMMMMMMMMMMMMSO..",
  "..OLMDDDDDDDDDDDDDDMSO..",
  "..OLMDDDDDDDDDDDDDDMSO..",
  "..OLMDDDDDDDDDDDDDDMSO..",
  "..OLMDDDDDDDDDDDDDDMSO..",
  "..OLMDDDDDDDDDDDDDDMSO..",
  "..OLMDDDDDDDDDDDDDDMSO..",
  "..OLMMMMMMMMMMMMMMMMSO..",
  "..OMMMMMMMMMMMMMMMMMSO..",
  "..OSSSSSSSSSSSSSSSSSSO..",
  "...OOOOOOOOOOOOOOOOOO...",
  ".....OMMO......OMMO.....",
  ".....OSSO......OSSO.....",
  "....OOOOOO....OOOOOO....",
];
const BOT_BODY_B = BOT_BODY.map((row, y) => (y === 1 ? "..........OAAO.........." : y === 20 ? ".....OOOOO....OOOOO....." : row));
const BOT_EYES_OPEN = [
  [9, "........EE....EE........"],
  [10, "........EE....EE........"],
];
const BOT_EYES_SHUT = [
  [10, "........EE....EE........"],
];
const BOT_FACE = [
  [12, "......PP...EE...PP......"],
];

/** 一張格子畫轉成 SVG：同一個顏色合成一條 path（同一列連續同色的格子變成一個長方形），檔案比較小 */
function rects(rows, pal, { x0 = 0, y0 = 0, u = 5 } = {}) {
  const byColor = new Map();
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === "." || !pal[ch]) {
        x++;
        continue;
      }
      let w = 1;
      while (row[x + w] === ch) w++;
      byColor.set(ch, (byColor.get(ch) ?? "") + `M${x0 + x * u} ${y0 + y * u}h${w * u}v${u}h-${w * u}z`);
      x += w;
    }
  });
  return [...byColor].map(([ch, d]) => `<path fill="${pal[ch]}" d="${d}"/>`).join("");
}
/** 疊在上面的一列一列（[列號, 字串]） */
function overlay(lines, pal, opt) {
  return lines.map(([y, row]) => rects([row], pal, { ...opt, y0: (opt?.y0 ?? 0) + y * (opt?.u ?? 5) })).join("");
}

// 小章魚整隻（不含光環）：放在 120×120 的畫布中間，一格 5 個單位 → 24 格 = 120
function octoSprite() {
  const o = { x0: 0, y0: 2 };
  return `<g class="px-body">${rects(OCTO_HEAD, OCTO_PAL, o)}</g>` +
    `<g class="px-legs"><g class="fa">${rects(OCTO_LEGS_A, OCTO_PAL, { ...o, y0: o.y0 + 16 * 5 })}</g><g class="fb">${rects(OCTO_LEGS_B, OCTO_PAL, { ...o, y0: o.y0 + 16 * 5 })}</g></g>` +
    `<g class="eyes"><g class="open">${overlay(OCTO_EYES_OPEN, OCTO_PAL, o)}</g><g class="shut">${overlay(OCTO_EYES_SHUT, OCTO_PAL, o)}</g></g>` +
    `<g class="mouth">${overlay(OCTO_MOUTH, OCTO_PAL, o)}</g>`;
}
// 小雲朵整隻：24×18 格，放在 120×120 的中間偏下
function cloudSprite() {
  const o = { x0: 0, y0: 20 };
  return `<g class="px-body"><g class="fa">${rects(CLOUD_BODY_A, CLOUD_PAL, o)}</g><g class="fb">${rects(CLOUD_BODY_B, CLOUD_PAL, o)}</g></g>` +
    `<g class="eyes"><g class="open">${overlay(CLOUD_EYES_OPEN, CLOUD_PAL, o)}</g><g class="shut">${overlay(CLOUD_EYES_SHUT, CLOUD_PAL, o)}</g></g>` +
    `<g class="mouth">${overlay(CLOUD_FACE, CLOUD_PAL, o)}</g>`;
}

// 小星星整隻：24×21 格，放在 120×120 的中間
function starSprite() {
  const o = { x0: 0, y0: 8 };
  return `<g class="px-body"><g class="fa">${rects(STAR_BODY, STAR_PAL, o)}</g><g class="fb">${rects(STAR_BODY_B, STAR_PAL, o)}</g></g>` +
    `<g class="eyes"><g class="open">${overlay(STAR_EYES_OPEN, STAR_PAL, o)}</g><g class="shut">${overlay(STAR_EYES_SHUT, STAR_PAL, o)}</g></g>` +
    `<g class="mouth">${overlay(STAR_FACE, STAR_PAL, o)}</g>`;
}

function botSprite() {
  const o = { x0: 0, y0: 8 };
  return `<g class="px-body"><g class="fa">${rects(BOT_BODY, BOT_PAL, o)}</g><g class="fb">${rects(BOT_BODY_B, BOT_PAL, o)}</g></g>` +
    `<g class="eyes"><g class="open">${overlay(BOT_EYES_OPEN, BOT_PAL, o)}</g><g class="shut">${overlay(BOT_EYES_SHUT, BOT_PAL, o)}</g></g>` +
    `<g class="mouth">${overlay(BOT_FACE, BOT_PAL, o)}</g>`;
}

// 像素小星星（十字形，三格大）
const star = (x, y, cls, color) => `<g class="tw ${cls}" fill="${color}"><rect x="${x + 3}" y="${y}" width="3" height="9"/><rect x="${x}" y="${y + 3}" width="9" height="3"/></g>`;

// 以前這裡是三塊半透明方塊當光暈；在深色背景上會變成暗色方框（看起來像破圖），已拿掉，改用 CSS 柔光
const pixelHalo = () => "";
// 繞圈的小方塊（像遊戲裡的道具）
const pixelOrbit = (color) => `<g class="orbit"><rect x="56" y="2" width="8" height="8" fill="${color}"/><rect x="58" y="4" width="4" height="4" fill="#fff" opacity=".8"/></g>`;

export const EMBLEM_CLAUDE = `<svg class="emb emb-claude px" viewBox="0 0 120 120" shape-rendering="crispEdges" aria-hidden="true">
  ${pixelHalo("#ff8a3d")}
  <g class="bob">${octoSprite()}</g>
  ${pixelOrbit("#ffb26b")}
  ${star(100, 18, "t1", "#ffe3bd")}${star(8, 34, "t2", "#ffb26b")}
</svg>`;

export const EMBLEM_CODEX = `<svg class="emb emb-codex px" viewBox="0 0 120 120" shape-rendering="crispEdges" aria-hidden="true">
  ${pixelHalo("#6e8cff")}
  <g class="bob">${cloudSprite()}</g>
  ${star(98, 14, "t1", "#bff3ff")}${star(6, 28, "t2", "#bff3ff")}${star(104, 92, "t3", "#e9f1ff")}
</svg>`;

export const EMBLEM_GEMINI = `<svg class="emb emb-gemini px" viewBox="0 0 120 120" shape-rendering="crispEdges" aria-hidden="true">
  ${pixelHalo("#a07bff")}
  <g class="bob">${starSprite()}</g>
  ${pixelOrbit("#d9c8ff")}
  ${star(100, 10, "t1", "#f1e9ff")}${star(6, 92, "t2", "#d9c8ff")}${star(104, 96, "t3", "#ff8fc8")}
</svg>`;

// 自訂 AI（OpenCode、Aider…使用者自己登記的）都用這個小機器人
export const EMBLEM_BOT = `<svg class="emb emb-bot px" viewBox="0 0 120 120" shape-rendering="crispEdges" aria-hidden="true">
  ${pixelHalo("#3ecf8e")}
  <g class="bob">${botSprite()}</g>
  ${pixelOrbit("#8ff0c0")}
  ${star(100, 16, "t1", "#eafff4")}${star(6, 90, "t2", "#8ff0c0")}${star(104, 96, "t3", "#ffd36b")}
</svg>`;

// 子代理用的迷你版（沒有光環）
export const MINI_CLAUDE = `<svg class="mini-ag mini-claude px" viewBox="0 0 120 124" shape-rendering="crispEdges" aria-hidden="true"><g class="bob">${octoSprite()}</g></svg>`;
export const MINI_CODEX = `<svg class="mini-ag mini-codex px" viewBox="0 10 120 100" shape-rendering="crispEdges" aria-hidden="true"><g class="bob">${cloudSprite()}</g></svg>`;
export const MINI_GEMINI = `<svg class="mini-ag mini-gemini px" viewBox="0 4 120 116" shape-rendering="crispEdges" aria-hidden="true"><g class="bob">${starSprite()}</g></svg>`;
export const MINI_BOT = `<svg class="mini-ag mini-bot px" viewBox="0 4 120 116" shape-rendering="crispEdges" aria-hidden="true"><g class="bob">${botSprite()}</g></svg>`;

// 像素動畫：全部用 steps()，一格一格跳
export const PIXEL_CSS = `
  .px, .px * { shape-rendering: crispEdges; }
  .emb.px, .mini-ag.px { image-rendering: pixelated; }
  .px .bob { animation: px-bob 1.2s steps(1, end) infinite; }
  .px .fb { visibility: hidden; }
  .px .px-legs .fa, .px .px-body .fa { animation: px-fa .8s steps(1, end) infinite; }
  .px .px-legs .fb, .px .px-body .fb { animation: px-fb .8s steps(1, end) infinite; }
  .emb-codex.px .fa, .mini-codex.px .fa { animation-duration: 1.6s; }
  .emb-codex.px .fb, .mini-codex.px .fb { animation-duration: 1.6s; }
  .emb-gemini.px .fa, .mini-gemini.px .fa { animation-duration: 2.2s; }
  .emb-gemini.px .fb, .mini-gemini.px .fb { animation-duration: 2.2s; }
  .emb-bot.px .fa, .mini-bot.px .fa { animation-duration: 1s; }
  .emb-bot.px .fb, .mini-bot.px .fb { animation-duration: 1s; }
  .px .eyes { animation: none; transform: none; }
  .px .eyes .open { animation: px-open 4.4s steps(1, end) infinite; }
  .px .eyes .shut { visibility: hidden; animation: px-shut 4.4s steps(1, end) infinite; }
  /* 光暈不用半透明方塊了（深色背景上會變成一塊塊暗色方框，看起來像破圖），改成角色本身的柔光 */
  .px .halo { display: none; }
  .emb-claude.px .bob { filter: drop-shadow(0 0 7px rgba(255, 138, 61, .38)); }
  .emb-codex.px .bob { filter: drop-shadow(0 0 7px rgba(110, 140, 255, .40)); }
  .emb-gemini.px .bob { filter: drop-shadow(0 0 7px rgba(160, 123, 255, .40)); }
  .emb-bot.px .bob { filter: drop-shadow(0 0 7px rgba(62, 207, 142, .40)); }
  .px .orbit { transform-box: view-box; transform-origin: 60px 60px; animation: px-orbit 4s steps(16, end) infinite; }
  .px .tw { transform: none; animation: px-twinkle 1.6s steps(1, end) infinite; }
  .px .tw.t2 { animation-delay: -.5s; } .px .tw.t3 { animation-delay: -1.1s; }
  .is-hot .px .bob { animation-duration: .5s; }
  .is-hot .px .fa, .is-hot .px .fb { animation-duration: .3s !important; }
  .is-hot .px .orbit { animation-duration: 1.6s; }
  .is-hot .px .halo { animation-duration: .9s; }
  @keyframes px-bob { 0% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
  @keyframes px-fa { 0% { visibility: visible; } 50% { visibility: hidden; } }
  @keyframes px-fb { 0% { visibility: hidden; } 50% { visibility: visible; } }
  @keyframes px-open { 0% { visibility: visible; } 92% { visibility: hidden; } 97% { visibility: visible; } }
  @keyframes px-shut { 0% { visibility: hidden; } 92% { visibility: visible; } 97% { visibility: hidden; } }
  @keyframes px-halo { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
  @keyframes px-orbit { to { transform: rotate(360deg); } }
  @keyframes px-twinkle { 0% { opacity: 1; } 40% { opacity: .25; } 70% { opacity: 0; } }
`;

/** 給其他圖（例如 README 的「小章魚吃提交格子」）用的小章魚零件：一格 u 個單位，左上角在 (0,0)，24×24 格 */
export function octoParts(u = 1) {
  const o = { x0: 0, y0: 0, u };
  const legs = { ...o, y0: 16 * u };
  return {
    size: 24 * u,
    body: rects(OCTO_HEAD, OCTO_PAL, o),
    legsA: rects(OCTO_LEGS_A, OCTO_PAL, legs),
    legsB: rects(OCTO_LEGS_B, OCTO_PAL, legs),
    eyesOpen: overlay(OCTO_EYES_OPEN, OCTO_PAL, o),
    eyesShut: overlay(OCTO_EYES_SHUT, OCTO_PAL, o),
    mouth: overlay(OCTO_MOUTH, OCTO_PAL, o),
  };
}
