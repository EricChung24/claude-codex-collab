#!/usr/bin/env node
// SoCollab 小章魚吃提交格子：讀某個 GitHub 帳號最近一年的提交格子，
// 畫成一張會動的 SVG —— SoCollab 的像素小章魚一格一格把有提交的方塊吃掉，吃完重來。
// 不用任何套件。每天由 .github/workflows/octopus.yml 重新產生，存到 output 分支。
//
// 用法：
//   GITHUB_TOKEN=... node scripts/contrib-octopus.mjs --user EricChung24 --out dist
//   node scripts/contrib-octopus.mjs --demo --out /tmp/octo     （不連網，用假資料試畫）
//
// 產出：<out>/socollab-octopus.svg（亮色）和 <out>/socollab-octopus-dark.svg（暗色）

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { octoParts } from "../lib/pixel.mjs";

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : def;
};
const USER = opt("user", process.env.CONTRIB_USER || "EricChung24");
const OUT = opt("out", "dist");
const DEMO = args.includes("--demo");

// ---------- 讀資料 ----------
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

async function fromGraphQL(user, token) {
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount contributionLevel weekday}}}}}}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `bearer ${token}`, "content-type": "application/json", "user-agent": "socollab-octopus" },
    body: JSON.stringify({ query, variables: { login: user } }),
  });
  if (!res.ok) throw new Error(`GraphQL HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(`GraphQL: ${json.errors[0].message}`);
  const weeks = json.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!weeks) throw new Error("GraphQL: 沒有拿到提交資料");
  return weeks.map((w) =>
    w.contributionDays.map((d) => ({ date: d.date, day: d.weekday, count: d.contributionCount, level: LEVELS[d.contributionLevel] ?? 0 })),
  );
}

// 備用：讀公開的提交格子頁面（不需要金鑰）
async function fromHTML(user) {
  const res = await fetch(`https://github.com/users/${encodeURIComponent(user)}/contributions`, {
    headers: { "user-agent": "socollab-octopus" },
  });
  if (!res.ok) throw new Error(`HTML HTTP ${res.status}`);
  const html = await res.text();
  const days = [];
  for (const m of html.matchAll(/<td\b[^>]*ContributionCalendar-day[^>]*>/g)) {
    const tag = m[0];
    const date = /data-date="([^"]+)"/.exec(tag)?.[1];
    const level = Number(/data-level="(\d)"/.exec(tag)?.[1] ?? 0);
    if (date) days.push({ date, level, count: level });
  }
  if (!days.length) throw new Error("HTML: 找不到提交格子");
  return groupWeeks(days);
}

function groupWeeks(days) {
  days.sort((a, b) => a.date.localeCompare(b.date));
  const weeks = [];
  let cur = [];
  for (const d of days) {
    d.day = new Date(d.date + "T00:00:00Z").getUTCDay();
    if (d.day === 0 && cur.length) { weeks.push(cur); cur = []; }
    cur.push(d);
  }
  if (cur.length) weeks.push(cur);
  return weeks;
}

// 假資料：固定的亂數，方便本機試畫
function demoWeeks() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const days = [];
  const end = new Date(Date.UTC(2026, 11, 17));
  for (let i = 370; i >= 0; i--) {
    const d = new Date(end - i * 864e5);
    const r = rnd();
    const level = r < 0.55 ? 0 : r < 0.75 ? 1 : r < 0.88 ? 2 : r < 0.96 ? 3 : 4;
    days.push({ date: d.toISOString().slice(0, 10), level, count: level });
  }
  return groupWeeks(days);
}

let SOURCE = "graphql";
async function loadWeeks() {
  if (DEMO) { SOURCE = "demo"; return demoWeeks(); }
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) {
    try {
      return await fromGraphQL(USER, token);
    } catch (e) {
      console.warn(`GraphQL 讀不到（${e.message}），改讀公開頁面`);
    }
  }
  SOURCE = "html";
  return fromHTML(USER);
}

// ---------- 排路線：小章魚每次去吃離自己最近、還沒吃的格子 ----------
function planRoute(cells, start) {
  const left = cells.slice();
  const route = [];
  let at = start;
  while (left.length) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < left.length; i++) {
      const c = left[i];
      // 橫向走比較順（像在讀一行字），直向距離算重一點點
      const d = Math.abs(c.x - at.x) + Math.abs(c.y - at.y) * 1.05;
      if (d < bestD) { bestD = d; best = i; }
    }
    at = left.splice(best, 1)[0];
    route.push(at);
  }
  return route;
}

// ---------- 畫 ----------
// 版面：左邊留星期、上面留標題和月份；格子圓角；小章魚放大 1.5 倍（像素仍然對齊）
const CELL = 12;
const GAP = 3;
const PITCH = CELL + GAP;
const LEFT = 36;
const TOP = 46;
const RIGHT = 20;
const BOTTOM = 18;
const S = 1.5; // 小章魚一個像素 = 1.5px（在高解析度螢幕上剛好 3 個實體像素）
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const THEMES = {
  light: {
    bg: ["#fdfcff", "#f4f1fd"], border: "#e4def6", title: "#2a2350", text: "#7a7398", accent: "#e8622a",
    empty: "#eeebf7", lv: [null, "#d8cffd", "#b19ff8", "#8466ee", "#5a37d0"],
    bite: "#ffb26b", spark: "#ff8a3d", bubble: "#b6a6ff", shadow: "rgba(60,40,120,.16)", stars: false,
  },
  dark: {
    bg: ["#100d22", "#191433"], border: "#2b2552", title: "#efebff", text: "#8d86b5", accent: "#ff9a52",
    empty: "#211c3d", lv: [null, "#3a2d7c", "#5a45c6", "#8a6bff", "#c7b8ff"],
    bite: "#ffb26b", spark: "#ffcf8a", bubble: "#7f6cff", shadow: "rgba(0,0,0,.45)", stars: true,
  },
};

const r2 = (n) => Math.round(n * 100) / 100;

function render(weeks, theme) {
  const T = THEMES[theme];
  const gridW = weeks.length * PITCH - GAP;
  const W = LEFT + gridW + RIGHT;
  const H = TOP + 7 * PITCH - GAP + BOTTOM;
  const cells = [];
  weeks.forEach((w, wx) => { for (const d of w) cells.push({ x: wx, y: d.day, level: d.level, count: d.count, date: d.date }); });
  const food = cells.filter((c) => c.level > 0);

  // 路線：從左邊外面出發，每次吃最近的格子，吃完往右邊外面走掉
  const start = { x: -4, y: 3 };
  let route = planRoute(food, start);
  if (!route.length) route = weeks.map((_, wx) => ({ x: wx, y: 3, walk: true }));
  const exit = { x: weeks.length + 4, y: route.at(-1).y, exit: true };
  const stops = [start, ...route, exit];

  // 時間：每走一格 0.12 秒，吃一口停 0.1 秒；太長就等比縮短
  let t = 0.5;
  const times = [0];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    t += Math.hypot(b.x - a.x, b.y - a.y) * 0.12 + (b.exit || b.walk ? 0 : 0.1);
    times.push(t);
  }
  const MAX_MOVE = 50;
  const k = t > MAX_MOVE ? MAX_MOVE / t : 1;
  for (let i = 0; i < times.length; i++) times[i] *= k;
  const moveEnd = times.at(-1);
  const REFILL = 0.4; // 走掉以後，格子從左到右像波浪一樣長回來
  const WAVE = weeks.length * 0.025 + 0.6;
  const TOTAL = r2(moveEnd + REFILL + WAVE + 0.8);
  const pct = (s) => Math.min(100, Math.max(0, Math.round((s / TOTAL) * 10000) / 100));

  const gx = (x) => LEFT + x * PITCH;
  const gy = (y) => TOP + y * PITCH;
  // 嘴巴（像素 12, 12）對準格子中心，座標落在半像素上，高解析度螢幕不糊
  const ox = (x) => r2(gx(x) + CELL / 2 - 12 * S);
  const oy = (y) => r2(gy(y) + CELL / 2 - 12 * S);

  const eatAt = new Map();
  route.forEach((c, i) => { if (!c.walk) eatAt.set(`${c.x},${c.y}`, times[i + 1]); });

  // ---- 底層：空格子 ----
  let base = "";
  for (const c of cells) base += `<rect x="${gx(c.x)}" y="${gy(c.y)}" width="${CELL}" height="${CELL}" rx="3"/>`;

  // ---- 有提交的格子：吃到時彈一下、變橘、縮掉，冒出小火花；最後波浪長回來 ----
  let css = "";
  let foodSvg = "";
  let sparks = "";
  let n = 0;
  for (const c of cells) {
    if (c.level === 0) continue;
    const x = gx(c.x);
    const y = gy(c.y);
    const when = eatAt.get(`${c.x},${c.y}`);
    const fill = T.lv[c.level];
    if (when == null) {
      foodSvg += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="3" fill="${fill}"/>`;
      continue;
    }
    const id = (n++).toString(36);
    const back = moveEnd + REFILL + c.x * 0.025;
    // 吃到：彈大一下再縮掉；波浪到這一欄時長回來（顏色不變，橘色交給火花）
    css += `@keyframes f${id}{0%,${pct(when)}%{transform:none}${pct(when + 0.07)}%{transform:scale(1.35)}${pct(when + 0.3)}%,${pct(back)}%{transform:scale(0)}${pct(back + 0.22)}%{transform:scale(1.15)}${pct(back + 0.4)}%,to{transform:none}}`;
    foodSvg += `<rect class="f" style="animation-name:f${id}" x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="3" fill="${fill}"/>`;
    // 火花：四個小方塊，大家共用同一段動畫，只差開始的時間
    sparks += `<path class="sp" style="animation-delay:${r2(when)}s" d="M${x + 5} ${y - 3}h2v3h-2zm0 15h2v3h-2zm-8-8h3v2h-3zm15 0h3v2h-3z"/>`;
  }

  // ---- 小章魚的路線（每段走得有快有慢，比較像在游）----
  let move = "@keyframes go{";
  stops.forEach((s, i) => {
    move += `${pct(times[i])}%{transform:translate(${ox(s.x)}px,${oy(s.y)}px);animation-timing-function:cubic-bezier(.45,0,.3,1)}`;
  });
  move += `100%{transform:translate(${ox(exit.x)}px,${oy(exit.y)}px)}}`;

  // ---- 文字：標題、總數、月份、星期 ----
  const font = `font-family="ui-sans-serif,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',sans-serif"`;
  const total = SOURCE === "graphql" ? cells.reduce((s, c) => s + (c.count || 0), 0) : food.length;
  const right = SOURCE === "graphql" ? `${total.toLocaleString("en-US")} contributions in the last year` : `${food.length} active days in the last year`;
  let labels =
    `<text x="${LEFT}" y="24" ${font} font-size="13" font-weight="700" fill="${T.title}">SoCollab<tspan fill="${T.accent}" dx="6">●</tspan><tspan fill="${T.text}" font-weight="500" dx="6">${USER}</tspan></text>` +
    `<text x="${W - RIGHT}" y="24" ${font} font-size="11.5" fill="${T.text}" text-anchor="end">${right}</text>`;
  let lastCol = -9;
  let lastMonth = -1;
  weeks.forEach((w, wx) => {
    const m = new Date(w[0].date + "T00:00:00Z").getUTCMonth();
    if (m !== lastMonth) {
      if (wx - lastCol >= 3 && wx <= weeks.length - 2) {
        labels += `<text x="${gx(wx)}" y="${TOP - 8}" ${font} font-size="10" fill="${T.text}">${MONTHS[m]}</text>`;
        lastCol = wx;
      }
      lastMonth = m;
    }
  });
  for (const [row, name] of [[1, "Mon"], [3, "Wed"], [5, "Fri"]]) {
    labels += `<text x="${LEFT - 8}" y="${gy(row) + 9.5}" ${font} font-size="10" fill="${T.text}" text-anchor="end">${name}</text>`;
  }

  // ---- 暗色版：會閃的小星星 ----
  let stars = "";
  if (T.stars) {
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) {
      const sx = r2(8 + rnd() * (W - 16));
      const sy = r2(6 + rnd() * (H - 12));
      const sz = rnd() < 0.25 ? 2 : 1.4;
      stars += `<rect class="tw" x="${sx}" y="${sy}" width="${sz}" height="${sz}" fill="#cfc6ff" style="animation-delay:-${r2(rnd() * 4)}s;animation-duration:${r2(2.6 + rnd() * 2.4)}s"/>`;
    }
  }

  // ---- 小章魚：影子、身體、會換的腳、會眨的眼、冒泡泡 ----
  const P = octoParts(1);
  const octo =
    `<g class="octo" style="transform:translate(${ox(start.x)}px,${oy(start.y)}px)">` +
    `<ellipse cx="${12 * S}" cy="${23.6 * S}" rx="${8 * S}" ry="${1.5 * S}" fill="${T.shadow}"/>` +
    `<g class="bub" fill="${T.bubble}"><rect class="b b1" x="${17 * S}" y="${4 * S}" width="3" height="3" rx="1"/><rect class="b b2" x="${20 * S}" y="${7 * S}" width="2" height="2" rx="1"/><rect class="b b3" x="${15 * S}" y="${2 * S}" width="2.5" height="2.5" rx="1"/></g>` +
    `<g class="bob" shape-rendering="crispEdges" transform="scale(${S})">${P.body}<g class="la">${P.legsA}</g><g class="lb">${P.legsB}</g>` +
    `<g class="eo">${P.eyesOpen}</g><g class="es">${P.eyesShut}</g>${P.mouth}</g></g>`;

  const style =
    `.f,.sp{animation-duration:${TOTAL}s;animation-iteration-count:infinite;animation-timing-function:linear;transform-box:fill-box;transform-origin:center}` +
    `.sp{opacity:0;fill:${T.spark};animation-name:sp}` +
    `@keyframes sp{0%{opacity:0;transform:scale(.4)}${pct(0.12)}%{opacity:1;transform:scale(1) rotate(20deg)}${pct(0.5)}%,to{opacity:0;transform:scale(1.7) rotate(45deg)}}` +
    css +
    move +
    `.octo{animation:go ${TOTAL}s linear infinite}` +
    `@keyframes la{0%,49.9%{opacity:1}50%,100%{opacity:0}}@keyframes lb{0%,49.9%{opacity:0}50%,100%{opacity:1}}` +
    `.la{animation:la .32s steps(1) infinite}.lb{animation:lb .32s steps(1) infinite}` +
    `@keyframes bob{0%,100%{transform:scale(${S}) translateY(0)}50%{transform:scale(${S}) translateY(-1px)}}.bob{animation:bob .32s steps(1) infinite}` +
    `@keyframes blink{0%,93%{opacity:1}94%,97%{opacity:0}98%,100%{opacity:1}}@keyframes blink2{0%,93%{opacity:0}94%,97%{opacity:1}98%,100%{opacity:0}}` +
    `.eo{animation:blink 3.4s steps(1) infinite}.es{opacity:0;animation:blink2 3.4s steps(1) infinite}` +
    `@keyframes up{0%{transform:translateY(4px);opacity:0}25%{opacity:.85}100%{transform:translateY(-16px);opacity:0}}` +
    `.b{opacity:0;animation:up 2.4s ease-out infinite}.b2{animation-delay:-.8s}.b3{animation-delay:-1.6s}` +
    `@keyframes tw{0%,100%{opacity:.15}50%{opacity:.9}}.tw{animation:tw 3s ease-in-out infinite}` +
    `@media (prefers-reduced-motion:reduce){.octo,.la,.lb,.bob,.eo,.es,.b,.f,.sp,.tw{animation:none}}`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="SoCollab octopus eating ${USER}'s contribution grid">` +
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.bg[0]}"/><stop offset="1" stop-color="${T.bg[1]}"/></linearGradient></defs>` +
    `<style>${style}</style>` +
    `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="url(#bg)" stroke="${T.border}"/>` +
    stars + labels +
    `<g fill="${T.empty}">${base}</g><g>${foodSvg}</g><g>${sparks}</g>${octo}</svg>\n`
  );
}

const weeks = (await loadWeeks()).slice(-53);
mkdirSync(OUT, { recursive: true });
const light = render(weeks, "light");
const dark = render(weeks, "dark");
writeFileSync(join(OUT, "socollab-octopus.svg"), light);
writeFileSync(join(OUT, "socollab-octopus-dark.svg"), dark);
const eaten = weeks.flat().filter((d) => d.level > 0).length;
console.log(`✓ ${USER}（${SOURCE}）：${weeks.length} 週、${eaten} 格有提交 → ${OUT}/socollab-octopus.svg（${(light.length / 1024).toFixed(1)} KB）、socollab-octopus-dark.svg（${(dark.length / 1024).toFixed(1)} KB）`);
