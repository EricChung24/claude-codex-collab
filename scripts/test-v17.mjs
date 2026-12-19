#!/usr/bin/env node
// 測試 v0.17 的新東西：插話附檔案、差異逐行留言、未讀標記
//   node scripts/test-v17.mjs
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ATTACH_DIR, ATTACH_LIMIT, ATTACH_MAX, safeAttachName, saveAttachment } from "../lib/attach.mjs";
import { ANNOTATE_CSS, ANNOTATE_HTML, ANNOTATE_JS } from "../lib/annotate.mjs";
import { startDashboard } from "../lib/dashboard.mjs";
import { copyWorkspace } from "../lib/workers.mjs";
import { diffSnapshots, snapshot } from "../lib/journal.mjs";
import { ICON_EMOJI, ICON_SVG } from "../lib/icons.mjs";
import { makeTr } from "../lib/i18n.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? "✔" : "✖"} ${msg}`); if (!cond) failed++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = mkdtempSync(path.join(os.tmpdir(), "socollab-v17-"));

// ── 附件檔名：只留安全的字 ──
ok(safeAttachName("../../etc/passwd") === "passwd", "檔名去掉資料夾（../../etc/passwd → passwd）");
ok(safeAttachName("C:\\Users\\me\\a b?.PNG") === "a_b_.png", `Windows 路徑、空白、問號都清掉（${safeAttachName("C:\\Users\\me\\a b?.PNG")}）`);
ok(safeAttachName("截圖 1.png") === "截圖_1.png", "中文檔名保留");
ok(safeAttachName("") === "file" && safeAttachName("???") === "file", "空的或全是怪字，改叫 file");
ok(!safeAttachName(".env").startsWith("."), "不會變成點開頭的隱藏檔");
ok(safeAttachName("x".repeat(300) + ".txt").length <= 64, "太長的檔名會截斷");

// ── 存附件：放進 .collab/attachments，不會被當成改過的檔案 ──
const ws = path.join(tmp, "ws");
mkdirSync(ws, { recursive: true });
writeFileSync(path.join(ws, "index.html"), "<h1>hi</h1>");
const before = snapshot(ws);
const a1 = saveAttachment(ws, "screen.png", Buffer.from("png-bytes"), { now: 0 });
ok(a1.ok && a1.path.startsWith(ATTACH_DIR + "/") && a1.image === true, `存好了，是圖片（${a1.path}）`);
ok(existsSync(path.join(ws, a1.path)) && readFileSync(path.join(ws, a1.path), "utf8") === "png-bytes", "檔案內容一樣");
const a2 = saveAttachment(ws, "screen.png", Buffer.from("again"), { now: 0 });
ok(a2.ok && a2.path !== a1.path, "同名同時間不會蓋掉前一個");
ok(saveAttachment(ws, "notes.md", Buffer.from("# x")).image === false, "Markdown 不算圖片");
ok(saveAttachment(ws, "x.txt", Buffer.alloc(0)).ok === false, "空檔案不收");
ok(saveAttachment(ws, "big.bin", Buffer.alloc(ATTACH_MAX + 1)).ok === false, "超過 8 MB 不收");
ok(/too big/.test(saveAttachment(ws, "big.bin", Buffer.alloc(ATTACH_MAX + 1), { lang: "en" }).error), "英文模式的錯誤訊息是英文");
const ch = diffSnapshots(before, snapshot(ws));
ok(ch.added.length === 0 && ch.modified.length === 0, "附件不會出現在「改了哪些檔案」裡");
const lim = path.join(tmp, "lim");
mkdirSync(path.join(lim, ATTACH_DIR), { recursive: true });
for (let i = 0; i < ATTACH_LIMIT; i++) writeFileSync(path.join(lim, ATTACH_DIR, `f${i}`), "x");
ok(saveAttachment(lim, "one-more.txt", Buffer.from("x")).ok === false, `一個資料夾最多 ${ATTACH_LIMIT} 個附件`);

// ── 子代理的分身也拿得到附件，但拿不到交接簿等其他 .collab 檔案 ──
writeFileSync(path.join(ws, ".collab", "LOG.md"), "log");
const clone = path.join(tmp, "clone");
copyWorkspace(ws, clone);
ok(existsSync(path.join(clone, a1.path)), "子代理的分身裡有附件");
ok(!existsSync(path.join(clone, ".collab", "LOG.md")), "分身裡沒有交接簿（.collab 其他檔案照樣不複製）");
ok(existsSync(path.join(clone, "index.html")), "一般檔案照樣複製");

// ── 儀表板：/api/attach ──
let got = null;
const d = await startDashboard({
  port: 0, lan: false, getState: () => ({ status: "running", turns: [], goal: "x" }), onStop() {}, onPause() {}, onNote() { return { ok: true }; },
  onAttach: (name, buf) => { got = { name, buf }; return { ok: true, path: ".collab/attachments/x-" + name, name, size: buf.length, image: false }; },
});
const u = new URL(d.urls[0]);
const t = u.searchParams.get("t");
const r1 = await fetch(`${u.origin}/api/attach?t=${t}&name=${encodeURIComponent("規格.pdf")}`, { method: "POST", body: Buffer.from([1, 2, 3, 0, 255]) });
const j1 = await r1.json();
ok(r1.status === 200 && j1.ok && got && got.name === "規格.pdf" && got.buf.length === 5 && got.buf[4] === 255, "上傳的檔案原封不動交給程式（二進位也對）");
const r2 = await fetch(`${u.origin}/api/attach?t=wrong&name=a.txt`, { method: "POST", body: "x" });
ok(r2.status === 403, "沒有通行碼不能上傳");
const r3 = await fetch(`${u.origin}/api/attach?t=${t}&name=big.bin`, { method: "POST", body: Buffer.alloc(ATTACH_MAX + 10) });
ok(r3.status === 413, "超過 8 MB 直接擋下來（413）");
const page = await (await fetch(d.urls[0])).text();
d.close();
const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
let syntaxOk = true;
for (const s of scripts) { try { new Function(s); } catch (e) { syntaxOk = false; console.log("  " + e.message); } }
ok(syntaxOk, "儀表板頁面的程式語法正確");
ok(page.includes('id="dn-bar"') && page.includes('id="note-attach"') && page.includes('id="note-files"'), "頁面上有留言列、附檔案按鈕");
ok(/data-o="' \+ lo \+ '" data-l="' \+ ln/.test(page), "差異的每一行都帶著行號，留言才知道是哪一行");
ok(page.includes("onDiffShown(") && page.includes("trackUnread(s)") && page.includes("paintUnread()"), "差異視窗和畫面更新有接上新功能");

// ── 頁面樣板安全：不能有反引號和 ${ ──
for (const [k, v] of Object.entries({ ANNOTATE_CSS, ANNOTATE_JS, ...ANNOTATE_HTML })) ok(!/[`]|\$\{/.test(v), `${k} 可以放進頁面樣板（沒有反引號）`);

// ── 差異意見組成的插話 ──
const pick = (name) => { const m = new RegExp("function " + name + "\\([\\s\\S]*?\\n}\\n").exec(ANNOTATE_JS); return m ? m[0] : ""; };
const compose = new Function("both", "DN_LINE_MAX", pick("dnLabel") + pick("dnCompose") + "return dnCompose;")((zh, en) => ({ zh, en }), 100);
const notes = [
  { file: "src/app.js", side: "new", ln: 12, sign: "+", line: "  const x = data.value;", text: "這裡要先檢查 data 是不是空的" },
  { file: "README.md", side: "old", ln: 3, sign: "−", line: "舊的說明" + "很長".repeat(80), text: "這段不要刪" },
];
const zh = compose(notes, false);
ok(zh.startsWith("請照這些對程式碼差異的意見修改：") && zh.includes("1. 檔案 src/app.js 第 12 行（+ const x = data.value;）：這裡要先檢查 data 是不是空的"), "中文意見：寫清楚檔案、第幾行、那一行的內容");
ok(zh.includes("原本第 3 行") && zh.includes("…"), "刪掉的行標「原本第幾行」，太長的行會截斷");
const en = compose(notes, true);
ok(en.startsWith("Please make these changes") && en.includes("File src/app.js line 12 (+ const x = data.value;): ") && en.includes("old line 3"), "英文意見全是英文（使用者寫的內容除外）");

// ── 圖示和英文翻譯 ──
ok(ICON_EMOJI["📎"] === "paperclip" && ICON_EMOJI["💬"] === "message-square" && ICON_SVG.paperclip && ICON_SVG["message-square"], "新圖示來自 Lucide（迴紋針、對話框）");
const tr = makeTr("en");
for (const zhText of ["附檔案", "清掉意見", "送給下一棒", "點任何一行，可以寫意見給 AI。", "你不在的時候做完的", "附上檔案或圖片給 AI（也可以直接拖進來或貼上截圖）", "會加進下一棒的工單裡。正在做的那一棒收不到，要等它交棒。可以把檔案或截圖拖進來一起給 AI。"]) {
  const out = tr(zhText);
  ok(!/[一-龥]/.test(out), `英文翻譯：${zhText} → ${out}`);
}

// ── 整個流程（假 AI）：附檔案＋插話，下一棒的工單裡看得到附件 ──
const ws2 = path.join(tmp, "ws2");
const port = 18000 + Math.floor(Math.random() * 2000);
const child = spawn(process.execPath, [path.join(ROOT, "collab.mjs"), "--mock", "--auto-close", "--no-open", "--port", String(port), "-w", ws2, "做一個 hello 網頁"], {
  cwd: tmp, env: { ...process.env, COLLAB_MOCK_DELAY: "700", COLLAB_DASH_LINGER_MS: "200", COLLAB_WORKER_DIR: path.join(tmp, "workers"), NO_COLOR: "1" }, stdio: ["ignore", "pipe", "pipe"],
});
let out = "";
child.stdout.on("data", (b) => (out += b));
child.stderr.on("data", (b) => (out += b));
const exited = new Promise((r) => child.on("close", r));
let url = null;
for (let i = 0; i < 60 && !url; i++) { url = /http:\/\/127\.0\.0\.1:\d+\/\?t=[0-9a-f]+/.exec(out)?.[0]; if (!url) await sleep(250); }
ok(!!url, "儀表板開起來了");
if (url) {
  const base = url.split("/?")[0], tok = url.split("t=")[1];
  const up = await fetch(`${base}/api/attach?t=${tok}&name=mock.png`, { method: "POST", body: Buffer.from("fake-image") }).then((r) => r.json()).catch(() => ({}));
  ok(up.ok && existsSync(path.join(ws2, up.path)), `上傳到真的工作資料夾（${up.path}）`);
  const note = await fetch(`${base}/api/note?t=${tok}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "📎 附上圖片：" + up.path + "（請打開來看）", to: "next" }) }).then((r) => r.json()).catch(() => ({}));
  ok(note.ok, "插話送出了");
  const code = await Promise.race([exited, sleep(120000).then(() => "timeout")]);
  ok(code === 0, `跑完而且驗收通過（結束碼 ${code}）`);
  const turnsDir = path.join(ws2, ".collab", "turns");
  const prompts = existsSync(turnsDir) ? readdirSync(turnsDir).filter((f) => /prompt\.md$/.test(f)).map((f) => readFileSync(path.join(turnsDir, f), "utf8")) : [];
  ok(prompts.some((p) => p.includes(up.path)), "下一棒的工單裡有附件的位置");
  const journal = readFileSync(path.join(ws2, ".collab", "journal.jsonl"), "utf8");
  ok(journal.includes('"type":"attachment"'), "收據簿記下了收到附件");
} else console.log(out.slice(-2000));
if (child.exitCode == null) child.kill();

rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n✖ ${failed} 項沒通過` : "\n✔ 全部通過");
process.exit(failed ? 1 : 0);
