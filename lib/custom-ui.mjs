// ── 啟動頁：登記自訂 AI 的小面板 ──────────────────────────────
// 在「怎麼做」卡片裡多一塊「＋ 自訂 AI」：填「名字=指令」按加入，
// 規劃審查／動手寫的選單就多出這位 AI（綠色小機器人）。
// 這段會放進啟動頁的 <script>（共用 $、api、post、AI_NAME、AI_KID、EMB、adapt）。
// 注意：這裡是 String.raw 樣板，裡面不能出現反引號和錢字號加大括號。
import { MINI_BOT } from "./pixel.mjs";

export const CUSTOM_UI_CSS = String.raw`
  .cai { margin-top: 10px; border: 1px dashed var(--line); border-radius: 12px; padding: 8px 12px; }
  .cai > summary { cursor: pointer; font-size: 14px; color: var(--ink); list-style: none; }
  .cai > summary::-webkit-details-marker { display: none; }
  .cai[open] > summary { margin-bottom: 8px; }
  .cai-row { display: flex; gap: 8px; flex-wrap: wrap; }
  .cai-row input { flex: 1 1 260px; font: inherit; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg, transparent); color: var(--ink); }
  .cai-list { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 6px; }
  .cai-list li { display: flex; gap: 8px; align-items: center; font-size: 13px; padding: 6px 8px; border-radius: 8px; background: color-mix(in oklab, var(--success) 8%, transparent); }
  .cai-list .cai-bot { width: 26px; height: 26px; flex: 0 0 auto; }
  .cai-list .cai-bot svg { width: 26px; height: 26px; }
  .cai-list b { color: var(--success); }
  .cai-list code { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
  .cai-list .warn { color: var(--warning); font-size: 12px; }
  .cai-list button { font: inherit; font-size: 12px; padding: 2px 8px; border-radius: 6px; border: 1px solid var(--line); background: transparent; color: var(--muted); cursor: pointer; }
  .cai-msg { margin-top: 6px; font-size: 12px; color: var(--muted); }
  .cai-msg.bad { color: var(--danger); }
`;

export const CUSTOM_UI_HTML = String.raw`<details class="cai" id="cai">
          <summary>＋ 自訂 AI <span class="hint">把別的終端機 AI 加進來，例如 OpenCode、Aider</span></summary>
          <div class="cai-row"><input id="cai-spec" maxlength="430" autocomplete="off" spellcheck="false" placeholder="名字=指令，例如 OpenCode=opencode run" data-en-placeholder="name=command, e.g. OpenCode=opencode run" aria-label="名字=指令"><button class="btn" type="button" id="cai-add">加入</button></div>
          <ul class="cai-list" id="cai-list"></ul>
          <div class="cai-msg" id="cai-msg">工單從 stdin 送進去；指令裡寫 {prompt_file} 會換成存著工單的檔案。它要把結果印在終端機上。SoCollab 沒辦法限制它的權限，但每一棒做完照樣會檢查受保護的檔案。</div>
        </details>`;

/** 組出放進頁面的程式（把小機器人的圖放進去） */
export function customUiJs() {
  return String.raw`
// ─────────── 自訂 AI：登記、列出、放進選單 ───────────
const BOT_MINI = ` + JSON.stringify(MINI_BOT) + String.raw`;
let customAis = [];
const isCustomVal = (v) => String(v || "").indexOf("custom:") === 0;
const customName = (v) => String(v || "").slice(7);
function aiEmb(v) { return isCustomVal(v) ? BOT_MINI : EMB[v]; }
function aiName(v) { return isCustomVal(v) ? customName(v) : AI_NAME[v]; }
function aiKid(v) { return isCustomVal(v) ? (window.SoLang && SoLang.lang === "en" ? "little robot" : "小機器人") : AI_KID[v]; }
function fillCustomOptions() {
  for (const [id, zh, en] of [["lead", "規劃審查：", "Plan and review: "], ["coder", "動手寫：", "Build: "]]) {
    const sel = $(id);
    const keep = sel.value;
    for (const o of [...sel.options]) if (isCustomVal(o.value)) o.remove();
    for (const a of customAis) {
      const o = document.createElement("option");
      o.value = "custom:" + a.name;
      o.textContent = zh + a.name;
      o.setAttribute("data-en", en + a.name);
      sel.appendChild(o);
    }
    if ([...sel.options].some((o) => o.value === keep)) sel.value = keep;
    else if (isCustomVal(keep)) sel.value = id === "lead" ? "claude" : "codex";
  }
}
function drawCustomList() {
  const ul = $("cai-list");
  ul.innerHTML = "";
  const en = window.SoLang && SoLang.lang === "en";
  for (const a of customAis) {
    const li = document.createElement("li");
    li.innerHTML = '<span class="cai-bot" aria-hidden="true"></span><b translate="no"></b><code translate="no"></code>' + (a.found ? "" : '<span class="warn"></span>') + '<button type="button"></button>';
    li.querySelector(".cai-bot").innerHTML = BOT_MINI;
    li.querySelector("b").textContent = a.name;
    li.querySelector("code").textContent = a.command;
    const w = li.querySelector(".warn");
    if (w) { w.textContent = en ? "command not found" : "找不到這個指令"; w.title = en ? "Make sure it's installed and runs in a terminal" : "確認它裝好了、在終端機叫得出來"; }
    const b = li.querySelector("button");
    b.textContent = en ? "Remove" : "拿掉";
    b.addEventListener("click", async () => {
      const r = await post("/api/agent", { action: "remove", name: a.name }).catch(() => ({ ok: false }));
      if (r && r.ok) { customAis = r.agents || []; fillCustomOptions(); drawCustomList(); adapt(); }
    });
    ul.appendChild(li);
  }
}
async function loadCustomAis() {
  try {
    const r = await fetch(api("/api/agents"), { cache: "no-store" }).then((x) => x.json());
    customAis = (r && r.agents) || [];
  } catch { customAis = []; }
  fillCustomOptions();
  drawCustomList();
  if (customAis.length) $("cai").open = true;
}
async function addCustomAi() {
  const spec = $("cai-spec").value.trim();
  const msg = $("cai-msg");
  const en = window.SoLang && SoLang.lang === "en";
  if (!spec) {
    // 空白也要有回應：說要填什麼
    msg.classList.add("bad");
    msg.textContent = en ? "Type name=command first, e.g. OpenCode=opencode run" : "先填「名字=指令」，例如 OpenCode=opencode run";
    $("cai-spec").focus();
    return;
  }
  $("cai-add").disabled = true;
  try {
    const r = await post("/api/agent", { action: "add", spec, lang: en ? "en" : "zh" });
    if (r && r.ok) {
      customAis = r.agents || [];
      $("cai-spec").value = "";
      fillCustomOptions();
      drawCustomList();
      msg.classList.remove("bad");
      msg.textContent = en ? "Added. Pick " + r.agent.name + " in the menus above." : "加好了，在上面的選單選 " + r.agent.name + " 就能上場。";
    } else {
      msg.classList.add("bad");
      msg.textContent = (r && r.error) || (en ? "Couldn't add it" : "沒加成功");
    }
  } catch { msg.classList.add("bad"); msg.textContent = en ? "Lost the connection to the program" : "和程式的連線中斷了"; }
  $("cai-add").disabled = false;
}
$("cai-add").addEventListener("click", addCustomAi);
$("cai-spec").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addCustomAi(); } });
loadCustomAis();
`;
}
