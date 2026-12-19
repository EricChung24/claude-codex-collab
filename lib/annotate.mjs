// ── 儀表板：差異逐行留言、插話附檔案、未讀標記 ─────────────────
// 比喻：
//   差異留言 = 在 AI 改過的稿子旁邊用便利貼寫意見，寫完一次交給下一棒。
//   插話附檔案 = 把截圖、範例檔夾進資料袋（.collab/attachments/），插話裡寫上去哪裡拿。
//   未讀標記 = 你切去別的視窗時，做完的棒數記在分頁標題上，回來一眼看到哪幾棒是新的。
// 這幾段程式會放進儀表板頁面的 <script> 裡（和其他程式共用 $、esc、post、toast、mode、replay）。
// 注意：這裡是 String.raw 樣板，裡面不能出現反引號和錢字號加大括號。

export const ANNOTATE_CSS = String.raw`
  /* 差異逐行留言 */
  .dbody.can-note .dl { cursor: pointer; }
  .dbody.can-note .dl:hover { outline: 1px solid color-mix(in srgb, var(--plan, #6ea8ff) 55%, transparent); outline-offset: -1px; }
  .dl.has-note .sg { color: var(--plan, #6ea8ff); font-weight: 700; }
  .dnote, .dnote-form { margin: 2px 0 6px 9.8em; padding: 6px 10px; border-radius: 8px; font: 13px/1.5 inherit; font-family: inherit; white-space: normal; }
  .dnote { display: flex; gap: 8px; align-items: flex-start; background: color-mix(in srgb, var(--plan, #6ea8ff) 14%, transparent); border-left: 3px solid var(--plan, #6ea8ff); }
  .dnote .dn-text { flex: 1; word-break: break-word; }
  .dnote button { font: inherit; font-size: 12px; padding: 1px 8px; border-radius: 6px; border: 1px solid var(--line); background: transparent; color: var(--muted); cursor: pointer; }
  .dnote-form { display: flex; gap: 6px; flex-wrap: wrap; align-items: flex-end; background: var(--bg); border: 1px solid var(--line); }
  .dnote-form textarea { flex: 1 1 260px; min-height: 52px; resize: vertical; font: inherit; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); }
  .dn-bar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 10px 14px; border-top: 1px solid var(--line); font-size: 13px; }
  .dn-bar .dn-hint { color: var(--muted); flex: 1 1 220px; }
  .dn-bar .btn[disabled] { opacity: .5; cursor: default; }
  .dn-pending { margin-top: 6px; font-size: 13px; color: var(--plan, #6ea8ff); }
  @media (max-width: 720px) { .dnote, .dnote-form { margin-left: 7.4em; } }

  /* 插話附檔案 */
  #notepanel.drop-over { outline: 2px dashed var(--codex-hi, #6ee7ff); outline-offset: 4px; }
  .note-files { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .note-files .nf { font-size: 12px; padding: 3px 8px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); }

  /* 未讀標記：你不在的時候做完的那幾棒 */
  .turn.unread > summary { position: relative; }
  .turn.unread > summary::after { content: ""; position: absolute; top: 8px; right: 8px; width: 9px; height: 9px; border-radius: 50%; background: var(--claude, #ff8a3d); box-shadow: 0 0 0 3px color-mix(in srgb, var(--claude, #ff8a3d) 25%, transparent); }
`;

export const ANNOTATE_HTML = {
  // 插在差異視窗內容下面
  diffBar: String.raw`<div class="dn-bar" id="dn-bar" hidden><span class="dn-hint" id="dn-hint">點任何一行，可以寫意見給 AI。</span><span id="dn-count"></span><button class="btn" id="dn-clear" hidden>清掉意見</button><button class="btn primary" id="dn-send" hidden>💬 送給下一棒</button></div>`,
  // 插在插話框的「送出」前面
  attachBtn: String.raw`<button class="btn" id="note-attach" type="button" title="附上檔案或圖片給 AI（也可以直接拖進來或貼上截圖）">📎 附檔案</button><input type="file" id="note-file" multiple hidden>`,
  // 插在插話說明下面
  pending: String.raw`<div class="note-files" id="note-files"></div><div class="dn-pending" id="dn-pending" hidden></div>`,
};

export const ANNOTATE_JS = String.raw`
// ─────────── 差異逐行留言：點一行、寫意見，攢好幾則一起交給下一棒 ───────────
const DN_LINE_MAX = 100; // 意見裡引用那一行，最多帶這麼多字
const diffNotes = []; // { file, turn, side: "new"|"old", ln, sign, line, text }
let diffCtx = null; // 現在差異視窗開的是哪一棒的哪個檔案
const canNote = () => mode === "live" || mode === "replay";
function dnLabel(x) {
  const where = x.side === "old" ? both("原本第 " + x.ln + " 行", "old line " + x.ln) : both("第 " + x.ln + " 行", "line " + x.ln);
  return where;
}
function dnCompose(list, en) {
  const head = en ? "Please make these changes, from my comments on the code diff:" : "請照這些對程式碼差異的意見修改：";
  const rows = list.map((x, i) => {
    const w = dnLabel(x);
    const quote = x.line.length > DN_LINE_MAX ? x.line.slice(0, DN_LINE_MAX) + "…" : x.line;
    return (i + 1) + ". " + (en ? "File " : "檔案 ") + x.file + " " + (en ? w.en : w.zh) + (en ? " (" : "（") + (x.sign.trim() ? x.sign + " " : "") + quote.trim() + (en ? "): " : "）：") + x.text;
  });
  return head + "\n" + rows.join("\n");
}
function dnRefresh() {
  const bar = $("dn-bar");
  if (!bar) return;
  const here = diffCtx ? diffNotes.filter((x) => x.file === diffCtx.f).length : 0;
  bar.hidden = !canNote() || !diffCtx;
  $("dn-count").textContent = diffNotes.length ? "意見 " + diffNotes.length + " 則" + (here !== diffNotes.length ? "（這個檔案 " + here + " 則）" : "") : "";
  $("dn-count").setAttribute("data-en", diffNotes.length ? diffNotes.length + (diffNotes.length === 1 ? " comment" : " comments") + (here !== diffNotes.length ? " (" + here + " in this file)" : "") : "");
  $("dn-send").hidden = $("dn-clear").hidden = !diffNotes.length;
  const p = $("dn-pending");
  if (p) {
    p.hidden = !diffNotes.length || !canNote();
    p.textContent = "💬 還有 " + diffNotes.length + " 則差異意見沒送出：打開任何檔案的差異就能送。";
    p.setAttribute("data-en", "💬 " + diffNotes.length + (diffNotes.length === 1 ? " diff comment" : " diff comments") + " not sent yet: open any file's diff to send.");
  }
}
// 差異畫好之後：把這個檔案已經寫的意見放回去
function onDiffShown(ctx) {
  diffCtx = ctx || null;
  const body = $("diff-body");
  body.classList.toggle("can-note", canNote() && !!diffCtx);
  if (diffCtx) {
    for (const x of diffNotes) if (x.file === diffCtx.f) dnPaint(x);
  }
  dnRefresh();
}
function dnFindLine(x) {
  const sel = x.side === "old" ? '.dl[data-o="' + x.ln + '"]' : '.dl[data-l="' + x.ln + '"]';
  const all = $("diff-body").querySelectorAll(sel);
  for (const el of all) if ((x.side === "old" ? el.dataset.l === "" : true)) return el;
  return all[0] || null;
}
function dnPaint(x) {
  const el = dnFindLine(x);
  if (!el) return;
  el.classList.add("has-note");
  const box = document.createElement("div");
  box.className = "dnote";
  // 差異內容在 translate="no" 的區塊裡，不會自動翻，所以這裡直接照目前語言寫
  const en = document.documentElement.lang === "en";
  box.innerHTML = '<span aria-hidden="true">💬</span><span class="dn-text"></span><button type="button">' + (en ? "Delete" : "刪掉") + "</button>";
  box.querySelector(".dn-text").textContent = x.text;
  box.querySelector("button").addEventListener("click", (e) => {
    e.stopPropagation();
    const i = diffNotes.indexOf(x);
    if (i >= 0) diffNotes.splice(i, 1);
    box.remove();
    if (!diffNotes.some((y) => y.file === x.file && y.side === x.side && y.ln === x.ln)) el.classList.remove("has-note");
    dnRefresh();
  });
  let after = el;
  while (after.nextElementSibling && after.nextElementSibling.classList.contains("dnote")) after = after.nextElementSibling;
  after.after(box);
}
function dnOpenForm(el) {
  const old = $("diff-body").querySelector(".dnote-form");
  if (old) { const same = old.previousElementSibling === el; old.remove(); if (same) return; }
  const isDel = el.classList.contains("del");
  const ln = isDel ? el.dataset.o : el.dataset.l;
  if (!ln) return;
  const sign = el.classList.contains("add") ? "+" : isDel ? "−" : " ";
  const line = (el.lastElementChild && el.lastElementChild.textContent) || "";
  const f = document.createElement("div");
  f.className = "dnote-form";
  const en = document.documentElement.lang === "en";
  f.innerHTML = '<textarea maxlength="500"></textarea><button type="button" class="btn primary">' + (en ? "Add" : "加入") + '</button><button type="button" class="btn">' + (en ? "Cancel" : "取消") + "</button>";
  f.querySelector("textarea").placeholder = en ? "Your comment on this line, e.g. check for an empty value here" : "對這一行的意見，例如：這裡要先檢查是不是空的";
  el.after(f);
  const ta = f.querySelector("textarea");
  const [addBtn, cancelBtn] = f.querySelectorAll("button");
  const add = () => {
    const text = ta.value.trim();
    if (!text) { ta.focus(); return; }
    const x = { file: diffCtx.f, turn: diffCtx.n, side: isDel ? "old" : "new", ln: Number(ln), sign, line, text };
    diffNotes.push(x);
    f.remove();
    dnPaint(x);
    dnRefresh();
  };
  addBtn.addEventListener("click", (e) => { e.stopPropagation(); add(); });
  cancelBtn.addEventListener("click", (e) => { e.stopPropagation(); f.remove(); });
  ta.addEventListener("click", (e) => e.stopPropagation());
  ta.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.stopPropagation(); f.remove(); el.focus && el.focus(); }
    else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); add(); }
  });
  ta.focus();
}
$("diff-body").addEventListener("click", (e) => {
  if (!canNote() || !diffCtx) return;
  if (e.target.closest(".dnote, .dnote-form")) return;
  const el = e.target.closest(".dl");
  if (el) dnOpenForm(el);
});
$("dn-clear").addEventListener("click", () => {
  diffNotes.length = 0;
  for (const el of $("diff-body").querySelectorAll(".dnote, .dnote-form")) el.remove();
  for (const el of $("diff-body").querySelectorAll(".has-note")) el.classList.remove("has-note");
  dnRefresh();
});
$("dn-send").addEventListener("click", async () => {
  if (!diffNotes.length) return;
  const en = document.documentElement.lang === "en";
  let list = diffNotes.slice();
  let text = dnCompose(list, en);
  while (text.length > 3900 && list.length > 1) { list = list.slice(0, -1); text = dnCompose(list, en); }
  if (text.length > 3900) text = text.slice(0, 3900) + "…";
  const done = () => {
    for (const x of list) { const i = diffNotes.indexOf(x); if (i >= 0) diffNotes.splice(i, 1); }
    for (const el of $("diff-body").querySelectorAll(".dnote, .dnote-form")) el.remove();
    for (const el of $("diff-body").querySelectorAll(".has-note")) el.classList.remove("has-note");
    if (diffCtx) for (const x of diffNotes) if (x.file === diffCtx.f) dnPaint(x);
    dnRefresh();
  };
  if (mode === "replay") {
    replay.addNote(text, "next");
    done();
    toast(both("展示版：意見只會出現在畫面上，不會送給 AI", "Demo: comments only show on the page; no AI gets them"), "");
    return;
  }
  if (mode !== "live") return;
  $("dn-send").disabled = true;
  try {
    const r = await post("/api/note", { text, to: "next" });
    if (r.ok) {
      done();
      toast(both(list.length + " 則差異意見送出了，下一棒會收到", list.length + (list.length === 1 ? " comment" : " comments") + " sent; the next turn gets them"), "ok");
      if (diffNotes.length) toast(both("意見太長，還剩 " + diffNotes.length + " 則，再按一次送出", "Too long for one note; " + diffNotes.length + " left, press send again"), "warn");
    } else toast(both("沒送出：" + (r.error || "不明原因"), "Not sent: " + (r.error || "unknown reason")), "warn");
  } catch { toast(both("沒送出：和程式的連線中斷了", "Not sent: lost the connection to the program"), "warn"); }
  $("dn-send").disabled = false;
  lastRaw = "";
});

// ─────────── 插話附檔案：拖進來、貼上截圖，或按 📎 選檔案 ───────────
const ATTACH_MAX_BYTES = 8 * 1024 * 1024;
function noteAppend(line) {
  const ta = $("note-text");
  ta.value = (ta.value.replace(/\s+$/, "") + (ta.value.trim() ? "\n" : "") + line).slice(0, 4000);
}
async function attachFiles(files) {
  files = Array.from(files || []).filter((f) => f && f.size != null);
  if (!files.length) return;
  if (mode === "replay") { toast(both("展示版：附件不會上傳", "Demo: attachments aren't uploaded"), ""); return; }
  if (mode !== "live") return;
  const en = document.documentElement.lang === "en";
  for (const f of files) {
    if (f.size > ATTACH_MAX_BYTES) { toast(both(f.name + " 太大了（最多 8 MB）", f.name + " is too big (8 MB max)"), "warn"); continue; }
    const name = f.name || "screenshot.png";
    $("note-msg").textContent = en ? "Uploading " + name + "…" : "正在附上 " + name + "…";
    try {
      const r = await fetch("/api/attach?t=" + encodeURIComponent(token) + "&name=" + encodeURIComponent(name), { method: "POST", headers: { "content-type": "application/octet-stream" }, body: f }).then((x) => x.json());
      if (r && r.ok) {
        const what = r.image ? (en ? "image" : "圖片") : (en ? "file" : "檔案");
        noteAppend(en ? "📎 Attached " + what + ": " + r.path + " (please open it and look)" : "📎 附上" + what + "：" + r.path + "（請打開來看）");
        const chip = document.createElement("span");
        chip.className = "nf";
        chip.textContent = "📎 " + r.name;
        chip.setAttribute("translate", "no");
        $("note-files").appendChild(chip);
        $("note-msg").textContent = en ? "Attached. Press Send and the next turn gets it." : "附好了，按送出，下一棒就會收到。";
      } else {
        $("note-msg").textContent = (en ? "Not attached: " : "沒附上：") + ((r && r.error) || (en ? "unknown reason" : "不明原因"));
      }
    } catch { $("note-msg").textContent = en ? "Not attached: lost the connection to the program" : "沒附上：和程式的連線中斷了"; }
  }
}
$("note-attach").addEventListener("click", () => $("note-file").click());
$("note-file").addEventListener("change", (e) => { attachFiles(e.target.files); e.target.value = ""; });
{
  const panel = $("notepanel");
  const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files");
  ["dragenter", "dragover"].forEach((ev) => panel.addEventListener(ev, (e) => { if (!hasFiles(e)) return; e.preventDefault(); panel.classList.add("drop-over"); }));
  ["dragleave", "drop"].forEach((ev) => panel.addEventListener(ev, (e) => { if (ev === "dragleave" && panel.contains(e.relatedTarget)) return; panel.classList.remove("drop-over"); }));
  panel.addEventListener("drop", (e) => { if (!hasFiles(e)) return; e.preventDefault(); attachFiles(e.dataTransfer.files); });
  $("note-text").addEventListener("paste", (e) => {
    const items = Array.from((e.clipboardData && e.clipboardData.items) || []).filter((it) => it.kind === "file");
    if (!items.length) return;
    e.preventDefault();
    attachFiles(items.map((it) => it.getAsFile()).filter(Boolean));
  });
}
// 送出插話之後，附件小標籤也清掉
$("note-send").addEventListener("click", () => setTimeout(() => { if (!$("note-text").value.trim()) $("note-files").innerHTML = ""; }, 600));

// ─────────── 未讀標記：你切到別的視窗時做完的棒 ───────────
const unread = new Set();
let awayFrom = null; // 切走那一刻，已經做完的最後一棒
let iconBase = null, iconDot = null;
function lastDone(s) { let m = 0; for (const t of (s && s.turns) || []) if (t.status !== "running" && t.n > m) m = t.n; return m; }
function trackUnread(s) {
  if (mode !== "live" || !s) return;
  if (document.hidden && awayFrom != null) for (const t of s.turns) if (t.status !== "running" && t.n > awayFrom) unread.add(t.n);
  paintUnread();
}
function unreadPrefix() { return document.hidden && unread.size ? "(" + unread.size + ") " : ""; }
function paintIcon(on) {
  const link = document.querySelector('link[rel="icon"]');
  if (!link) return;
  if (iconBase == null) iconBase = link.href;
  if (!on) { if (link.href !== iconBase) link.href = iconBase; return; }
  if (iconDot) { link.href = iconDot; return; }
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0, 64, 64);
      g.beginPath(); g.arc(50, 14, 12, 0, Math.PI * 2); g.fillStyle = "#ff5a3d"; g.fill();
      g.lineWidth = 4; g.strokeStyle = "#ffffff"; g.stroke();
      iconDot = c.toDataURL("image/png");
      if (document.hidden && unread.size) link.href = iconDot;
    } catch {}
  };
  img.src = iconBase;
}
function paintUnread() {
  for (const el of document.querySelectorAll(".turn.unread")) if (!unread.has(Number(el.dataset.n))) el.classList.remove("unread");
  for (const n of unread) {
    const el = $("turn-" + n);
    if (el && !el.classList.contains("unread")) { el.classList.add("unread"); el.title = "你不在的時候做完的"; el.setAttribute("data-en-title", "Finished while you were away"); seenWatch && seenWatch.observe(el); }
  }
  paintIcon(document.hidden && unread.size > 0);
}
function readTurn(n) {
  if (!unread.delete(n)) return;
  const el = $("turn-" + n);
  if (el) { el.classList.remove("unread"); el.removeAttribute("title"); }
}
// 回到這一頁後，看到那一棒的卡片超過一秒，就算看過了；打開卡片也算
const seenWatch = "IntersectionObserver" in window ? new IntersectionObserver((list) => {
  for (const it of list) {
    const n = Number(it.target.dataset.n);
    clearTimeout(it.target.__seenT);
    if (it.isIntersecting && !document.hidden) it.target.__seenT = setTimeout(() => readTurn(n), 1200);
  }
}, { threshold: 0.5 }) : null;
document.addEventListener("toggle", (e) => { const el = e.target; if (el && el.classList && el.classList.contains("turn") && el.open) readTurn(Number(el.dataset.n)); }, true);
document.addEventListener("visibilitychange", () => {
  if (mode !== "live") return;
  if (document.hidden) { awayFrom = lastDone(lastState); }
  else {
    awayFrom = null;
    paintIcon(false);
    // 重新觸發看過的計時：還在畫面上的未讀卡片，看一秒就清掉
    if (seenWatch) for (const n of unread) { const el = $("turn-" + n); if (el) { seenWatch.unobserve(el); seenWatch.observe(el); } }
  }
});
`;
