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

async function loadWeeks() {
  if (DEMO) return demoWeeks();
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) {
    try {
      return await fromGraphQL(USER, token);
    } catch (e) {
      console.warn(`GraphQL 讀不到（${e.message}），改讀公開頁面`);
    }
  }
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
const CELL = 11;
const GAP = 3;
const PITCH = CELL + GAP;
const PAD_X = 16;
const PAD_Y = 18;
const OCTO = 24; // 小章魚 24×24（一個像素 = 1）

const THEMES = {
  light: { empty: "#ebe8f3", lv: ["#ebe8f3", "#cfc6f5", "#a491f0", "#7058df", "#4528a8"], bite: "#ffb26b" },
  dark: { empty: "#1d1a33", lv: ["#1d1a33", "#30285f", "#4c3aa6", "#7c63f0", "#b9a8ff"], bite: "#ff8a3d" },
};

function render(weeks, theme) {
  const T = THEMES[theme];
  const W = PAD_X * 2 + weeks.length * PITCH - GAP;
  const H = PAD_Y * 2 + 7 * PITCH - GAP;
  const cells = [];
  weeks.forEach((w, wx) => {
    for (const d of w) {
      cells.push({ x: wx, y: d.day, level: d.level, date: d.date });
    }
  });
  const food = cells.filter((c) => c.level > 0);

  // 路線：從格子左邊外面出發，吃完往右邊外面走掉
  const start = { x: -3, y: 3 };
  let route = planRoute(food, start);
  if (!route.length) {
    // 這一年沒有提交：小章魚就沿著中間散步過去
    route = weeks.map((_, wx) => ({ x: wx, y: 3, level: 0, walk: true }));
  }
  const exit = { x: weeks.length + 3, y: route.at(-1).y, exit: true };
  const stops = [start, ...route, exit];

  // 時間：每走一格 0.11 秒，吃一口停 0.06 秒；整段太長就等比縮短
  let t = 0.6;
  const times = [0];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    t += dist * 0.11 + (b.exit || b.walk ? 0 : 0.06);
    times.push(t);
  }
  const MAX_MOVE = 48;
  const scale = t > MAX_MOVE ? MAX_MOVE / t : 1;
  for (let i = 0; i < times.length; i++) times[i] *= scale;
  const HOLD = 2.2; // 吃完、整片空了以後停一下再重來
  const TOTAL = +(times.at(-1) + HOLD).toFixed(2);
  const pct = (s) => +((s / TOTAL) * 100).toFixed(3);

  const cx = (x) => PAD_X + x * PITCH + CELL / 2;
  const cy = (y) => PAD_Y + y * PITCH + CELL / 2;
  // 小章魚頭的中心大約在 (12, 10)，讓嘴巴對準格子中心
  const ox = (x) => +(cx(x) - 12).toFixed(1);
  const oy = (y) => +(cy(y) - 11).toFixed(1);

  // 每一格自己的動畫：吃到之前有顏色，吃到那一下閃一下橘色，然後變空
  const eatAt = new Map();
  route.forEach((c, i) => { if (!c.walk) eatAt.set(`${c.x},${c.y}`, times[i + 1]); });

  let css = "";
  let rects = "";
  let k = 0;
  for (const c of cells) {
    const x = PAD_X + c.x * PITCH;
    const y = PAD_Y + c.y * PITCH;
    const when = eatAt.get(`${c.x},${c.y}`);
    if (when == null) {
      rects += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2" fill="${T.lv[c.level]}"/>`;
      continue;
    }
    const name = `c${k++}`;
    const p = pct(when);
    const p2 = Math.min(pct(when + 0.18), 99.9);
    css += `@keyframes ${name}{0%,${p}%{fill:${T.lv[c.level]}}${(p + 0.01).toFixed(3)}%{fill:${T.bite}}${p2}%,100%{fill:${T.empty}}}.${name}{animation:${name} ${TOTAL}s linear infinite}`;
    rects += `<rect class="${name}" x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2" fill="${T.lv[c.level]}"/>`;
  }

  // 小章魚的路線：每一站一個關鍵影格
  let move = "@keyframes go{";
  stops.forEach((s, i) => {
    move += `${pct(times[i])}%{transform:translate(${ox(s.x)}px,${oy(s.y)}px)}`;
  });
  move += `100%{transform:translate(${ox(exit.x)}px,${oy(exit.y)}px)}}`;
  // 走到右邊外面停住，下一輪從左邊外面出發（兩邊都在畫面外，看不到跳回去）

  const P = octoParts(1);
  const style =
    css +
    move +
    `.octo{animation:go ${TOTAL}s linear infinite}` +
    `@keyframes la{0%,49.9%{opacity:1}50%,100%{opacity:0}}@keyframes lb{0%,49.9%{opacity:0}50%,100%{opacity:1}}` +
    `.la{animation:la .36s steps(1) infinite}.lb{animation:lb .36s steps(1) infinite}` +
    `@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1px)}}.bob{animation:bob .36s steps(1) infinite}` +
    `@keyframes blink{0%,92%{opacity:1}93%,97%{opacity:0}98%,100%{opacity:1}}@keyframes blink2{0%,92%{opacity:0}93%,97%{opacity:1}98%,100%{opacity:0}}` +
    `.eo{animation:blink 3.1s steps(1) infinite}.es{opacity:0;animation:blink2 3.1s steps(1) infinite}` +
    `@media (prefers-reduced-motion:reduce){.octo,.la,.lb,.bob,.eo,.es,[class^=c]{animation:none}}`;

  const octo =
    `<g class="octo" style="transform:translate(${ox(start.x)}px,${oy(start.y)}px)">` +
    `<g class="bob">${P.body}<g class="la">${P.legsA}</g><g class="lb">${P.legsB}</g>` +
    `<g class="eo">${P.eyesOpen}</g><g class="es">${P.eyesShut}</g>${P.mouth}</g></g>`;

  const label = theme === "dark" ? "dark" : "light";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" shape-rendering="crispEdges" role="img" aria-label="SoCollab octopus eating ${USER}'s contribution grid (${label})">` +
    `<style>${style}</style>` +
    `<g>${rects}</g>${octo}</svg>\n`
  );
}

const weeks = (await loadWeeks()).slice(-53);
mkdirSync(OUT, { recursive: true });
const light = render(weeks, "light");
const dark = render(weeks, "dark");
writeFileSync(join(OUT, "socollab-octopus.svg"), light);
writeFileSync(join(OUT, "socollab-octopus-dark.svg"), dark);
const eaten = weeks.flat().filter((d) => d.level > 0).length;
console.log(`✓ ${USER}: ${weeks.length} 週、${eaten} 格有提交 → ${OUT}/socollab-octopus.svg（${(light.length / 1024).toFixed(1)} KB）、socollab-octopus-dark.svg`);
