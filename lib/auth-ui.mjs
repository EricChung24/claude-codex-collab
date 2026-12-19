// ── 啟動頁：登入方式（方案帳號／API key）和「記住上次的選項」 ──
// 放進啟動頁的 template literal 裡，所以這裡的 JS 不能用反引號和錢字號大括號。
// 金鑰只在你按「存」的那一下送到本機的啟動程式，再交給系統保險箱；頁面之後只拿得到末四碼。

export const AUTH_CSS = `
.auth { margin-top: 10px; display: grid; gap: 6px; }
.auth .keyrow[hidden], #budget-wrap[hidden] { display: none; }
.auth .keyrow { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.auth .keyrow input { flex: 1 1 160px; min-width: 0; font: inherit; padding: 6px 10px; border-radius: 10px; border: 1px solid var(--line); background: transparent; color: inherit; }
.auth .keynote { font-size: 12px; opacity: .8; width: 100%; }
.auth .keynote.warn { color: var(--warning); opacity: 1; }
#budget-wrap { margin-top: 12px; padding: 10px 12px; border-radius: 12px; border: 1px dashed var(--warning); font-size: 13px; line-height: 1.6; }
#budget-wrap input { width: 9em; font: inherit; padding: 4px 8px; border-radius: 8px; border: 1px solid var(--line); background: transparent; color: inherit; }
`;

export function authHtml(agent) {
  return `<div class="auth" id="auth-${agent}">
          <span class="sel block"><select id="auth-${agent}-mode" aria-label="登入方式" data-en-aria-label="Sign-in method"><option value="plan" data-en="Use my plan account (default)">用方案帳號（預設）</option><option value="key" data-en="Use an API key (billed by usage)">用 API key（按用量計費）</option></select></span>
          <div class="keyrow" id="auth-${agent}-keyrow" hidden>
            <input type="password" id="auth-${agent}-key" autocomplete="off" spellcheck="false" placeholder="貼上 API key（不會顯示）" data-en-placeholder="Paste the API key (hidden)">
            <button type="button" class="btn sm" data-key-save="${agent}" data-en="Save">存</button>
            <button type="button" class="btn sm bad" data-key-del="${agent}" data-en="Delete key">刪除金鑰</button>
            <div class="keynote" id="auth-${agent}-note"></div>
          </div>
        </div>`;
}

export const BUDGET_HTML = `<div id="budget-wrap" hidden>
      <b data-en="This run is billed by usage">這輪會按用量計費</b><span data-en=" (API key, not your plan's quota). Usage limit:">（用 API key，不是方案額度）。用量上限：</span>
      <input id="budget" inputmode="numeric" value="1000000" aria-label="用量上限" data-en-aria-label="Usage limit"> <span data-en="tokens; it stops when reached (0 = no limit)">token，到了就停（0 = 不設）</span>
    </div>`;

export const AUTH_JS = `
let authState = null, prefsApplied = false;
const KEY_HOME = { dpapi: "Windows 加密", keychain: "Mac 鑰匙圈", "secret-tool": "系統金鑰圈", file: "本機加密檔" };
const KEY_HOME_EN = { dpapi: "Windows encryption", keychain: "Mac Keychain", "secret-tool": "system keyring", file: "local encrypted file" };
const isEn = () => !!(window.SoLang && SoLang.lang === "en");
function drawAuth() {
  if (!authState) return;
  let any = false;
  for (const a of AIS) {
    const st = authState.auth[a] || { mode: "plan", last4: "" };
    const sel = $("auth-" + a + "-mode");
    if (!sel) continue;
    if (document.activeElement !== sel && !sel.dataset.touched) sel.value = st.mode;
    const key = sel.value === "key";
    if (key && $("acc-" + a) && !$("acc-" + a).hidden) any = true;
    $("auth-" + a + "-keyrow").hidden = !key;
    $("auth-" + a + "-key").hidden = !!st.last4 && !$("auth-" + a + "-key").value;
    const note = $("auth-" + a + "-note");
    const home = (isEn() ? KEY_HOME_EN : KEY_HOME)[authState.keyBackend] || "";
    note.classList.toggle("warn", key && !st.last4);
    note.textContent = !key ? "" : st.last4
      ? (isEn() ? "Saved key …" + st.last4 + " (in the " + home + "). Paste a new one to replace it." : "已存金鑰 …" + st.last4 + "（放在" + home + "）。要換就貼新的再按存。")
      : (isEn() ? "No key saved yet: paste it and press Save. It goes to your " + home + ", never into the project." : "還沒存金鑰：貼上後按「存」。會放進" + home + "，不會寫進專案。");
    if (st.last4 && key) $("auth-" + a + "-key").hidden = false;
  }
  $("budget-wrap").hidden = !any;
}
async function keyDo(body) {
  const r = await post("/api/key", body);
  if (!r.ok) { toast(r.error || "沒成功", "bad"); return r; }
  authState.auth = r.auth;
  drawAuth();
  return r;
}
for (const a of AIS) {
  const sel = $("auth-" + a + "-mode");
  if (!sel) continue;
  sel.addEventListener("change", async () => {
    sel.dataset.touched = "1";
    const st = authState && authState.auth[a];
    if (st && st.last4) await keyDo({ agent: a, action: "mode", mode: sel.value });
    else if (sel.value === "plan") delete sel.dataset.touched;
    drawAuth();
    if (sel.value === "key" && !(st && st.last4)) $("auth-" + a + "-key").focus();
  });
}
document.querySelectorAll("[data-key-save]").forEach((b) => b.addEventListener("click", async () => {
  const a = b.dataset.keySave, inp = $("auth-" + a + "-key");
  const k = inp.value.trim();
  if (!k) { toast(isEn() ? "Paste the key first" : "先貼上金鑰", "bad"); inp.focus(); return; }
  const r = await keyDo({ agent: a, action: "set", key: k });
  inp.value = "";
  if (r.ok) { delete $("auth-" + a + "-mode").dataset.touched; toast(isEn() ? "Key saved; only the last 4 are shown" : "金鑰存好了，畫面只顯示末四碼", "ok"); drawAuth(); }
}));
document.querySelectorAll("[data-key-del]").forEach((b) => b.addEventListener("click", async () => {
  const a = b.dataset.keyDel;
  if (!confirm(isEn() ? "Delete this API key and go back to the plan account?" : "刪掉這把 API key，改回方案帳號？")) return;
  const r = await keyDo({ agent: a, action: "remove" });
  if (r.ok) { delete $("auth-" + a + "-mode").dataset.touched; toast(isEn() ? "Key deleted" : "金鑰刪掉了", "ok"); }
}));
// 第一次拿到資料時，把上次的選項放回去（git pull、換 ZIP 之後也記得）
function applyPrefs(p) {
  if (prefsApplied || !p) return;
  prefsApplied = true;
  const setSel = (id, v) => { const el = $(id); if (el && v !== undefined && [...el.options].some((o) => o.value === v)) el.value = v; };
  setSel("lead", p.lead); setSel("coder", p.coder); setSel("rounds", p.rounds); setSel("shell", p.perm);
  if (p.autoSwitch !== undefined) setSel("autosw", p.autoSwitch === "true" ? "auto" : "ask");
  // 開新專案時，開發方式、收尾、學習模式維持一開始的樣子；其他照上次
  if (!isNew) {
    if (p.spec !== undefined) setSel("devmode", p.spec === "true" ? "spec" : "direct");
    if (p.autoClose !== undefined) setSel("closemode", p.autoClose === "true" ? "auto" : "ask");
    if (p.learn !== undefined) setSel("learnmode", p.learn === "true" ? "on" : "off");
  }
  for (const a of AIS) if (p[a + "Workers"] !== undefined) setPool(a, Number(p[a + "Workers"]) || 0);
  if (p.budget) $("budget").value = p.budget;
  if (p.skills !== undefined) setSel("skillmode", p.skills === "true" ? "on" : "off");
  if (p.guard !== undefined) setSel("guardmode", p.guard === "true" ? "on" : "off"); // 這個開關一直照上次（存在設定資料夾，更新也留著）
  if (p.pipeline !== undefined) setSel("pipemode", p.pipeline === "true" ? "on" : "off");
  if (p.swarm !== undefined) setSel("swarmmode", p.swarm === "true" ? "on" : "off");
  if (p.secure !== undefined) setSel("securemode", p.secure === "true" ? "on" : "off");
  for (const id of ["lead", "coder", "rounds", "shell", "autosw", "devmode", "closemode", "learnmode", "skillmode", "guardmode", "pipemode", "swarmmode", "securemode"]) { const el = $(id); if (el) el.dispatchEvent(new Event("change")); }
}
function authInfo(info) {
  if (!info) return;
  authState = { auth: info.auth || {}, keyBackend: info.keyBackend || "" };
  applyPrefs(info.prefs);
  drawAuth();
}
`;
