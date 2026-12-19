// 分支圖：把 git 的提交紀錄畫成「一列一個提交、左邊彩色分支線」的圖。
// 比喻：地鐵路線圖。每條分支是一條有顏色的路線，每個提交是一個站，分岔和合併就是轉乘站。
//   - 兩個來源：專案自己的 git（工作資料夾的 .git），和 SoCollab 的版本點（.collab/history.git）。
//   - 全部「只讀」：只跑 log、show、diff-tree、status 這類看的指令，不切分支、不提交、不推送，
//     也加了 --no-optional-locks，連 git 自己順手更新索引都不做。
//   - 電腦沒有 git、資料夾不是 git 專案，都只回一句原因，不會出錯。

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileDiff } from "./diff.mjs";
import { gitAvailable, HISTORY_DIR, validSha } from "./versions.mjs";

export const GIT_SOURCES = ["project", "versions"];
const MAX_FILE = 512 * 1024;

function gitEnv() {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (/^GIT_/.test(k)) delete env[k];
  return { ...env, GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0", LC_ALL: "C" };
}

/** 跑一個只讀的 git 指令。src = "project"（專案自己的 git）或 "versions"（SoCollab 版本點） */
let callCap = 0; // 做報告時：每次 git 最多等多久（毫秒），0 = 照各自的設定
function g(ws, src, args, { buffer = false, timeout = 20000 } = {}) {
  if (callCap > 0) timeout = Math.min(timeout, callCap);
  const base = src === "versions" ? ["--git-dir", path.join(ws, HISTORY_DIR), "--work-tree", ws] : ["-C", ws];
  const r = spawnSync("git", [...base, "--no-optional-locks", "-c", "core.quotepath=false", "-c", "log.showSignature=false", "-c", "color.ui=false", ...args], {
    cwd: ws, encoding: buffer ? "buffer" : "utf8", windowsHide: true, maxBuffer: 64 * 1024 * 1024, env: gitEnv(), timeout,
  });
  return { ok: r.status === 0, out: r.stdout ?? (buffer ? Buffer.alloc(0) : ""), err: String(r.stderr || "").trim() };
}

/** 這個來源能不能看：回傳 { ok, reason, root } */
function check(ws, src) {
  if (!GIT_SOURCES.includes(src)) return { ok: false, reason: "bad-source" };
  if (!ws || !existsSync(ws)) return { ok: false, reason: "no-folder" };
  if (!gitAvailable()) return { ok: false, reason: "no-git" };
  if (src === "versions") {
    if (!existsSync(path.join(ws, HISTORY_DIR, "HEAD"))) return { ok: false, reason: "no-versions" };
    return { ok: true, root: ws };
  }
  const r = g(ws, src, ["rev-parse", "--is-inside-work-tree", "--show-toplevel"]);
  if (!r.ok || !/^true/.test(r.out)) return { ok: false, reason: "not-repo" };
  return { ok: true, root: r.out.split("\n")[1]?.trim() || ws };
}

/** 把 %D（像「HEAD -> main, origin/main, tag: v1.0」）拆成一個個標籤 */
export function parseRefs(d, remotes = []) {
  const out = [];
  for (let s of String(d || "").split(", ").map((x) => x.trim()).filter(Boolean)) {
    if (s.startsWith("HEAD -> ")) {
      out.push({ t: "head", n: "HEAD" });
      out.push({ t: "branch", n: s.slice(8), cur: true });
    } else if (s === "HEAD") out.push({ t: "head", n: "HEAD", detached: true });
    else if (s.startsWith("tag: ")) out.push({ t: "tag", n: s.slice(5) });
    else if (/\/HEAD$/.test(s)) continue;
    else if (remotes.some((r) => s.startsWith(r + "/"))) out.push({ t: "remote", n: s });
    else out.push({ t: "branch", n: s });
  }
  return out;
}

/**
 * 分支圖的資料：最新的在前面。
 * 回傳 { ok, src, repo, head, branch, commits: [{ h, p, an, at, refs, s }], more, dirty }
 * 或 { ok:false, src, reason }（no-git／not-repo／no-versions）
 */
export function readGraph(ws, src = "project", { max = 300 } = {}) {
  const c = check(ws, src);
  if (!c.ok) return { ok: false, src, reason: c.reason };
  const repo = src === "versions" ? ".collab/history.git" : path.basename(c.root);
  const head = g(ws, src, ["rev-parse", "--verify", "--quiet", "HEAD"]).out.trim();
  const branch = g(ws, src, ["symbolic-ref", "--short", "--quiet", "HEAD"]).out.trim();
  let dirty = 0;
  if (src === "project") {
    const st = g(ws, src, ["status", "--porcelain=v1", "--untracked-files=normal"]);
    dirty = st.out.split("\n").filter((l) => l.trim() && !/^.. "?\.collab\//.test(l)).length;
  }
  if (!head) return { ok: true, src, repo, head: "", branch, commits: [], more: false, dirty };
  const remotes = src === "project" ? g(ws, src, ["remote"]).out.split("\n").map((x) => x.trim()).filter(Boolean) : [];
  const n = Math.max(1, Math.min(2000, Number(max) || 300));
  const log = g(ws, src, ["log", "--exclude=refs/stash", "--all", "--date-order", "-n", String(n + 1), "--format=%H%x1f%P%x1f%an%x1f%at%x1f%D%x1f%s%x1e"]);
  if (!log.ok) return { ok: false, src, reason: "read-failed", error: log.err.slice(0, 200) };
  const commits = log.out.split("\x1e").map((x) => x.replace(/^\n/, "")).filter(Boolean).map((line) => {
    const [h, p, an, at, d, s] = line.split("\x1f");
    return { h, p: (p || "").split(" ").filter(Boolean), an: an || "", at: Number(at) * 1000, refs: parseRefs(d, remotes), s: (s || "").slice(0, 300) };
  });
  const more = commits.length > n;
  return { ok: true, src, repo, head, branch, commits: commits.slice(0, n), more, dirty };
}

const resolve = (ws, src, ref) => {
  if (!validSha(ref)) return "";
  const r = g(ws, src, ["rev-parse", "--verify", "--quiet", ref + "^{commit}"]);
  return r.ok ? r.out.trim() : "";
};

/** -z 格式的 name-status／numstat：拆成 [{ st, path, old }] 和 { path: [add, del] } */
function parseNameStatus(buf) {
  const parts = String(buf).split("\0");
  const out = [];
  for (let i = 0; i < parts.length; ) {
    const st = parts[i++];
    if (!st) continue;
    if (/^[RC]/.test(st)) { const old = parts[i++], p = parts[i++]; out.push({ st: st[0], path: p, old }); }
    else out.push({ st: st[0], path: parts[i++] });
  }
  return out;
}
function parseNumstat(buf) {
  const parts = String(buf).split("\0");
  const out = {};
  for (let i = 0; i < parts.length; ) {
    const head = parts[i++];
    if (!head) continue;
    const m = /^(-|\d+)\t(-|\d+)\t(.*)$/.exec(head);
    if (!m) continue;
    let p = m[3];
    if (!p) { i++; p = parts[i++]; } // 改名：路徑分兩段（舊、新）
    out[p] = [m[1] === "-" ? null : Number(m[1]), m[2] === "-" ? null : Number(m[2])];
  }
  return out;
}

/** 一個提交的細節：訊息、作者、時間、改了哪些檔案（跟第一個上一版比） */
export function commitDetail(ws, src, ref) {
  const c = check(ws, src);
  if (!c.ok) return { ok: false, error: c.reason };
  const sha = resolve(ws, src, ref);
  if (!sha) return { ok: false, error: "not-found" };
  const info = g(ws, src, ["show", "-s", "--format=%H%x1f%P%x1f%an%x1f%at%x1f%B", sha]);
  if (!info.ok) return { ok: false, error: "read-failed" };
  const [h, p, an, at, ...rest] = info.out.split("\x1f");
  const parents = (p || "").split(" ").filter(Boolean);
  const base = parents[0] ? [parents[0], sha] : ["--root", sha];
  const ns = g(ws, src, ["diff-tree", "-r", "-M", "--no-commit-id", "--name-status", "-z", ...base]);
  const num = g(ws, src, ["diff-tree", "-r", "-M", "--no-commit-id", "--numstat", "-z", ...base]);
  const counts = parseNumstat(num.out);
  const all = parseNameStatus(ns.out).map((f) => ({ ...f, add: counts[f.path]?.[0] ?? null, del: counts[f.path]?.[1] ?? null }));
  return { ok: true, h, p: parents, an: an || "", at: Number(at) * 1000, msg: rest.join("\x1f").trim().slice(0, 8000), files: all.slice(0, 300), more: Math.max(0, all.length - 300) };
}

function blob(ws, src, rev, file) {
  const r = g(ws, src, ["show", rev + ":" + file], { buffer: true });
  if (!r.ok) return "";
  const b = r.out;
  if (b.length > MAX_FILE || b.includes(0)) return undefined; // 太大或二進位：不逐行比較
  return b.toString("utf8");
}

/** 一個提交裡某個檔案的逐行差異（格式跟每一棒的差異一樣，可以直接用同一個視窗看） */
export function commitFileDiff(ws, src, ref, file) {
  const d = commitDetail(ws, src, ref);
  if (!d.ok) return d;
  const f = d.files.find((x) => x.path === file);
  if (!f) return { ok: false, error: "not-in-commit" };
  const before = f.st === "A" || !d.p[0] ? "" : blob(ws, src, d.p[0], f.old || f.path);
  const after = f.st === "D" ? "" : blob(ws, src, d.h, f.path);
  const status = f.st === "A" ? "added" : f.st === "D" ? "deleted" : "modified";
  return { ok: true, ...fileDiff(f.path, before, after, status) };
}

/** 儀表板的 /api/git 用：op = graph／commit／diff */
export function gitApi(ws, { op, src, sha, f } = {}) {
  const s = GIT_SOURCES.includes(src) ? src : "project";
  try {
    if (op === "graph") return readGraph(ws, s);
    if (op === "commit") return commitDetail(ws, s, sha);
    if (op === "diff") return commitFileDiff(ws, s, sha, String(f ?? ""));
  } catch (e) {
    return { ok: false, error: String(e?.message ?? e).slice(0, 200) };
  }
  return { ok: false, error: "bad-op" };
}

/** 存成報告（離線重播）時一起帶上：兩個來源的圖、前幾個提交的細節和差異（有上限，報告不會太大） */
export function gitSnapshot(ws, { max = 60, diffs = 120, budgetMs = 0 } = {}) {
  const graphs = {}, commits = {}, fileDiffs = {};
  let left = diffs;
  // 時間上限：Windows 上每跑一次 git 都要一點時間，報告不能為了 git 圖卡住
  const deadline = budgetMs > 0 ? Date.now() + budgetMs : Infinity;
  let cut = false;
  const late = () => {
    if (Date.now() > deadline) return (cut = true);
    if (budgetMs > 0) callCap = Math.max(500, deadline - Date.now());
    return false;
  };
  try {
  for (const src of GIT_SOURCES) {
    if (late()) break;
    let gr;
    try { gr = readGraph(ws, src, { max }); } catch { gr = { ok: false, src, reason: "read-failed" }; }
    graphs[src] = gr;
    if (!gr.ok) continue;
    for (const c of gr.commits) {
      if (late()) break;
      const d = commitDetail(ws, src, c.h);
      if (!d.ok) continue;
      commits[src + "|" + c.h] = d;
      for (const f of d.files.slice(0, 20)) {
        if (left <= 0 || late()) break;
        const x = commitFileDiff(ws, src, c.h, f.path);
        if (x.ok) { const { ok, ...rest } = x; fileDiffs[src + "|" + c.h + "|" + f.path] = rest; left--; }
      }
    }
  }
  } finally {
    callCap = 0;
  }
  return { graphs, commits, diffs: fileDiffs, cut };
}
