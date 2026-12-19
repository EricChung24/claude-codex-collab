// ── 儀表板：蜂群狀態和資安防護（兩個都預設關閉，打開才會出現） ──
// 放進儀表板的 String.raw 裡：不能用反引號和錢字號大括號。
// 中文和英文都直接寫（data-en），切語言時由 i18n 換掉。

export const SWARM_CSS = `
.pill.modes { display: inline-flex; gap: 6px; align-items: center; }
.pill.modes span { white-space: nowrap; }
.wt-sw, .wt-test { display: inline-flex; align-items: center; gap: 4px; margin-top: 3px; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--border); font-size: 11.5px; color: var(--fg-2); }
.wt-test.ok { border-color: var(--success); color: var(--success); }
.wt-test.bad { border-color: var(--danger); color: var(--danger); }
.turnnote.sec { border-color: var(--warning); }
.turnnote.sec ul { margin: 4px 0 0; padding-left: 18px; }
.turnnote.sec code { font-size: 12px; }
`;

export const SWARM_JS = String.raw`
// ─────────── 🐝 蜂群、🛡 資安防護 ───────────
function both2(zh, en, cls) { return '<span' + (cls ? ' class="' + cls + '"' : "") + ' data-en="' + esc(en) + '">' + esc(zh) + "</span>"; }
/** 右上角的小標籤：這次打開了哪些模式 */
function drawModes(s) {
  const el = $("modes");
  if (!el) return;
  const parts = [];
  if (s && s.swarm) parts.push(both2("🐝 蜂群", "🐝 Swarm"));
  if (s && s.secure) parts.push(both2("🛡 資安防護", "🛡 Security"));
  el.hidden = !parts.length;
  if (el.dataset.k !== parts.join("")) { el.innerHTML = parts.join(""); el.dataset.k = parts.join(""); }
}
/** 分工表每一份：蜂群的隔離和模組測試 */
function swarmChips(w) {
  let h = "";
  const sw = w.swarm;
  if (sw) {
    h += sw.isolated
      ? '<small class="wt-sw" data-en="' + esc("🔒 only module " + sw.letter + " (" + sw.files + " files)") + '">' + esc("🔒 只拿模組 " + sw.letter + "（" + sw.files + " 個檔案）") + "</small>"
      : '<small class="wt-sw" data-en="whole folder (module has no files listed)">整份資料夾（模組沒寫檔案）</small>';
  }
  const t = w.test;
  if (t) {
    if (t.running) h += '<small class="wt-test" data-en="🧪 testing…">🧪 測試中…</small>';
    else h += '<small class="wt-test ' + (t.ok ? "ok" : "bad") + '" data-en="' + esc(t.ok ? "🧪 module tests passed" : t.timedOut ? "🧪 module tests timed out" : "🧪 module tests failed") + '">' + esc(t.ok ? "🧪 模組測試通過" : t.timedOut ? "🧪 模組測試超時" : "🧪 模組測試沒過") + "</small>";
  }
  return h;
}
function swarmHead(t, n) {
  return both2("🐝 蜂群：女王派出 " + n + " 隻工蜂，每隻只拿自己模組的檔案", "🐝 Swarm: the queen sent " + n + " workers, each with only its own module's files");
}
/** 每一棒的資安發現 */
function securityNote(t) {
  const x = t.security;
  if (!x) return "";
  const li = [];
  for (const d of x.danger || []) li.push("<li>" + both2("危險指令：", "Dangerous command: ") + '<code translate="no">' + esc(d.cmd) + "</code> <span translate=\"no\">（" + esc(d.why) + "）</span></li>");
  for (const d of x.deps || []) li.push("<li>" + both2("新套件：", "New package: ") + '<code translate="no">' + esc(d.eco + " " + d.name + (d.ver ? " " + d.ver : "")) + "</code></li>");
  for (const l of x.links || []) li.push("<li>" + both2("拿掉指向專案外面的捷徑：", "Removed a link pointing outside the project: ") + '<code translate="no">' + esc(l.path) + "</code></li>");
  if (x.scrubbed) li.push("<li>" + both2("送出工單前遮掉了 " + x.scrubbed + " 個像金鑰的字串", "Hid " + x.scrubbed + " key-like strings before sending the ticket") + "</li>");
  if (!li.length) return "";
  return '<div class="turnnote sec">' + both2("🛡 資安防護", "🛡 Security") + "<ul>" + li.join("") + "</ul></div>";
}
`;
