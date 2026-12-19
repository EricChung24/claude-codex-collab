// ── 儀表板：每一棒實作完的自動檢查（🧪 測試、⚠ 跨模組、⧉ 重複） ──
// 放進儀表板的 String.raw 裡：不能用反引號和錢字號大括號。
// 卡片上的按鈕用中文寫，切英文時由翻譯表換掉；點開的視窗照當下的語言直接寫。

export const GUARD_CSS = `
.gd-wrap { padding: 14px 18px 18px; display: grid; gap: 14px; }
.gd-wrap h4 { margin: 0 0 6px; font-size: 13px; opacity: .85; }
.gd-test { padding: 8px 10px; border-radius: 10px; border: 1px solid var(--line); font-size: 13px; }
.gd-test.ok { border-color: var(--success); } .gd-test.bad { border-color: var(--claude); }
.gd-test pre { margin: 6px 0 0; max-height: 240px; overflow: auto; font-size: 12px; white-space: pre-wrap; }
.gd-list { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.6; }
`;

export const GUARD_JS = String.raw`
// ─────────── 🧪 實作完的自動檢查 ───────────
function gdEn() { return !!(window.SoLang && SoLang.lang === "en"); }
/** 卡片上的按鈕（中文，翻譯表負責英文） */
function guardBtns(t) {
  const g = t.guard;
  if (!g) return "";
  let h = "";
  const tests = g.tests || [];
  if (tests.length) {
    const ok = tests.filter((x) => x.ok).length;
    h += '<button type="button" class="pbtn sbtn gbtn' + (ok === tests.length ? " s-ok" : " s-bad") + '" data-guard="' + t.n + '" title="實作完自動跑的測試">🧪 ' + (ok === tests.length ? "測試通過" : "測試沒過") + " " + ok + "/" + tests.length + "</button>";
  }
  if ((g.dupes || []).length) h += '<button type="button" class="pbtn sbtn gbtn s-bad" data-guard="' + t.n + '" title="疑似重複的程式碼">⧉ 重複 ×' + g.dupes.length + "</button>";
  return h;
}
function guardNote(t) {
  const g = t.guard;
  if (!g || !(g.cross || []).length) return "";
  return '<div class="turnnote">⚠ 跨模組修改：<span translate="no">' + g.cross.map((x) => esc(x.path) + "（" + esc(x.owner) + "）").join("、") + "</span></div>";
}
function openGuard(n) {
  const t = (lastState && lastState.turns.find((x) => String(x.n) === String(n))) || {};
  const g = t.guard;
  if (!g) return;
  const en = gdEn();
  let h = '<div class="gd-wrap" translate="no">';
  const tests = g.tests || [];
  if (tests.length) {
    h += "<section><h4>" + esc(en ? "Tests" : "測試") + "</h4>" + tests.map((x) => '<div class="gd-test ' + (x.ok ? "ok" : "bad") + '"><b>' + esc(x.ok ? (en ? "Passed" : "通過") : x.timedOut ? (en ? "Timed out" : "超時") : (en ? "Failed" : "沒過")) + "</b> " + esc(x.letter ? (en ? "module " : "模組 ") + x.letter : (en ? "all" : "全部")) + " · <code>" + esc(x.cmd) + "</code> · " + esc(String(x.secs)) + (en ? " s" : " 秒") + (x.ok || !x.out ? "" : "<pre>" + esc(x.out) + "</pre>") + "</div>").join("") + "</section>";
    if (tests.some((x) => !x.ok)) h += '<p class="note">' + esc(en ? "Until these pass, an APPROVED from the reviewer doesn't count; the builder gets the output to fix. You can also roll back with Versions." : "這些沒過之前，審查寫 APPROVED 也不算，實作者會拿到輸出去修。也可以按「版本」退回去。") + "</p>";
  }
  if ((g.cross || []).length) h += "<section><h4>" + esc(en ? "Changed another module's files" : "改到別的模組的檔案") + '</h4><ul class="gd-list">' + g.cross.map((x) => "<li><code>" + esc(x.path) + "</code> → " + esc(x.owner) + "</li>").join("") + "</ul></section>";
  if ((g.dupes || []).length) h += "<section><h4>" + esc(en ? "Possible duplicate code" : "疑似重複的程式碼") + '</h4><ul class="gd-list">' + g.dupes.map((d) => "<li><code>" + esc(d.a.file + ":" + d.a.line) + "</code> ↔ <code>" + esc(d.b.file + ":" + d.b.line) + "</code> · " + esc(String(d.lines)) + (en ? " lines alike" : " 行一樣") + "</li>").join("") + '</ul><p class="note">' + esc(en ? "The reviewer is asked whether these should become one shared function." : "審查者會判斷要不要抽成一個共用的函式。") + "</p></section>";
  h += '<p class="note">' + esc(en ? "Module files, interfaces and test commands live in .collab/MODULES.md." : "模組負責的檔案、介面和測試指令寫在 .collab/MODULES.md。") + "</p></div>";
  openModal((en ? "Checks after turn " : "第 ") + n + (en ? "" : " 棒之後的自動檢查"), "", h);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("button.gbtn[data-guard]");
  if (b) { e.preventDefault(); e.stopPropagation(); openGuard(b.dataset.guard); }
});
`;
