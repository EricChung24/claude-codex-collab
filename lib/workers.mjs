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

export const SUBTASK_ASK = (n, who = "") => (isEn() ? SUBTASK_ASK_EN(n, who) : `
因為可以同時開 ${n} 個子代理（迷你分身${who ? `：${who}` : ""}，各自在資料夾副本裡做，做完合併回來），如果這一輪的工作可以拆成彼此獨立、改不同檔案的幾份，
請在回覆最後加上子任務（最多 ${n} 份，每份寫清楚要做什麼、會動到哪些檔案；彼此不要改同一個檔案；名稱前面帶負責的案號）：
\`\`\`subtasks
[{"title":"A01 子任務名稱","detail":"具體要做什麼、怎樣算完成","files":["會改到的檔案"]}]
\`\`\`
如果工作很小或拆不開，就不要加這個區塊，由實作者一個人做。`);
const SUBTASK_ASK_EN = (n, who = "") => `
You can run ${n} sub-agents at the same time (mini helpers${who ? `: ${who}` : ""}; each works in its own copy of the folder and the results are merged back). If this round's work splits into independent parts that change different files,
add sub-tasks at the end of your reply (at most ${n}; say clearly what each one does and which files it touches; no two parts may change the same file; start each title with its case ID):
\`\`\`subtasks
[{"title":"A01 sub-task name","detail":"what exactly to do and what counts as done","files":["files it will change"]}]
\`\`\`
If the work is small or can't be split, leave this block out and the implementer does it alone.`;

export function workerRoot(runId, env = process.env) {
  return path.join(env.COLLAB_WORKER_DIR || path.join(os.tmpdir(), "claude-codex-collab-workers"), String(runId).replace(/[^\w-]/g, ""));
}

/** 複製工作資料夾（不含 .collab、.git；node_modules 用連結，不複製） */
export function copyWorkspace(src, dst) {
  rmSync(dst, { recursive: true, force: true });
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, {
    recursive: true,
    preserveTimestamps: true,
    filter: (from) => {
      const rel = path.relative(src, from);
      if (!rel) return true;
      return !COPY_SKIP.has(rel.split(path.sep)[0]);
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

export function workerPrompt({ base, sub, i, total, others }) {
  if (isEn()) return workerPromptEn({ base, sub, i, total, others });
  return `${base}

你是實作者的子代理（第 ${i} 號，共 ${total} 個分身同時在做）。這一輪你只負責下面這一份工作，其他部分由別的分身做，不要碰：
<<<你的子任務
${sub.title}
${sub.detail}
${sub.files.length ? `會改到的檔案：${sub.files.join("、")}` : ""}
你的子任務>>>
其他分身在做：${others.map((o) => o.title).join("；") || "（沒有）"}
只改你這一份需要的檔案，不要改別人負責的檔案。做完簡短回報（帶案號）：改了哪些檔案、怎麼確認、還有什麼沒做到。`;
}

function workerPromptEn({ base, sub, i, total, others }) {
  return `${base}

You are a sub-agent of the implementer (number ${i}; ${total} helpers are working at the same time). This round you handle only the part below; the other helpers do the rest, so don't touch it:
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
