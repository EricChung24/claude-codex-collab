// 子代理：實作的 AI 把工作拆成幾份，同時開好幾個「迷你分身」各做一份
// 比喻：工程師把工作拆給幾位實習生，每人拿一份影印的資料夾在自己桌上做，
// 做完把改過的檔案交回來，工程師再放回正本。兩人改到同一個檔案時，先交的算數，後交的記下來給審查看。
//   - 每個分身在自己的資料夾副本裡工作（暫存資料夾，不在你的工作資料夾裡）
//   - 用比主代理低一階的模型（可以在設定裡改）
//   - 同時最多開幾個由 --workers 決定
//   - 暫停、緊急停止、沒額度都會一起處理；結案時會把副本收掉

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { diffSnapshots, snapshot } from "./journal.mjs";
import { isEn } from "./lang.mjs";

export const MAX_WORKERS = 6;
const COPY_SKIP = new Set([".collab", ".git", "node_modules"]);

/** 從規劃或審查的回覆裡拿出子任務：```subtasks [{"title","detail","files"}] ``` */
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
    .map((x) => ({
      title: x.title.trim().slice(0, 120),
      detail: String(x.detail ?? "").slice(0, 3000),
      files: (Array.isArray(x.files) ? x.files : []).filter((f) => typeof f === "string").slice(0, 30).map((f) => f.slice(0, 200)),
    }));
}

/**
 * 設了子代理就一定分工：不管 AI 有沒有拆、拆了幾份，都整理成剛好 n 份。
 *   - AI 拆的比 n 多：多的併到份數比較少的那幾份
 *   - AI 拆的比 n 少（或沒拆）：先用任務清單裡還沒做、也還沒人負責的案號補；還不夠就補固定的幫手工作（測試、說明、自我檢查）
 *   - 都沒有可分的：第 1 份做主要的實作，其他份當幫手
 * 比喻：工頭手上有 n 位工人就一定派 n 份工，不會讓人站著看。
 */
export function planSlices(parsed, n, openTasks = [], en = isEn()) {
  n = Math.max(1, Math.floor(n) || 1);
  const out = (parsed || []).filter((x) => x && x.title).map((x) => ({ title: x.title, detail: x.detail || "", files: [...(x.files || [])], from: "plan" }));
  // 太多份：把多出來的併進目前最輕的那份
  while (out.length > n) {
    const extra = out.pop();
    const light = out.reduce((a, b) => (b.files.length < a.files.length ? b : a), out[0]);
    light.title = clipTitle(`${light.title} + ${extra.title}`);
    light.detail = [light.detail, `${en ? "Also: " : "另外："}${extra.title}${extra.detail ? ` — ${extra.detail}` : ""}`].filter(Boolean).join("\n");
    for (const f of extra.files) if (!light.files.includes(f)) light.files.push(f);
  }
  // 太少份：先拿還沒人負責的案號
  const taken = out.map((x) => x.title).join(" ");
  const free = (openTasks || []).filter((t) => t && !t.done && !(t.id && taken.includes(t.id)));
  if (!out.length && free.length) {
    // 完全沒拆：把案號平均分給每一份（每份至少一個）
    const k = Math.min(n, free.length);
    for (let i = 0; i < k; i++) out.push({ title: "", detail: "", files: [], from: "tasks", items: [] });
    free.forEach((t, j) => out[j % k].items.push(t));
    for (const x of out) {
      x.title = clipTitle(x.items.map((t) => `${t.id ? t.id + " " : ""}${t.text}`).join(" + "));
      x.detail = (en ? "Do these items from the task list: " : "負責任務清單裡的這幾項：") + x.items.map((t) => `${t.id ? t.id + " " : ""}${t.text}`).join(en ? "; " : "；");
      delete x.items;
    }
  } else {
    for (const t of free) {
      if (out.length >= n) break;
      const label = `${t.id ? t.id + " " : ""}${t.text}`;
      out.push({ title: clipTitle(label), detail: (en ? "Do this item from the task list: " : "負責任務清單裡的這一項：") + label, files: [], from: "tasks" });
    }
  }
  if (!out.length) out.push({ title: en ? "Main build" : "主要實作", detail: en ? "Do this round's main work as instructed." : "照指示完成這一輪的主要工作。", files: [], from: "main" });
  // 還不夠：補幫手工作（彼此改不同的檔案，不跟主要實作搶）
  const helpers = HELPERS(en);
  for (let h = 0; out.length < n; h++) {
    const base = helpers[h % helpers.length];
    const round = Math.floor(h / helpers.length);
    out.push({ ...base, title: round ? `${base.title} ${round + 1}` : base.title, files: [...base.files], from: "helper" });
  }
  return out.map((x, i) => ({ ...x, slot: i + 1 }));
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

export const SUBTASK_ASK = (n, who = "") => (isEn() ? SUBTASK_ASK_EN(n, who) : `
使用者設了 ${n} 個子代理（迷你分身${who ? `：${who}` : ""}，各自在資料夾副本裡同時做，做完合併回來），所以實作一定會分成 ${n} 份同時做。
請在回覆最後把下一棒的實作拆成剛好 ${n} 份（每份寫清楚要做什麼、怎樣算完成、會動到哪些檔案；彼此不要改同一個檔案；名稱前面帶負責的案號）：
\`\`\`subtasks
[{"title":"A01 子任務名稱","detail":"具體要做什麼、怎樣算完成","files":["會改到的檔案"]}]
\`\`\`
工作很小也要拆：例如一份做主要功能、一份補測試、一份寫說明、一份只看不改做自我檢查。沒寫這個區塊的話，系統會照任務清單自動分。`);
const SUBTASK_ASK_EN = (n, who = "") => `
The user set ${n} sub-agents (mini helpers${who ? `: ${who}` : ""}; each works at the same time in its own copy of the folder, and the results are merged back), so the build is always split into ${n} parts.
At the end of your reply, split the next build into exactly ${n} parts (say clearly what each one does, what counts as done, and which files it touches; no two parts may change the same file; start each title with its case ID):
\`\`\`subtasks
[{"title":"A01 sub-task name","detail":"what exactly to do and what counts as done","files":["files it will change"]}]
\`\`\`
Split it even when the work is small: for example one part does the main feature, one adds tests, one writes the how-to, and one only reads and checks. If you leave this block out, the system splits the work by the task list.`;

export function workerRoot(runId, env = process.env) {
  return path.join(env.COLLAB_WORKER_DIR || path.join(os.tmpdir(), "claude-codex-collab-workers"), String(runId).replace(/[^\w-]/g, ""));
}

/** 複製工作資料夾（不含 .collab、.git；node_modules 用連結，不複製）。
 *  例外：.collab/attachments（使用者插話附的檔案）要一起帶過去，子代理才看得到 */
export function copyWorkspace(src, dst) {
  rmSync(dst, { recursive: true, force: true });
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, {
    recursive: true,
    preserveTimestamps: true,
    filter: (from) => {
      const rel = path.relative(src, from);
      if (!rel) return true;
      const parts = rel.split(path.sep);
      if (parts[0] === ".collab") return parts.length === 1 || parts[1] === "attachments";
      return !COPY_SKIP.has(parts[0]);
    },
  });
  const nm = path.join(src, "node_modules");
  if (existsSync(nm)) {
    try {
      symlinkSync(nm, path.join(dst, "node_modules"), process.platform === "win32" ? "junction" : "dir");
    } catch {
      /* 連不了就算了：子代理需要套件時自己會說 */
    }
  }
}

/** 把每個分身改過的檔案放回正本。回傳 { applied: [{ path, from }], conflicts: [{ path, kept, dropped }] } */
export function mergeBack(main, results, base) {
  const owner = new Map();
  const applied = [];
  const conflicts = [];
  for (const r of results) {
    if (!r.ok || !r.dir) continue;
    const after = snapshot(r.dir);
    const ch = diffSnapshots(base, after);
    for (const [list, kind] of [[ch.added, "add"], [ch.modified, "mod"], [ch.deleted, "del"]]) {
      for (const rel of list) {
        if (rel.split("/")[0] === "node_modules") continue;
        if (owner.has(rel)) {
          conflicts.push({ path: rel, kept: owner.get(rel), dropped: r.i });
          continue;
        }
        const dst = path.resolve(main, rel);
        if (!dst.startsWith(path.resolve(main) + path.sep)) continue;
        try {
          if (kind === "del") rmSync(dst, { force: true });
          else {
            mkdirSync(path.dirname(dst), { recursive: true });
            writeFileSync(dst, readFileSync(path.join(r.dir, rel)));
          }
          owner.set(rel, r.i);
          applied.push({ path: rel, from: r.i, kind });
        } catch (err) {
          conflicts.push({ path: rel, kept: null, dropped: r.i, error: String(err?.message ?? err) });
        }
      }
    }
  }
  return { applied, conflicts };
}

export function workerPrompt({ base, sub, i, total, others, main = false }) {
  if (isEn()) return workerPromptEn({ base, sub, i, total, others, main });
  return `${base}

${main ? `這一輪分成 ${total} 份同時做，你是實作者本人，負責第 ${i} 份；其他份交給你的分身。` : `你是實作者的子代理（第 ${i} 號，共 ${total} 份同時在做）。`}這一輪你只負責下面這一份工作，其他部分由別的分身做，不要碰：
<<<你的子任務
${sub.title}
${sub.detail}
${sub.files.length ? `會改到的檔案：${sub.files.join("、")}` : ""}
你的子任務>>>
其他分身在做：${others.map((o) => o.title).join("；") || "（沒有）"}
只改你這一份需要的檔案，不要改別人負責的檔案。做完簡短回報（帶案號）：改了哪些檔案、怎麼確認、還有什麼沒做到。`;
}

function workerPromptEn({ base, sub, i, total, others, main = false }) {
  return `${base}

${main ? `This round is split into ${total} parts done at the same time. You are the implementer yourself and handle part ${i}; your helpers do the other parts.` : `You are a sub-agent of the implementer (number ${i}; ${total} parts are being done at the same time).`} This round you handle only the part below; the other helpers do the rest, so don't touch it:
<<<Your sub-task
${sub.title}
${sub.detail}
${sub.files.length ? `Files it will change: ${sub.files.join(", ")}` : ""}
Your sub-task>>>
Other helpers are doing: ${others.map((o) => o.title).join("; ") || "(none)"}
Change only the files your part needs, not the files others own. When done, report briefly (with case IDs): which files you changed, how you checked, and what's still missing.`;
}

export function releaseAll(runId) {
  try {
    rmSync(workerRoot(runId), { recursive: true, force: true });
  } catch {}
}
