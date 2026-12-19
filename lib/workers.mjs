// 子代理：實作的 AI 把工作拆成幾份，同時開好幾個「迷你分身」各做一份
// 比喻：工程師把工作拆給幾位實習生，每人拿一份影印的資料夾在自己桌上做，
// 做完把改過的檔案交回來，工程師再放回正本。
//   - 每份有清楚的標籤：哪個模組（A、B…）、什麼角色（前端、後端、測試…）、負責哪幾個案號、負責哪些檔案
//   - 有依賴的分批做：「寫測試」要等「做功能」交回來、放進正本之後才開始（第 2 批），沒依賴的同時做
//   - 一批一批照順序合併回正本。兩份改到同一個檔案時，留「有說這個檔案歸它管」的那份；都沒說就留先交的，另一份記下來給審查看
//   - 某一份失敗，只有等它的那幾份跳過，其他照做
//   - 每一棒的分工表寫進 .collab/SUBTASKS.md，之後的人看得到誰做了什麼
//   - 每個分身在自己的資料夾副本裡工作（暫存資料夾，不在你的工作資料夾裡）
//   - 用比主代理低一階的模型（可以在設定裡改）
//   - 同時最多開幾個由 --workers 決定
//   - 暫停、緊急停止、沒額度都會一起處理；結案時會把副本收掉

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { diffSnapshots, snapshot } from "./journal.mjs";
import { isEn } from "./lang.mjs";
import { idsIn, letterOf, roleKey } from "./modules.mjs";

export const MAX_WORKERS = 6;
const COPY_SKIP = new Set([".collab", ".git", "node_modules"]);

/** 從規劃或審查的回覆裡拿出子任務：```subtasks [{"title","module","role","ids","deps","detail","files"}] ``` */
export function parseSubtasks(text, max = MAX_WORKERS) {
  const m = /```subtasks\s*\n([\s\S]*?)```/i.exec(String(text ?? ""));
  if (!m) return [];
  let arr;
  try {
    arr = JSON.parse(m[1]);
  } catch {
    return [];
  }
  if (!Array.isArray(arr)) arr = Array.isArray(arr?.subtasks) ? arr.subtasks : [];
  return arr
    .filter((x) => x && typeof x.title === "string" && x.title.trim())
    .slice(0, max)
    .map((x) => {
      const out = {
        title: x.title.trim().slice(0, 120),
        detail: String(x.detail ?? "").slice(0, 3000),
        files: (Array.isArray(x.files) ? x.files : []).filter((f) => typeof f === "string").slice(0, 30).map((f) => f.slice(0, 200)),
      };
      const mod = String(x.module ?? "").trim().toUpperCase().slice(0, 1);
      if (/^[A-Z]$/.test(mod)) out.module = mod;
      const role = roleKey(x.role);
      if (role) out.role = role;
      const ids = (Array.isArray(x.ids) ? x.ids : []).map((v) => String(v).trim().toUpperCase()).filter((v) => /^[A-Z]\d{2,3}$/.test(v)).slice(0, 8);
      if (ids.length) out.ids = ids;
      const deps = (Array.isArray(x.deps) ? x.deps : x.deps != null ? [x.deps] : []).map((v) => (typeof v === "number" ? v : String(v).trim())).filter((v) => (typeof v === "number" ? Number.isInteger(v) && v > 0 && v <= max : /^\d+$|^[A-Z]\d{2,3}$/i.test(v))).map((v) => (typeof v === "string" && /^\d+$/.test(v) ? Number(v) : typeof v === "string" ? v.toUpperCase() : v)).slice(0, 6);
      if (deps.length) out.deps = deps;
      return out;
    });
}

/**
 * 設了子代理就一定分工：不管 AI 有沒有拆、拆了幾份，都整理成剛好 n 份。
 *   - AI 拆的比 n 多：多的併到份數比較少的那幾份（依賴也一起帶過去）
 *   - AI 拆的比 n 少（或沒拆）：先用任務清單裡還沒做、也還沒人負責的案號補；還不夠就補固定的幫手工作（測試、說明、自我檢查）
 *   - 完全沒拆：照模組把案號分給每一份（同一個模組的案號盡量放同一份，一份負責一塊）
 *   - 都沒有可分的：第 1 份做主要的實作，其他份當幫手
 * 比喻：工頭手上有 n 位工人就一定派 n 份工，不會讓人站著看；同一棟的工程盡量交給同一組人。
 * 每份會帶 deps（要等哪幾份，1 開始的編號）和 wave（第幾批做）。
 */
export function planSlices(parsed, n, openTasks = [], en = isEn()) {
  n = Math.max(1, Math.floor(n) || 1);
  const out = (parsed || []).filter((x) => x && x.title).map((x, k) => ({
    title: x.title, detail: x.detail || "", files: [...(x.files || [])], from: "plan",
    ...(x.module ? { module: x.module } : {}), ...(x.role ? { role: x.role } : {}), ...(x.ids?.length ? { ids: [...x.ids] } : {}),
    deps: [...(x.deps || [])], _orig: [k + 1],
  }));
  // 案號依賴（deps 寫 "A01"）換成那一份的編號
  const idOwner = (id) => out.findIndex((x) => (x.ids || idsIn(x.title)).includes(id));
  for (const x of out) x.deps = x.deps.map((d) => (typeof d === "string" ? idOwner(d) + 1 : d)).filter((d) => d > 0);
  // 太多份：把多出來的併進目前最輕的那份
  while (out.length > n) {
    const extra = out.pop();
    const light = out.reduce((a, b) => (b.files.length < a.files.length ? b : a), out[0]);
    light.title = clipTitle(`${light.title} + ${extra.title}`);
    light.detail = [light.detail, `${en ? "Also: " : "另外："}${extra.title}${extra.detail ? ` — ${extra.detail}` : ""}`].filter(Boolean).join("\n");
    for (const f of extra.files) if (!light.files.includes(f)) light.files.push(f);
    if (extra.ids?.length) light.ids = [...new Set([...(light.ids || idsIn(light.title)), ...extra.ids])].slice(0, 8);
    light._orig.push(...extra._orig);
    light.deps.push(...extra.deps);
  }
  // 原本的編號 → 併完以後的編號
  const where = new Map();
  out.forEach((x, k) => x._orig.forEach((o) => where.set(o, k + 1)));
  out.forEach((x, k) => {
    x.deps = [...new Set(x.deps.map((d) => where.get(d)).filter((d) => d && d !== k + 1))];
    delete x._orig;
  });
  // 太少份：先拿還沒人負責的案號
  const taken = out.map((x) => `${x.title} ${(x.ids || []).join(" ")}`).join(" ");
  const free = (openTasks || []).filter((t) => t && !t.done && !(t.id && taken.includes(t.id)));
  if (!out.length && free.length) {
    // 完全沒拆：照模組排好，切成 k 段連續的（同一個模組的案號盡量在同一份）
    const k = Math.min(n, free.length);
    const sorted = [...free].sort((a, b) => letterOf(a.id).localeCompare(letterOf(b.id)));
    for (let i = 0; i < k; i++) {
      const items = sorted.slice(Math.round((i * sorted.length) / k), Math.round(((i + 1) * sorted.length) / k));
      out.push({
        title: clipTitle(items.map((t) => `${t.id ? t.id + " " : ""}${t.text}`).join(" + ")),
        detail: (items.length > 1 ? (en ? "Do these items from the task list: " : "負責任務清單裡的這幾項：") : (en ? "Do this item from the task list: " : "負責任務清單裡的這一項：")) + items.map((t) => `${t.id ? t.id + " " : ""}${t.text}`).join(en ? "; " : "；"),
        files: [], from: "tasks", ids: items.map((t) => t.id).filter(Boolean), deps: [],
      });
    }
  } else {
    for (const t of free) {
      if (out.length >= n) break;
      const label = `${t.id ? t.id + " " : ""}${t.text}`;
      out.push({ title: clipTitle(label), detail: (en ? "Do this item from the task list: " : "負責任務清單裡的這一項：") + label, files: [], from: "tasks", ...(t.id ? { ids: [t.id] } : {}), deps: [] });
    }
  }
  if (!out.length) out.push({ title: en ? "Main build" : "主要實作", detail: en ? "Do this round's main work as instructed." : "照指示完成這一輪的主要工作。", files: [], from: "main", deps: [] });
  // 還不夠：補幫手工作（彼此改不同的檔案，不跟主要實作搶）
  const helpers = HELPERS(en);
  for (let h = 0; out.length < n; h++) {
    const base = helpers[h % helpers.length];
    const round = Math.floor(h / helpers.length);
    out.push({ ...base, title: round ? `${base.title} ${round + 1}` : base.title, files: [...base.files], from: "helper", deps: [] });
  }
  const waves = planWaves(out.map((x) => x.deps));
  return out.map((x, i) => ({ ...x, deps: waves.deps[i], wave: waves.wave[i], slot: i + 1 }));
}

/**
 * 依賴 → 第幾批：沒依賴的第 1 批；等別份的，排在它等的那份後面一批。
 * 繞圈的依賴（1 等 2、2 等 1）拿掉，避免大家互等。回傳 { wave: [1,1,2…], deps: [[],[],[1]…] }
 */
export function planWaves(depsList) {
  const n = depsList.length;
  const deps = depsList.map((d, i) => [...new Set((d || []).filter((x) => Number.isInteger(x) && x >= 1 && x <= n && x !== i + 1))]);
  const wave = new Array(n).fill(0);
  const visiting = new Set();
  const calc = (i) => {
    if (wave[i]) return wave[i];
    visiting.add(i);
    let w = 1;
    deps[i] = deps[i].filter((d) => !visiting.has(d - 1)); // 會繞回自己的依賴不算
    for (const d of deps[i]) w = Math.max(w, calc(d - 1) + 1);
    visiting.delete(i);
    return (wave[i] = w);
  };
  for (let i = 0; i < n; i++) calc(i);
  return { wave, deps };
}
function clipTitle(t) {
  const s = String(t).replace(/\s+/g, " ").trim();
  return s.length > 120 ? s.slice(0, 117) + "…" : s;
}
const HELPERS = (en) => en
  ? [
      { title: "Self-check (read only)", detail: "Read the code and the requirements, and list concrete problems or missing pieces for the reviewer. Don't change any file; just report.", files: [] },
      { title: "Tests / test checklist", detail: "Add or update tests for this round's work (or a short manual test checklist in TESTING.md if the project has no tests). Only touch test files or TESTING.md.", files: ["TESTING.md"] },
      { title: "How-to notes", detail: "Update the how-to (README or USAGE.md) for what this round adds. Only touch documentation files.", files: ["USAGE.md"] },
      { title: "Edge cases", detail: "Look for edge cases (empty input, errors, small screens) in this round's work and list them with suggested fixes. Don't change any file; just report.", files: [] },
    ]
  : [
      { title: "自我檢查（只看不改）", detail: "讀過程式和需求，列出具體的問題或還缺的部分給審查參考。不要改任何檔案，只回報。", files: [] },
      { title: "測試／測試清單", detail: "幫這一輪的工作補上或更新測試（專案沒有測試的話，在 TESTING.md 寫一份簡短的手動測試清單）。只動測試檔或 TESTING.md。", files: ["TESTING.md"] },
      { title: "使用說明", detail: "把這一輪新增的東西寫進使用說明（README 或 USAGE.md）。只動說明文件。", files: ["USAGE.md"] },
      { title: "邊界情況", detail: "找這一輪工作的邊界情況（空的輸入、出錯、小螢幕），列出來並附建議的修法。不要改任何檔案，只回報。", files: [] },
    ];

// 流水線模式：依賴只在真的需要別份做好的檔案時才標；要的只是介面，就把介面寫清楚，兩邊同時開工
const PIPE_DEPS_ZH = `- deps：只有在「沒有別份做好的檔案就完全沒辦法開始」時才寫那幾份的編號（從 1 開始，例如 [1]）；那一份一做完、合併回正本，這份就馬上開始（不用等其他份）。只是要知道介面（函式名稱、資料長什麼樣子）的，不要寫 deps，把介面寫進兩邊的 detail，大家同時做`;
const PIPE_DEPS_EN = `- deps: only list other parts' numbers (from 1, for example [1]) when this part truly can't start without their finished files; as soon as those parts are done and merged back, this part starts (it doesn't wait for the others). If it only needs to know an interface (function names, the shape of the data), don't use deps: write the interface into both parts' detail so they work at the same time`;
const PIPE_SMALL_ZH = "工作很小也要拆：例如一份做主要功能、一份照需求和介面同時寫測試（不用等功能做好）、一份寫說明、一份只看不改做自我檢查。沒寫這個區塊的話，系統會照任務清單、依模組自動分。";
const PIPE_SMALL_EN = "Split it even when the work is small: for example one part does the main feature, one writes tests from the requirements and the interface at the same time (no need to wait for the feature), one writes the how-to, and one only reads and checks. If you leave this block out, the system splits the work by the task list, module by module.";
export const SUBTASK_ASK = (n, who = "", { pipeline = false } = {}) => {
  const t = isEn() ? SUBTASK_ASK_EN(n, who) : SUBTASK_ASK_ZH(n, who);
  if (!pipeline) return t;
  return t
    .replace(/^- deps：.*$/m, PIPE_DEPS_ZH).replace(/^- deps: .*$/m, PIPE_DEPS_EN)
    .replace(/^工作很小也要拆：.*$/m, PIPE_SMALL_ZH).replace(/^Split it even when the work is small: .*$/m, PIPE_SMALL_EN);
};
const SUBTASK_ASK_ZH = (n, who = "") => `
使用者設了 ${n} 個子代理（迷你分身${who ? `：${who}` : ""}，各自在資料夾副本裡同時做，做完合併回來），所以實作一定會分成 ${n} 份。
請在回覆最後把下一棒的實作拆成剛好 ${n} 份，每份貼好標籤：
- module：這份屬於哪個模組（字母，例如 "B"）；ids：負責哪幾個案號（例如 ["B01","B02"]），同一個模組的案號盡量交給同一份
- role：角色，只能是 前端／後端／資料／測試／文件／部署／檢查 其中一個
- files：這份負責的檔案（別份不能改）；彼此不要改同一個檔案
- deps：要等別份做完才能開始的，寫那幾份的編號（從 1 開始，例如 [1]）；系統會等它們做完、合併回正本後才讓這份開始（第 2 批）。沒有依賴就寫 []，大家同時做
- title 前面帶負責的案號；detail 寫清楚要做什麼、怎樣算完成
\`\`\`subtasks
[{"title":"A01 子任務名稱","module":"A","role":"前端","ids":["A01"],"deps":[],"detail":"具體要做什麼、怎樣算完成","files":["會改到的檔案"]}]
\`\`\`
工作很小也要拆：例如一份做主要功能、一份補測試（deps 寫做功能的那一份）、一份寫說明、一份只看不改做自我檢查。沒寫這個區塊的話，系統會照任務清單、依模組自動分。`;
const SUBTASK_ASK_EN = (n, who = "") => `
The user set ${n} sub-agents (mini helpers${who ? `: ${who}` : ""}; each works in its own copy of the folder, and the results are merged back), so the build is always split into ${n} parts.
At the end of your reply, split the next build into exactly ${n} parts and label each one:
- module: which module it belongs to (a letter, for example "B"); ids: which case IDs it owns (for example ["B01","B02"]); keep one module's IDs in the same part where you can
- role: exactly one of front end / back end / data / tests / docs / deploy / review
- files: the files this part owns (no other part may change them); no two parts change the same file
- deps: if this part can only start after other parts are done, list their numbers (from 1, for example [1]); the system waits until they're done and merged back, then starts this part (wave 2). No dependency: [] so everyone works at the same time
- start each title with its case IDs; detail says exactly what to do and what counts as done
\`\`\`subtasks
[{"title":"A01 sub-task name","module":"A","role":"front end","ids":["A01"],"deps":[],"detail":"what exactly to do and what counts as done","files":["files it will change"]}]
\`\`\`
Split it even when the work is small: for example one part does the main feature, one adds tests (deps: the feature part), one writes the how-to, and one only reads and checks. If you leave this block out, the system splits the work by the task list, module by module.`;

export function workerRoot(runId, env = process.env) {
  return path.join(env.COLLAB_WORKER_DIR || path.join(os.tmpdir(), "claude-codex-collab-workers"), String(runId).replace(/[^\w-]/g, ""));
}

/** 複製工作資料夾（不含 .collab、.git；node_modules 用連結，不複製）。
 *  例外：.collab/attachments（使用者插話附的檔案）要一起帶過去，子代理才看得到 */
export function copyWorkspace(src, dst) {
  rmSync(dst, { recursive: true, force: true });
  mkdirSync(dst, { recursive: true });
  // 自己走一遍資料夾複製（不用 cpSync 的 filter：有些 Node 版本在 Windows 上不照 filter 走，會把 .collab 整個複製過去）
  const walk = (from, to, top) => {
    let entries;
    try { entries = readdirSync(from, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const a = path.join(from, e.name), b = path.join(to, e.name);
      if (top && e.name === ".collab" && e.isDirectory()) {
        // .collab 只複製附件
        const att = path.join(a, "attachments");
        if (existsSync(att)) { mkdirSync(path.join(b, "attachments"), { recursive: true }); walk(att, path.join(b, "attachments"), false); }
        else mkdirSync(b, { recursive: true });
        continue;
      }
      if (top && COPY_SKIP.has(e.name)) continue;
      if (e.isDirectory()) { mkdirSync(b, { recursive: true }); walk(a, b, false); }
      else if (e.isFile()) {
        copyFileSync(a, b);
        try { const st = statSync(a); utimesSync(b, st.atime, st.mtime); } catch {}
      } else if (e.isSymbolicLink()) {
        try { symlinkSync(readlinkSync(a), b); } catch {}
      }
    }
  };
  walk(src, dst, true);
  const nm = path.join(src, "node_modules");
  if (existsSync(nm)) {
    try {
      symlinkSync(nm, path.join(dst, "node_modules"), process.platform === "win32" ? "junction" : "dir");
    } catch {
      /* 連不了就算了：子代理需要套件時自己會說 */
    }
  }
}

/** 和 copyWorkspace 一樣，但不卡住程式：好幾份同時複製、儀表板照樣有回應 */
export async function copyWorkspaceAsync(src, dst, { include = null } = {}) {
  const fsp = await import("node:fs/promises");
  await fsp.rm(dst, { recursive: true, force: true });
  await fsp.mkdir(dst, { recursive: true });
  let copied = 0;
  const relOf = (a) => path.relative(src, a).split(path.sep).join("/");
  const walk = async (from, to, top) => {
    let entries;
    try { entries = await fsp.readdir(from, { withFileTypes: true }); } catch { return; }
    const jobs = [];
    for (const e of entries) {
      const a = path.join(from, e.name), b = path.join(to, e.name);
      if (top && e.name === ".collab" && e.isDirectory()) {
        const att = path.join(a, "attachments");
        jobs.push((async () => {
          if (existsSync(att)) { await fsp.mkdir(path.join(b, "attachments"), { recursive: true }); await walk(att, path.join(b, "attachments"), false); }
          else await fsp.mkdir(b, { recursive: true });
        })());
        continue;
      }
      if (top && COPY_SKIP.has(e.name)) continue;
      // 蜂群：只複製這隻工蜂看得到的檔案（include 回傳 false 的跳過；附件一定給）
      const hidden = include && !relOf(a).startsWith(".collab/") && !include(relOf(a));
      if (e.isDirectory()) jobs.push(fsp.mkdir(b, { recursive: true }).then(() => walk(a, b, false)));
      else if (e.isFile()) { if (!hidden) { copied++; jobs.push(fsp.copyFile(a, b).then(() => fsp.stat(a)).then((st) => fsp.utimes(b, st.atime, st.mtime)).catch(() => {})); } }
      else if (e.isSymbolicLink() && !hidden) jobs.push(fsp.readlink(a).then((l) => fsp.symlink(l, b)).catch(() => {}));
      // 一次最多同時開 64 個檔案，免得 Windows 上檔案開太多
      if (jobs.length >= 64) await Promise.all(jobs.splice(0));
    }
    await Promise.all(jobs);
  };
  await walk(src, dst, true);
  const nm = path.join(src, "node_modules");
  if (existsSync(nm)) {
    try { symlinkSync(nm, path.join(dst, "node_modules"), process.platform === "win32" ? "junction" : "dir"); } catch {}
  }
  return { files: copied };
}

/** 檔案是不是這一份說好要負責的（寫 "src/" 代表整個資料夾） */
export function owns(files, rel) {
  return (files || []).some((f) => {
    const d = String(f).replace(/\\/g, "/").replace(/^\.\//, "");
    return d === rel || (d.endsWith("/") && rel.startsWith(d));
  });
}

/**
 * 把每個分身改過的檔案放回正本。
 *   - 兩份改到同一個檔案：留「有說這個檔案歸它管」（files 裡有）的那份；都沒說或都說了，留先交的
 *   - 改了沒說要負責的檔案：照樣放回，但記在 outside（越界），給審查看
 * 回傳 { applied: [{ path, from, kind }], conflicts: [{ path, kept, dropped, why }], outside: [{ path, from }] }
 */
export function mergeBack(main, results, base) {
  const changes = [];
  for (const r of results) {
    if (!r.ok || !r.dir) continue;
    // 蜂群的工蜂只拿到一部分檔案：沒給它的檔案不算它刪掉的
    const b = r.visible ? Object.fromEntries(Object.entries(base).filter(([k]) => k.startsWith(".collab/") || r.visible(k))) : base;
    const ch = diffSnapshots(b, snapshot(r.dir));
    for (const [list, kind] of [[ch.added, "add"], [ch.modified, "mod"], [ch.deleted, "del"]]) {
      for (const rel of list) if (rel.split("/")[0] !== "node_modules") changes.push({ rel, kind, r });
    }
  }
  // 蜂群：改到別的模組的檔案不放回（改 B 不壞 A）
  const conflicts = [];
  const kept = [];
  for (const c of changes) {
    const foreign = c.r.foreign ? c.r.foreign(c.rel) : "";
    if (foreign) conflicts.push({ path: c.rel, kept: null, dropped: c.r.i, why: "module", owner: foreign });
    else kept.push(c);
  }
  // 每個檔案歸誰：先找有說要負責的，沒有就是第一個交的
  const winner = new Map();
  const declared = (r) => Array.isArray(r.files) && r.files.length > 0;
  for (const c of kept) {
    const cur = winner.get(c.rel);
    if (!cur) winner.set(c.rel, c);
    else if (owns(c.r.files, c.rel) && !owns(cur.r.files, c.rel)) winner.set(c.rel, c);
  }
  const applied = [];
  const outside = [];
  for (const c of kept) {
    const w = winner.get(c.rel);
    if (w !== c) {
      conflicts.push({ path: c.rel, kept: w.r.i, dropped: c.r.i, why: owns(w.r.files, c.rel) ? "owner" : "first" });
      continue;
    }
    const dst = path.resolve(main, c.rel);
    if (!dst.startsWith(path.resolve(main) + path.sep)) continue;
    try {
      if (c.kind === "del") rmSync(dst, { force: true });
      else {
        mkdirSync(path.dirname(dst), { recursive: true });
        writeFileSync(dst, readFileSync(path.join(c.r.dir, c.rel)));
      }
      applied.push({ path: c.rel, from: c.r.i, kind: c.kind });
      if (declared(c.r) && !owns(c.r.files, c.rel)) outside.push({ path: c.rel, from: c.r.i });
    } catch (err) {
      conflicts.push({ path: c.rel, kept: null, dropped: c.r.i, error: String(err?.message ?? err) });
    }
  }
  return { applied, conflicts, outside };
}

export function workerPrompt({ base, sub, i, total, others, main = false }) {
  if (isEn()) return workerPromptEn({ base, sub, i, total, others, main });
  return `${base}

${main ? `這一輪分成 ${total} 份，你是實作者本人，負責第 ${i} 份；其他份交給你的分身。` : `你是實作者的子代理（第 ${i} 號，共 ${total} 份）。`}這一輪你只負責下面這一份工作，其他部分由別的分身做，不要碰：
<<<你的子任務
${sub.title}
${labelLine(sub, false)}
${sub.detail}
${sub.files.length ? `你負責的檔案（只有你能改）：${sub.files.join("、")}` : ""}
你的子任務>>>
${sub.deps?.length ? `你這份排在第 ${sub.wave} 批：第 ${sub.deps.join("、")} 份已經做完、合併進你的資料夾了，在它們的成果上接著做。\n` : ""}其他分身在做：${others.map((o) => `${o.slot ?? ""}${o.slot ? "." : ""}${o.title}${o.files?.length ? `（負責 ${o.files.join("、")}）` : ""}`).join("；") || "（沒有）"}
只改你這一份需要的檔案，不要改別人負責的檔案（真的要改，回報裡說明是哪個、為什麼）。做完簡短回報（帶案號）：改了哪些檔案、怎麼確認、還有什麼沒做到。`;
}

function workerPromptEn({ base, sub, i, total, others, main = false }) {
  return `${base}

${main ? `This round is split into ${total} parts. You are the implementer yourself and handle part ${i}; your helpers do the other parts.` : `You are a sub-agent of the implementer (number ${i} of ${total} parts).`} This round you handle only the part below; the other helpers do the rest, so don't touch it:
<<<Your sub-task
${sub.title}
${labelLine(sub, true)}
${sub.detail}
${sub.files.length ? `Files you own (only you may change them): ${sub.files.join(", ")}` : ""}
Your sub-task>>>
${sub.deps?.length ? `Your part is in wave ${sub.wave}: part ${sub.deps.join(", ")} is already done and merged into your folder, so build on top of it.\n` : ""}Other helpers are doing: ${others.map((o) => `${o.slot ?? ""}${o.slot ? ". " : ""}${o.title}${o.files?.length ? ` (owns ${o.files.join(", ")})` : ""}`).join("; ") || "(none)"}
Change only the files your part needs, not the files others own (if you really must, say which one and why in your report). When done, report briefly (with case IDs): which files you changed, how you checked, and what's still missing.`;
}

/** 一份子任務的標籤，一行文字：模組 B（後端與 API）· 角色 後端 · 案號 B01、B02 */
export function labelLine(sub, en = isEn()) {
  const parts = [];
  if (sub.mod) parts.push(en ? `module ${sub.mod}${sub.modName ? ` (${sub.modName})` : ""}` : `模組 ${sub.mod}${sub.modName ? `（${sub.modName}）` : ""}`);
  if (sub.roleName) parts.push(en ? `role ${sub.roleName}` : `角色 ${sub.roleName}`);
  if (sub.ids?.length) parts.push(en ? `case IDs ${sub.ids.join(", ")}` : `案號 ${sub.ids.join("、")}`);
  if (sub.wave > 1) parts.push(en ? `wave ${sub.wave}` : `第 ${sub.wave} 批`);
  return parts.length ? (en ? "Labels: " : "標籤：") + parts.join(" · ") : "";
}

/** 分工紀錄（.collab/SUBTASKS.md 的一段）：之後的人、審查的 AI、PM 都看得到誰負責什麼 */
export function subtasksDoc({ n, at, workers, merged, en = isEn() }) {
  const cell = (x) => String(x ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
  const st = (w) => ({ ok: en ? "done" : "完成", failed: en ? "failed" : "失敗", stopped: en ? "stopped" : "停止", skipped: en ? "skipped" : "跳過", running: en ? "running" : "進行中", waiting: en ? "waiting" : "等待中" })[w.status] ?? w.status;
  const head = en ? `## Turn ${n} · ${at}\n\n| # | Module | Role | Case IDs | Who | Wave · waits for | Files put back | Result |\n|---|---|---|---|---|---|---|---|\n` : `## 第 ${n} 棒 · ${at}\n\n| # | 模組 | 角色 | 案號 | 誰 | 批次 · 等誰 | 放回的檔案 | 結果 |\n|---|---|---|---|---|---|---|---|\n`;
  const rows = workers.map((w) => `| ${w.i} | ${cell(w.mod ? `${w.mod} ${w.modName ?? ""}` : "-")} | ${cell(w.roleName ?? "-")} | ${cell((w.ids || []).join(" ") || "-")} | ${cell(`${w.agent ?? ""}${w.main ? (en ? " itself" : " 本人") : ""}`)} | ${w.wave ?? 1}${w.deps?.length ? ` · #${w.deps.join(" #")}` : ""} | ${cell((w.put || []).join(" ") || "-")}${w.outside?.length ? cell(en ? ` (outside its files: ${w.outside.join(" ")})` : `（超出負責範圍：${w.outside.join(" ")}）`) : ""} | ${st(w)} |`).join("\n");
  const c = merged?.conflicts?.length ? (en ? `\n\nConflicts: ${merged.conflicts.map((x) => `${x.path} (kept #${x.kept ?? "-"}, dropped #${x.dropped})`).join(", ")}` : `\n\n衝突：${merged.conflicts.map((x) => `${x.path}（留 ${x.kept ?? "-"} 號，沒採用 ${x.dropped} 號）`).join("、")}`) : "";
  return head + rows + c + "\n";
}

export function releaseAll(runId) {
  try {
    rmSync(workerRoot(runId), { recursive: true, force: true });
  } catch {}
}
