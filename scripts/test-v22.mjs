#!/usr/bin/env node
// 測試 v0.22 的新東西：分支圖（讀專案自己的 git 和 SoCollab 版本點，只讀不改）、膠囊／子彈形名牌
//   node scripts/test-v22.mjs
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { commitDetail, commitFileDiff, gitApi, gitSnapshot, parseRefs, readGraph } from "../lib/gitgraph.mjs";
import { GIT_CSS, GIT_JS } from "../lib/gitgraph-ui.mjs";
import { gitAvailable, initVersions, saveVersion } from "../lib/versions.mjs";
import { ICON_EMOJI, ICON_SVG } from "../lib/icons.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? "✔" : "✖"} ${msg}`); if (!cond) failed++; };
const tmp = mkdtempSync(path.join(os.tmpdir(), "socollab-v22-"));

// ── 網頁程式碼：沒有反引號、能解析；排線道的邏輯 ──
ok(!/[`]|\$\{/.test(GIT_JS) && !/[`]|\$\{/.test(GIT_CSS), "分支圖的網頁程式碼沒有反引號和 ${");
let ggLayout = null;
try {
  const stub = { addEventListener() {} };
  ggLayout = new Function("document", "window", "SNAP", "token", "esc", "$", "openModal", "showDiff", GIT_JS + "\nreturn ggLayout;")(stub, {}, null, "", (s) => s, () => null, () => {}, () => {});
} catch (e) { console.log(e); }
ok(typeof ggLayout === "function", "分支圖的網頁程式碼能執行");
if (ggLayout) {
  // m3 合併 m2 和 f1；f1、m2 都從 m1 來；m1 是第一個
  const lay = ggLayout([
    { h: "m3", p: ["m2", "f1"] },
    { h: "m2", p: ["m1"] },
    { h: "f1", p: ["m1"] },
    { h: "m1", p: [] },
  ]);
  ok(lay.width === 2, "一次合併：畫成兩條線");
  ok(lay.rows[0].col === 0 && lay.rows[0].outs[0] === 1, "合併的提交在第一條線，往第二條線分出去");
  ok(lay.rows[2].col === 1 && lay.rows[3].col === 0, "分支上的提交在第二條線，兩條線在最早的提交會合");
  ok(lay.rows[3].prev.filter((x) => x === "m1").length === 2, "會合的那一列，兩條線都指向同一個提交");
}
for (const icon of ["git-graph", "git-branch", "tag", "cloud", "history"]) ok(Boolean(ICON_SVG[icon]), "分支圖用到的 Lucide 圖示有放進來：" + icon);
ok(ICON_EMOJI["🌿"] === "git-graph", "「🌿 分支圖」按鈕換成 Lucide 的 git-graph 圖示");
ok(/clip-path: polygon\(0 0, calc\(100% - 9px\) 0, 100% 50%/.test(GIT_CSS), "分支名用子彈形（右邊尖）的名牌");
ok(/\.gpill \{[^}]*border-radius: 999px/.test(GIT_CSS), "tag 和 HEAD 用膠囊形（全圓角）的名牌");
ok(/\.lb\.lb-mod/.test(GIT_CSS) && /\.role, \.badge/.test(GIT_CSS), "模組、批次、角色、狀態等其他標籤也統一成膠囊／子彈形");

// ── %D 拆成名牌 ──
const refs = parseRefs("HEAD -> main, origin/main, origin/HEAD, tag: v1.0, feature/x", ["origin"]);
ok(refs.map((r) => r.t).join(",") === "head,branch,remote,tag,branch", "HEAD、分支、遠端分支、tag 都分得出來（origin/HEAD 不顯示）");
ok(refs[1].cur === true && refs[1].n === "main", "HEAD 指著的分支標成「現在的分支」");
ok(parseRefs("HEAD")[0].detached === true, "沒有在任何分支上（detached HEAD）也認得出來");

if (!gitAvailable()) {
  console.log("（這台電腦沒有 git，讀 git 的測試跳過）");
  rmSync(tmp, { recursive: true, force: true });
  process.exit(failed ? 1 : 0);
}

// ── 讀一個真的 git 專案 ──
const ws = path.join(tmp, "proj");
mkdirSync(ws, { recursive: true });
let t = 1797000000;
const env = { ...process.env, GIT_AUTHOR_NAME: "Tester", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "Tester", GIT_COMMITTER_EMAIL: "t@example.invalid", GIT_CONFIG_NOSYSTEM: "1", HOME: tmp };
const git = (...a) => {
  t += 60;
  const r = spawnSync("git", ["-c", "commit.gpgsign=false", "-c", "init.defaultBranch=main", ...a], { cwd: ws, env: { ...env, GIT_AUTHOR_DATE: t + " +0000", GIT_COMMITTER_DATE: t + " +0000" }, encoding: "utf8" });
  if (r.status !== 0) throw new Error(a.join(" ") + ": " + r.stderr);
  return r.stdout;
};
git("init", "-q");
writeFileSync(path.join(ws, "a.txt"), "one\n");
git("add", "-A"); git("commit", "-qm", "first");
git("tag", "v1");
git("checkout", "-qb", "feat");
writeFileSync(path.join(ws, "b.txt"), "bee\n");
git("add", "-A"); git("commit", "-qm", "add b");
git("checkout", "-q", "main");
writeFileSync(path.join(ws, "a.txt"), "one\ntwo\n");
git("commit", "-qam", "change a");
git("merge", "-q", "--no-ff", "feat", "-m", "merge feat");
git("mv", "b.txt", "c.txt");
writeFileSync(path.join(ws, "img.bin"), Buffer.from([0, 1, 2, 3, 0, 5]));
git("add", "-A"); git("commit", "-qm", "rename b, add binary");
writeFileSync(path.join(ws, "dirty.txt"), "not committed\n");
mkdirSync(path.join(ws, ".collab"), { recursive: true });
writeFileSync(path.join(ws, ".collab", "x.json"), "{}");

const before = { head: readFileSync(path.join(ws, ".git", "HEAD"), "utf8"), refs: git("for-each-ref", "--format=%(refname) %(objectname)"), status: git("status", "--porcelain") };
before.index = statSync(path.join(ws, ".git", "index")).mtimeMs; // 測試自己的 git status 可能會更新索引，所以最後才記

const g = readGraph(ws, "project");
ok(g.ok && g.commits.length === 5, "讀到 5 個提交（新的在前面）");
ok(g.branch === "main" && g.head === g.commits[0].h, "知道現在在哪個分支、HEAD 是哪個提交");
ok(g.commits[0].refs.some((r) => r.t === "head") && g.commits.some((c) => c.refs.some((r) => r.t === "tag" && r.n === "v1")), "HEAD 和 tag 標在對的提交上");
ok(g.commits.some((c) => c.refs.some((r) => r.t === "branch" && r.n === "feat")), "其他分支也標得出來");
const merge = g.commits.find((c) => c.s === "merge feat");
ok(merge && merge.p.length === 2, "合併的提交有兩個上一版");
ok(g.dirty === 1, "還沒提交的改動算得出來，.collab 不算在裡面");
ok(g.commits.every((c) => c.an === "Tester" && c.at > 0), "作者和時間都有");

const d = commitDetail(ws, "project", g.commits[0].h.slice(0, 8));
ok(d.ok && d.msg === "rename b, add binary", "點一個提交：看得到完整訊息（短的提交編號也認得）");
const ren = d.ok && d.files.find((f) => f.st === "R");
ok(ren && ren.path === "c.txt" && ren.old === "b.txt", "改名的檔案看得出從哪個名字改過來");
ok(d.ok && d.files.some((f) => f.path === "img.bin" && f.st === "A"), "新增的檔案也列出來");
const fd = commitFileDiff(ws, "project", g.commits.find((c) => c.s === "change a").h, "a.txt");
ok(fd.ok && fd.add === 1 && fd.del === 0 && fd.hunks?.[0]?.lines.some(([k, l]) => k === "+" && l === "two"), "點檔名：看得到逐行差異（跟每一棒的差異同一種格式）");
const bin = commitFileDiff(ws, "project", g.commits[0].h, "img.bin");
ok(bin.ok && bin.note && !bin.hunks, "二進位檔不逐行比較，只說明一句");
const md = commitDetail(ws, "project", merge.h);
ok(md.ok && md.p.length === 2 && md.files.some((f) => f.path === "b.txt"), "合併的提交：跟第一個上一版比，看得到從分支帶進來的檔案");
ok(commitFileDiff(ws, "project", g.commits[0].h, "../../etc/passwd").ok === false, "不是這個提交裡的檔案，不給看");
ok(commitDetail(ws, "project", "zzzz").ok === false && commitDetail(ws, "project", "-n1").ok === false, "提交編號不對（或像參數）就拒絕");
ok(gitApi(ws, { op: "rm" }).ok === false, "只接受 graph／commit／diff 三種查詢");

const after = { index: statSync(path.join(ws, ".git", "index")).mtimeMs, head: readFileSync(path.join(ws, ".git", "HEAD"), "utf8"), refs: git("for-each-ref", "--format=%(refname) %(objectname)"), status: git("status", "--porcelain") };
ok(before.head === after.head && before.refs === after.refs && before.status === after.status, "只讀：分支、HEAD、工作資料夾都沒變");
ok(before.index === after.index, "只讀：連 git 的索引檔都沒被碰");

// ── 不是 git 專案、沒有版本點 ──
const plain = path.join(tmp, "plain");
mkdirSync(plain, { recursive: true });
ok(readGraph(plain, "project").reason === "not-repo", "不是 git 專案：回一句原因，不會出錯");
ok(readGraph(plain, "versions").reason === "no-versions", "還沒有版本點：回一句原因");
ok(readGraph(plain, "bogus").ok === false, "不認得的來源就拒絕");

// ── SoCollab 版本點也能畫 ──
const vw = path.join(tmp, "vers");
mkdirSync(path.join(vw, ".collab"), { recursive: true });
initVersions(vw);
writeFileSync(path.join(vw, "x.txt"), "1\n");
saveVersion(vw, "Before the AIs started", { force: true });
writeFileSync(path.join(vw, "x.txt"), "1\n2\n");
saveVersion(vw, "Turn 4 · Codex build");
const vg = readGraph(vw, "versions");
ok(vg.ok && vg.commits.length === 2 && vg.commits[0].s === "Turn 4 · Codex build", "SoCollab 版本點也畫得出來（每一棒一個點）");
ok(vg.repo === ".collab/history.git", "版本點的來源寫成 .collab/history.git，不會露出完整路徑");
const vd = commitFileDiff(vw, "versions", vg.commits[0].h, "x.txt");
ok(vd.ok && vd.add === 1, "版本點也能點進去看檔案差異");

// ── 存成報告時一起帶上（離線也能看） ──
const snap = gitSnapshot(ws);
ok(snap.graphs.project.ok && snap.graphs.versions.reason === "no-versions", "報告裡帶著兩個來源的分支圖");
ok(Object.keys(snap.commits).length === 5 && Object.keys(snap.diffs).some((k) => k.endsWith("|a.txt")), "報告裡也帶著提交細節和差異");
ok(!JSON.stringify(snap).includes(tmp) && !JSON.stringify(snap).includes("example.invalid"), "報告裡沒有本機路徑，也沒有作者的信箱");

// ── 儀表板：有按鈕、有 /api/git ──
const dash = readFileSync(path.join(ROOT, "lib", "dashboard.mjs"), "utf8");
ok(/id="git-open" data-en="🌿 Branches"/.test(dash) && />🌿 分支圖</.test(dash), "上方有「🌿 分支圖」按鈕（中英文）");
ok(/url\.pathname === "\/api\/git"/.test(dash) && /\^\(project\|versions\)\$/.test(dash), "/api/git 只接受 project／versions 兩種來源，提交編號要是十六進位");
const pages = readFileSync(path.join(ROOT, "scripts", "build-pages.mjs"), "utf8");
ok(/seedGit\(ws, lang\)/.test(pages) && /demo@example\.invalid/.test(pages), "展示頁有一個小小的 git 專案可以看分支圖（不含真人的名字或信箱）");

rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n✖ ${failed} 項沒過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
