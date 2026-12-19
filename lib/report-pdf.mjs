// 正式的結案報告（PDF）：照一般專案文件的格式，給主管、客戶或存檔用。
// 全部在本機產生：字型用你電腦裡的中文字型，資料來自這次任務的紀錄，不會上傳任何東西。
//
// 章節：封面 → 文件控制（版本紀錄、審核簽核、發送）→ 目錄 →
//   1 執行摘要  2 範圍與目標  3 需求追溯表  4 開發過程  5 交付內容與變更
//   6 測試與驗證  7 資訊安全  8 風險與未結事項  9 資源使用  10 後續建議  11 結案與簽核
//   附錄 A 規格書  附錄 B PRD  附錄 C 名詞說明

import { PRINT } from "./tokens.mjs";
import { archMermaid, drawFlow, parseArch } from "./archdiagram.mjs";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PdfDoc } from "./pdf.mjs";
import { findCjkFont, loadFont } from "./ttf.mjs";
import { LOGO_JPEG_FILE } from "./brand.mjs";
import { makeTr } from "./i18n.mjs";
import { letterOf, modColorPrint as modColor, moduleStats, roleName } from "./modules.mjs";

// 主要字型：工具內附的粉圓體（jf open 粉圓／Huninn，SIL OFL 1.1）；缺字時用電腦裡的中文字型補
export const HUNINN = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fonts", "Huninn-Regular.ttf");
// 英文字母和數字用 Space Grotesk（內附，SIL OFL 1.1），跟畫面上的一樣；中文字它沒有，自動交給粉圓體
export const SANS = path.join(path.dirname(HUNINN), "SpaceGrotesk-Regular.ttf");
let fontCache = null;
export function reportFonts() {
  if (fontCache) return fontCache;
  const list = [];
  try {
    if (existsSync(HUNINN)) list.push(loadFont(readFileSync(HUNINN), HUNINN));
  } catch {}
  const sys = findCjkFont();
  if (sys && !sys.missing) list.push(sys);
  if (list.length) {
    try {
      if (existsSync(SANS)) list.unshift(loadFont(readFileSync(SANS), SANS));
    } catch {}
  }
  fontCache = list.length ? list : [{ missing: true, tried: sys?.tried ?? [] }];
  return fontCache;
}

const ROLE = { plan: "規劃", code: "實作", review: "審查", ack: "確認規則", spec: "規格書", pm: "PM" };
const STATUS = { ok: "完成", failed: "失敗", stopped: "已停止", cooled: "冷卻中斷", quota: "額度用完", redirected: "改方向", running: "進行中", waiting: "等待中", skipped: "跳過" };
const RUN_STATUS = {
  closed: "已結案", approved: "驗收通過", not_approved: "未通過驗收", stopped: "已停止", failed: "異常結束", running: "進行中",
  paused: "暫停中", milestone: "待結案", clarifying: "需求釐清中", needs_approval: "等待批准", needs_switch: "等待換手",
};

const clip = (s, n) => {
  const t = String(s ?? "");
  return t.length > n ? t.slice(0, n) + "…" : t;
};
const fmtSecs = (s) => {
  s = Math.round(Number(s) || 0);
  if (s < 60) return `${s} 秒`;
  if (s < 3600) return `${Math.floor(s / 60)} 分 ${s % 60} 秒`;
  return `${Math.floor(s / 3600)} 小時 ${Math.floor((s % 3600) / 60)} 分`;
};
const fmtDate = (d) => {
  const x = d ? new Date(d) : new Date();
  if (Number.isNaN(x.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())} ${p(x.getHours())}:${p(x.getMinutes())}`;
};
const inline = (s) => String(s ?? "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/!\[([^\]]*)\]\([^)]*\)/g, "（圖：$1）").replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");

/** 把 PM 的 Markdown 依「## 標題」切成幾段 */
function sections(md) {
  const out = {};
  let cur = "_";
  for (const line of String(md ?? "").split("\n")) {
    const m = /^#{1,3}\s+(.+)$/.exec(line);
    if (m) {
      cur = m[1].trim();
      out[cur] = [];
    } else (out[cur] ??= []).push(line);
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join("\n").trim()]));
}
const pickSection = (secs, re) => Object.entries(secs).find(([k]) => re.test(k))?.[1] ?? "";
const listItems = (md) => String(md ?? "").split("\n").map((l) => /^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s*)?(.+)$/.exec(l)?.[1]).filter(Boolean).map(inline);

/** 把 Markdown 排進 PDF（給附錄、PM 的說明用） */
export function markdownToPdf(doc, md, { maxChars = 20000 } = {}) {
  let src = String(md ?? "");
  let cut = false;
  if (src.length > maxChars) {
    src = src.slice(0, maxChars);
    cut = true;
  }
  const lines = src.split("\n");
  let para = [];
  let list = [];
  const flushPara = () => {
    if (para.length) doc.para(inline(para.join(" ")), { size: 10 });
    para = [];
  };
  const flushList = () => {
    if (list.length) doc.bullets(list, { size: 10 });
    list = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line)) {
      flushPara();
      flushList();
      const lang = line.slice(3).trim().toLowerCase();
      const code = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) code.push(lines[i]);
      // Mermaid 流程圖（例如自動架構圖）直接畫成圖
      if ((lang === "mermaid" || /^(flowchart|graph)\s/i.test(code[0] ?? "")) && drawFlow(doc, code.join("\n"), { en: Boolean(doc.tr) })) continue;
      doc.callout(code.join("\n").slice(0, 4000), { tone: "info", size: 8.8 });
      continue;
    }
    const h = /^(#{1,6})\s+(.+)$/.exec(line);
    if (h) {
      flushPara();
      flushList();
      doc.heading(h[1].length <= 2 ? 2 : 3, inline(h[2]), { toc: false });
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line) && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] ?? "")) {
      flushPara();
      flushList();
      const row = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim()));
      const head = row(line);
      const rows = [];
      for (i += 2; i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i]); i++) rows.push(row(lines[i]));
      i--;
      doc.table(head.map((t) => ({ title: t })), rows.map((r) => head.map((_, k) => r[k] ?? "")), { size: 8.8 });
      continue;
    }
    const li = /^(\s*)(?:[-*+]|\d+[.)])\s+(\[[ xX]\]\s*)?(.+)$/.exec(line);
    if (li) {
      flushPara();
      const box = li[2] ? (/x/i.test(li[2]) ? "【完成】" : "【待辦】") : "";
      list.push(" ".repeat(Math.min(6, li[1].length)) + box + inline(li[3]));
      continue;
    }
    if (/^>\s?/.test(line)) {
      flushPara();
      flushList();
      const q = [];
      for (; i < lines.length && /^>\s?/.test(lines[i]); i++) q.push(lines[i].replace(/^>\s?/, ""));
      i--;
      doc.callout(inline(q.join("\n")), { tone: "info", size: 9.5 });
      continue;
    }
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
      flushPara();
      flushList();
      doc.space(6);
      continue;
    }
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }
    flushList();
    para.push(line.trim());
  }
  flushPara();
  flushList();
  if (cut) doc.callout(`內容較長，這裡只收錄前 ${maxChars} 個字；完整內容在工作資料夾的原始檔。`, { tone: "warn", size: 9 });
}

/** 從任務紀錄整理出報告要用的數字 */
export function reportFacts(s) {
  const turns = (s.turns ?? []).filter((t) => t.role !== "ack");
  const reviews = turns.filter((t) => t.role === "review");
  const codes = turns.filter((t) => t.role === "code");
  const approvedTurn = [...reviews].reverse().find((t) => t.approved);
  const sum = s.summary ?? {};
  const changes = sum.changes ?? { added: [], modified: [], deleted: [] };
  const stats = sum.diffStats ?? {};
  let add = 0, del = 0;
  for (const v of Object.values(stats)) {
    add += v.add || 0;
    del += v.del || 0;
  }
  const tasks = (s.tasks ?? []).map((t, k) => ({ ...t, id: t.id || `R${String(k + 1).padStart(2, "0")}` }));
  const per = {};
  for (const t of turns) {
    per[t.agent] ??= { turns: 0, secs: 0 };
    per[t.agent].turns++;
    per[t.agent].secs += t.secs || 0;
  }
  const workerTurns = turns.filter((t) => t.workers?.length);
  const workerAgents = {};
  for (const t of workerTurns) for (const w of t.workers) workerAgents[w.agent ?? t.agent] = (workerAgents[w.agent ?? t.agent] ?? 0) + 1;
  const hits = turns.flatMap((t) => (t.protectedHits ?? []).map((h) => ({ ...h, n: t.n })));
  const sites = turns.filter((t) => t.site);
  const conflicts = workerTurns.flatMap((t) => (t.workersMerged?.conflicts ?? []).map((c) => ({ ...c, n: t.n })));
  const failed = turns.filter((t) => ["failed", "quota", "stopped"].includes(t.status));
  const final = Boolean(approvedTurn) || Boolean(s.milestone?.final);
  const modules = (s.modules ?? []).filter((m) => tasks.some((t) => letterOf(t.id) === m.letter));
  return { turns, reviews, codes, approvedTurn, changes, stats, add, del, tasks, modules, per, workerTurns, workerAgents, hits, sites, conflicts, failed, final, sum };
}

/**
 * 產生 PDF。s = 儀表板的狀態快照（含 docText、shots）。回傳 { ok, pdf, font } 或 { ok:false, error }
 */
export function buildReportPdf(s, { fonts = null, lang = s?.lang, onText = null } = {}) {
  const tr = makeTr(lang);
  const f = fonts ?? reportFonts();
  if (!f.length || f[0].missing) {
    return { ok: false, error: "找不到可以嵌入 PDF 的中文字型：工具資料夾的 fonts/Huninn-Regular.ttf 不見了，電腦裡也沒有 TrueType 中文字型。可以設定環境變數 COLLAB_PDF_FONT 指到一個 .ttf 或 .ttc 字型檔。", tried: f[0]?.tried ?? [] };
  }
  const F = reportFacts(s);
  let logo = null;
  try { logo = readFileSync(LOGO_JPEG_FILE); } catch { /* 沒有 logo 就不放 */ }
  const docNo = `SCL-${String(s.runId ?? "run").replace(/[^\w-]/g, "")}`;
  const title = "專案結案報告";
  const goal = String(s.goal ?? "（未填目標）");
  const issued = fmtDate(s.milestone?.at ?? s.exportedAt ?? Date.now());

  // 排三次：第一次收集章節，第二次排出目錄（知道目錄佔幾頁），第三次填上正確頁碼
  let outline = null;
  let doc;
  for (let pass = 0; pass < 3; pass++) {
    doc = new PdfDoc(f, { tr: lang === "en" ? tr : null, onText, info: { title: tr(`${title}：${clip(goal, 60)}`), subject: docNo, author: "SoCollab" } });
    layout(doc, s, F, { docNo, title, goal, issued, logo, toc: pass === 0 ? null : outline });
    outline = doc.outline.map((o) => ({ ...o }));
  }
  const pdf = doc.toBuffer((d, i, total) => {
    if (d.page.plain) return;
    const L = d.margin.left, R = 595.28 - d.margin.right;
    d.text(L, 44, `${title}｜${clip(goal, 34)}`, { size: 8, color: PRINT["fg-3"] });
    d.text(L, 44, `文件編號 ${docNo}　版本 1.0`, { size: 8, color: PRINT["fg-3"], align: "right", width: R - L });
    d.line(L, 52, R, 52, { color: PRINT["border-strong"], lw: 0.6 });
    d.line(L, 841.89 - 50, R, 841.89 - 50, { color: PRINT["border-strong"], lw: 0.6 });
    d.text(L, 841.89 - 36, "內部文件．由 SoCollab 在本機產生", { size: 7.5, color: PRINT["fg-3"] });
    d.text(L, 841.89 - 36, `第 ${i + 1} 頁／共 ${total} 頁`, { size: 8, color: PRINT["fg"], align: "right", width: R - L });
  });
  return { ok: true, pdf, font: f.map((x) => path.basename(x.file)).join(" + "), pages: doc.pages.length };
}

function layout(doc, s, F, { docNo, title, goal, issued, logo, toc }) {
  const models = s.models ?? {};
  const modelText = (name) => {
    const m = models[name] ?? {};
    return `${m.lead || "CLI 預設"}（子代理：${m.sub || "同主代理"}）`;
  };
  const runStatus = F.final ? (s.status === "closed" ? "已結案（驗收通過）" : "驗收通過") : RUN_STATUS[s.status] ?? s.status ?? "";
  const doneTasks = F.tasks.filter((t) => t.done).length;
  const files = [...(F.changes.added ?? []), ...(F.changes.modified ?? []), ...(F.changes.deleted ?? [])];
  const totalSecs = Object.values(F.per).reduce((a, p) => a + p.secs, 0);
  const wp = s.workerPlan ?? {};
  const wpUsed = ["Claude", "Codex", "Gemini"].filter((k) => wp[k]);
  const workerSetting = wpUsed.reduce((m, k) => m + wp[k], 0) > 1 ? wpUsed.map((k) => `${k} ${wp[k]} 個`).join("、") : "不分身";
  const pmSecs = sections(s.milestone?.text);
  const sec = (k) => String(k);
  let n1 = 0;
  const H1 = (t) => doc.heading(1, t, { num: sec(++n1) });
  let n2 = 0;
  const H2 = (t) => doc.heading(2, t, { num: `${n1}.${++n2}` });
  const resetH2 = () => (n2 = 0);

  // ── 封面 ──
  doc.addPage({ plain: true });
  doc.rect(0, 0, 595.28, 10, { fill: PRINT["accent"] });
  doc.rect(0, 10, 595.28, 3, { fill: PRINT["info"] });
  if (logo) doc.jpegAt(logo, 58, 44, 150);
  doc.rect(58, 140, 6, 90, { fill: PRINT["accent"] });
  // 已結案：封面右上蓋一個紅色印記（只表示狀態；簽核還是要負責人在最後一章簽）
  if (s.status === "closed") {
    const cx = 470, cy = 92, w = 118, h = 60, red = PRINT["danger"];
    doc.rotated(cx, cy, 8, () => {
      doc.rect(cx - w / 2, cy - h / 2, w, h, { stroke: red, lw: 2.2 });
      doc.rect(cx - w / 2 + 4, cy - h / 2 + 4, w - 8, h - 8, { stroke: red, lw: 0.8 });
      doc.text(cx - w / 2, cy + 6, "已結案", { size: 22, bold: true, color: red, align: "center", width: w });
      doc.text(cx - w / 2, cy + 20, `CASE CLOSED · ${issued}`, { size: 6.5, color: red, align: "center", width: w });
    });
  }
  doc.text(76, 168, title, { size: 28, bold: true });
  doc.y = 186;
  const goalLines = doc.wrap(goal, 595.28 - 76 - 58, 14).slice(0, 4);
  goalLines.forEach((l, i) => doc.text(76, 200 + i * 22, l, { size: 14, color: PRINT["fg"] }));
  doc.y = Math.max(300, 220 + goalLines.length * 22);
  doc.facts([
    ["文件編號", docNo],
    ["版本", "1.0（自動產生，待審核）"],
    ["發行日期", issued],
    ["專案狀態", runStatus],
    ["規劃／審查", `${s.lead ?? ""}：${modelText(s.lead)}`],
    ["實作", `${s.coder ?? ""}：${modelText(s.coder)}`],
    ["子代理配置", workerSetting],
    ["任務編號", String(s.runId ?? "")],
  ], { k: "文件資訊", v: "" });
  doc.y = 700;
  doc.callout("本文件由 SoCollab 依照這次任務的紀錄在本機自動產生，沒有上傳任何資料。內容中 AI 的說明屬於 AI 的陳述，正式結案前請由負責人核對並簽核。", { tone: "info", size: 9 });
  doc.text(58, 800, "機密等級：內部使用", { size: 9, color: PRINT["fg-3"] });

  // ── 文件控制 ──
  doc.addPage();
  doc.heading(1, "文件控制", { toc: true });
  doc.heading(2, "版本紀錄", { toc: false });
  doc.table([{ title: "版本", w: 0.7 }, { title: "日期", w: 1.4 }, { title: "撰寫", w: 1.6 }, { title: "說明", w: 2.6 }], [["1.0", issued, "SoCollab（自動產生）", "初版：依任務紀錄產生結案報告"], ["", "", "", ""]]);
  doc.heading(2, "審核與核准", { toc: false });
  doc.table([{ title: "角色", w: 1.3 }, { title: "姓名", w: 1.4 }, { title: "簽名", w: 1.6 }, { title: "日期", w: 1.2 }], [["專案負責人", "", "", ""], ["技術審查", "", "", ""], ["驗收人", "", "", ""]], { size: 9.5 });
  doc.heading(2, "發送對象", { toc: false });
  doc.table([{ title: "對象", w: 2 }, { title: "用途", w: 3 }], [["", ""], ["", ""]]);

  // ── 目錄 ──
  doc.addPage();
  doc.heading(1, "目錄", { toc: false });
  if (toc) {
    for (const o of toc.filter((x) => x.title !== "文件控制")) {
      const size = o.level === 1 ? 10.5 : 9.5;
      const indent = o.level === 1 ? 0 : 18;
      doc.ensure(18);
      doc.text(doc.margin.left + indent, doc.y + size, o.title, { size, bold: o.level === 1 });
      const pg = String(o.page + 1);
      const tw = doc.measure(o.title, size);
      doc.line(doc.margin.left + indent + tw + 6, doc.y + size, doc.margin.left + doc.width - 24, doc.y + size, { color: PRINT["border-strong"], lw: 0.5, dash: [1, 2] });
      doc.text(doc.margin.left, doc.y + size, pg, { size, align: "right", width: doc.width });
      doc.y += o.level === 1 ? 19 : 16;
    }
  } else {
    // 第一次排版：先估目錄的高度
    doc.y += 19 * 40;
  }

  // ── 1 執行摘要 ──
  doc.addPage();
  resetH2();
  H1("執行摘要");
  doc.callout(
    F.final
      ? `本專案已通過 ${s.lead ?? "審查者"} 的驗收${F.approvedTurn ? `（第 ${F.approvedTurn.n} 棒）` : ""}。共進行 ${F.sum.rounds ?? s.round ?? 0} 輪、${F.turns.length} 棒，變更 ${files.length} 個檔案（新增 ${F.add} 行、刪除 ${F.del} 行）。`
      : `本專案目前狀態為「${runStatus}」，尚未通過驗收。共進行 ${F.sum.rounds ?? s.round ?? 0} 輪、${F.turns.length} 棒，未結事項見第 8 章。`,
    { tone: F.final ? "ok" : "warn", title: F.final ? "結論：驗收通過" : "結論：尚未通過驗收" },
  );
  doc.facts([
    ["專案目標", goal],
    ["需求完成度", F.tasks.length ? `${doneTasks}/${F.tasks.length} 項（${Math.round((doneTasks / F.tasks.length) * 100)}%）` : "沒有拆出需求清單"],
    ["驗收", F.final ? "通過" : "未通過"],
    ["AI 實際工作時間", fmtSecs(totalSecs)],
    ["變更檔案", `${files.length} 個（新增 ${F.changes.added?.length ?? 0}、修改 ${F.changes.modified?.length ?? 0}、刪除 ${F.changes.deleted?.length ?? 0}）`],
    ["受保護檔案事件", F.hits.length ? `${F.hits.length} 筆（見第 7 章）` : "無"],
  ], { k: "指標", v: "結果" });
  if (F.tasks.length) doc.progress("需求完成度", doneTasks, F.tasks.length);
  const what = pickSection(pmSecs, /做了什麼|摘要|總結|what.*(done|did|built)|summary/i);
  const feats = listItems(pickSection(pmSecs, /功能|feature/i));
  if (what) {
    H2("成果說明");
    markdownToPdf(doc, what, { maxChars: 3000 });
  }
  if (feats.length) {
    H2("主要功能");
    doc.bullets(feats.slice(0, 30));
  }

  // ── 2 範圍與目標 ──
  doc.addPage();
  resetH2();
  H1("專案範圍與目標");
  H2("目標");
  doc.para(goal);
  H2("依據文件");
  const docNames = { prd: "PRD（產品需求文件）", spec: "規格書（SPEC.md）", project: "專案指示", imported: "匯入的資料（流程圖等）", rules: "協作規則（RULES.md）", handoff: "交接文件" };
  const docs = (s.docs ?? []).filter((d) => docNames[d.key]);
  if (docs.length) doc.table([{ title: "文件", w: 2 }, { title: "大小", w: 1 }, { title: "最後更新", w: 1.6 }], docs.map((d) => [docNames[d.key], `${Math.max(1, Math.round(d.size / 1024))} KB`, fmtDate(d.mtime)]));
  else doc.para("這次任務沒有另外提供 PRD 或規格書，以專案目標為依據。", { color: PRINT["fg-2"] });
  const spec = s.docText?.spec ?? "";
  const specSecs = sections(spec);
  const inScope = pickSection(specSecs, /範圍|要做|功能|in scope|feature/i);
  const outScope = pickSection(specSecs, /不做|排除|不包含|範圍外|out of scope|not (doing|do|included)|won.t/i);
  if (inScope) {
    H2("範圍內");
    doc.bullets(listItems(inScope).slice(0, 25).length ? listItems(inScope).slice(0, 25) : [clip(inline(inScope), 600)]);
  }
  if (outScope) {
    H2("範圍外");
    doc.bullets(listItems(outScope).slice(0, 15).length ? listItems(outScope).slice(0, 15) : [clip(inline(outScope), 400)]);
  }
  const arch = parseArch(spec);
  if (arch) {
    H2("技術架構");
    const NA = "不需要";
    doc.facts([
      ["前後端", arch.split ?? "—"],
      ["前端", arch.front || NA],
      ["後端", arch.back || NA],
      ["資料庫", arch.db || NA],
      ["部署", arch.deploy || NA],
    ].filter(([, v]) => v !== "—"));
    drawFlow(doc, archMermaid(arch, Boolean(doc.tr)), { en: Boolean(doc.tr) });
  }
  H2("工作條件與限制");
  doc.facts([
    ["分工", `${s.lead} 負責規劃與審查，${s.coder} 負責實作${s.lead === s.coder ? "（同一種 AI 兩個分身）" : ""}`],
    ["子代理", workerSetting === "不分身" ? "不分身" : `${workerSetting}，各自用比主代理低一階的模型`],
    ["權限", { full: "全開（不會停下來問；保護機制照常）", workspace: "限工作資料夾", edits: "只能改檔案" }[s.perm] ?? s.perm ?? ""],
    ["最多輪數", String(s.maxRounds ?? "")],
    ["網站檢查", s.checkUrl ? String(s.checkUrl) : "未設定"],
  ]);

  // ── 3 需求追溯表 ──
  doc.addPage();
  resetH2();
  H1("需求追溯表");
  doc.para("每項需求有固定的案號：字母是模組（依功能分，例如 A 畫面、B 後端），數字是模組裡的順序（例如 B03 是 B 模組第 3 項）。規劃、分工、實作回報、審查都用案號對應。下表列出每項需求在哪幾棒被處理、如何驗證、目前狀態。", { size: 9.5, color: PRINT["fg-2"] });
  const grouped = F.modules.length >= 2;
  if (grouped) {
    H2("模組總覽");
    const subOf = (L) => F.workerTurns.reduce((n, t) => n + t.workers.filter((w) => w.mod === L).length, 0);
    doc.table([{ title: "模組", w: 0.6 }, { title: "名稱", w: 2.4 }, { title: "案號", w: 1.2 }, { title: "完成", w: 1 }, { title: "子代理份數", w: 1 }],
      moduleStats(F.tasks, F.modules).map((m) => [{ t: m.letter, bold: true, color: modColor(m.letter) }, m.name, F.tasks.filter((t) => letterOf(t.id) === m.letter).map((t) => t.id).join(" "), { t: `${m.done} / ${m.total}`, color: m.done === m.total ? PRINT["success"] : PRINT["danger"], bold: true }, String(subOf(m.letter) || "—")]), { size: 8.8 });
    H2("每項需求");
  }
  if (F.tasks.length) {
    const lastOk = F.approvedTurn;
    const order = grouped ? [...F.modules.flatMap((m) => F.tasks.filter((t) => letterOf(t.id) === m.letter)), ...F.tasks.filter((t) => !F.modules.some((m) => m.letter === letterOf(t.id)))] : F.tasks;
    const rows = [];
    let cur = null;
    for (const t of order) {
      const L = letterOf(t.id);
      if (grouped && L !== cur) {
        cur = L;
        const m = F.modules.find((x) => x.letter === L);
        rows.push([{ t: L || "—", bold: true, color: modColor(L) }, { t: m ? m.name : "其他", bold: true, color: modColor(L) }, "", "", ""]);
      }
      rows.push(row(t));
    }
    function row(t) {
      const re = new RegExp(`(^|[^A-Za-z0-9])${t.id}([^0-9]|$)`);
      const impl = F.codes.filter((c) => re.test(c.text ?? "") || (c.workers ?? []).some((w) => re.test(w.title ?? "") || (w.ids ?? []).includes(t.id))).map((c) => `#${c.n}`);
      const rev = F.reviews.filter((r) => re.test(r.text ?? "")).map((r) => `#${r.n}`);
      const verify = t.done ? (lastOk ? `審查驗收 #${lastOk.n}${rev.length ? `（提及 ${rev.join("、")}）` : ""}` : rev.length ? `審查 ${rev.join("、")}` : "審查清單勾選") : rev.length ? `審查中 ${rev.join("、")}` : "未驗證";
      return [{ t: t.id, bold: true }, t.text, impl.length ? impl.join("、") : "—", verify, { t: t.done ? "完成" : "未完成", color: t.done ? PRINT["success"] : PRINT["danger"], bold: true }];
    }
    doc.table([{ title: "案號", w: 0.7 }, { title: "需求", w: 3.2 }, { title: "實作（棒次）", w: 1.2 }, { title: "驗證", w: 1.7 }, { title: "狀態", w: 0.8 }], rows, { size: 8.8 });
  } else {
    doc.table([{ title: "案號", w: 0.7 }, { title: "需求", w: 3.2 }, { title: "驗證", w: 1.7 }, { title: "狀態", w: 0.8 }], [[{ t: "A01", bold: true }, goal, F.approvedTurn ? `審查驗收 #${F.approvedTurn.n}` : "未驗證", F.final ? "完成" : "未完成"]], { size: 8.8 });
    doc.para("這次任務沒有拆出需求清單，以整體目標作為單一需求追溯。", { size: 9, color: PRINT["fg-2"] });
  }

  // ── 4 開發過程 ──
  doc.addPage();
  resetH2();
  H1("開發過程與時程");
  H2("每一棒的紀錄");
  doc.table(
    [{ title: "棒", w: 0.45, align: "right" }, { title: "輪", w: 0.45, align: "right" }, { title: "AI", w: 0.9 }, { title: "工作", w: 0.8 }, { title: "結果", w: 0.9 }, { title: "耗時", w: 0.9 }, { title: "變更", w: 0.6, align: "right" }, { title: "說明", w: 3 }],
    F.turns.map((t) => {
      const ch = t.changes ? (t.changes.added?.length ?? 0) + (t.changes.modified?.length ?? 0) + (t.changes.deleted?.length ?? 0) : 0;
      const note = t.role === "review" ? (t.approved ? "通過驗收" : clip(String(t.text ?? "").split("\n").find((l) => l.trim()) ?? "", 70)) : t.workers?.length ? `分成 ${t.workers.length} 份同時做（${[...new Set(t.workers.map((w) => w.agent ?? t.agent))].join("＋")}）` : clip(String(t.error ?? (t.text ?? "")).split("\n").find((l) => l.trim()) ?? "", 70);
      return [String(t.n), String(t.round ?? ""), t.agent, ROLE[t.role] ?? t.role, { t: STATUS[t.status] ?? t.status, color: t.status === "ok" ? PRINT["success"] : PRINT["danger"] }, fmtSecs(t.secs), String(ch), inline(note)];
    }),
    { size: 8.2 },
  );
  H2("工作量分布");
  doc.barChart("各 AI 的工作棒數", Object.entries(F.per).map(([k, v]) => ({ label: k, value: v.turns, color: k === "Claude" ? PRINT["claude"] : k === "Gemini" ? PRINT["gemini"] : PRINT["info"], note: `${v.turns} 棒，${fmtSecs(v.secs)}` })));
  const lineGroups = F.turns.filter((t) => t.diffStats).map((t) => {
    let a = 0, d = 0;
    for (const x of Object.values(t.diffStats)) {
      a += x.add || 0;
      d += x.del || 0;
    }
    return { label: `#${t.n}`, parts: [{ value: a, color: PRINT["success"] }, { value: d, color: PRINT["danger"] }] };
  });
  if (lineGroups.length) doc.columnChart("每一棒改了幾行", lineGroups, [{ label: "新增", color: PRINT["success"] }, { label: "刪除", color: PRINT["danger"] }]);
  if (F.workerTurns.length) {
    H2("子代理分工");
    doc.para("每一份都有標籤：模組（字母）、角色（前端、後端、測試…）、負責的案號；有依賴的分批做，等前面的做完、合併回正本才開始。", { size: 9, color: PRINT["fg-2"] });
    const tagOf = (w) => [w.mod, w.role ? roleName(w.role, Boolean(doc.tr)) : "", (w.ids ?? []).join(" ")].filter(Boolean).join(" · ") + (w.wave > 1 ? `（第 ${w.wave} 批${w.deps?.length ? `，等 ${w.deps.map((d) => "#" + d).join(" ")}` : ""}）` : "");
    doc.table([{ title: "棒", w: 0.45 }, { title: "份", w: 0.4 }, { title: "標籤", w: 1.6 }, { title: "AI／模型", w: 1.3 }, { title: "子任務", w: 2.4 }, { title: "結果", w: 0.7 }], F.workerTurns.flatMap((t) => t.workers.map((w) => [`#${t.n}`, String(w.i), { t: tagOf(w) || "—", color: w.mod ? modColor(w.mod) : undefined, bold: Boolean(w.mod) }, `${w.agent ?? t.agent}${w.main ? "（本人）" : ""}${w.model ? `／${w.model}` : ""}`, w.title + (w.put?.length ? `（放回 ${w.put.length} 個檔案${w.outside?.length ? `，${w.outside.length} 個超出負責範圍` : ""}）` : ""), STATUS[w.status] ?? w.status])), { size: 8.3 });
  }
  const events = (s.ops ?? []).filter((o) => /quota|switch|model|pause|stop|approval/i.test(o.kind ?? ""));
  if (events.length) {
    H2("過程中的重要事件");
    doc.table([{ title: "時間", w: 1.3 }, { title: "棒", w: 0.5 }, { title: "事件", w: 4 }], events.slice(-30).map((o) => [fmtDate(o.at), o.n ? `#${o.n}` : "", inline(o.text)]), { size: 8.5 });
  }

  // ── 5 交付內容與變更 ──
  doc.addPage();
  resetH2();
  H1("交付內容與變更");
  H2("檔案清單");
  if (files.length) {
    const kind = (p) => (F.changes.added?.includes(p) ? "新增" : F.changes.deleted?.includes(p) ? "刪除" : "修改");
    doc.table([{ title: "檔案", w: 3.6 }, { title: "變更", w: 0.7 }, { title: "+行", w: 0.6, align: "right" }, { title: "−行", w: 0.6, align: "right" }], files.slice(0, 200).map((p) => [p, kind(p), String(F.stats[p]?.add ?? ""), String(F.stats[p]?.del ?? "")]), { size: 8.6 });
    if (files.length > 200) doc.para(`（另有 ${files.length - 200} 個檔案，完整清單見 HTML 報告）`, { size: 9, color: PRINT["fg-2"] });
  } else doc.para("這次任務沒有改動工作資料夾裡的檔案。");
  const plan = F.turns.find((t) => t.role === "plan" && t.text);
  if (plan) {
    H2("設計與規劃摘要");
    doc.para(`以下摘自第 ${plan.n} 棒 ${plan.agent} 的規劃（AI 的陳述）：`, { size: 9, color: PRINT["fg-2"] });
    markdownToPdf(doc, String(plan.text).replace(/```subtasks[\s\S]*?```/g, ""), { maxChars: 3500 });
  }
  const howTo = pickSection(pmSecs, /怎麼試|使用方式|操作|how to|try it|usage/i);
  if (howTo) {
    H2("使用方式");
    markdownToPdf(doc, howTo, { maxChars: 2500 });
  }

  // ── 6 測試與驗證 ──
  doc.addPage();
  resetH2();
  H1("測試與驗證結果");
  H2("審查紀錄");
  if (F.reviews.length) {
    doc.table([{ title: "棒", w: 0.5 }, { title: "輪", w: 0.5 }, { title: "審查者", w: 0.9 }, { title: "結論", w: 0.9 }, { title: "審查意見（節錄）", w: 4 }], F.reviews.map((r) => [`#${r.n}`, String(r.round ?? ""), r.agent, { t: r.approved ? "通過" : "要修正", color: r.approved ? PRINT["success"] : PRINT["warning"], bold: true }, inline(clip(String(r.text ?? "").replace(/\n+/g, " "), 220))]), { size: 8.5 });
  } else doc.para("沒有審查紀錄。");
  H2("網站／頁面檢查");
  if (F.sites.length) {
    doc.table([{ title: "棒", w: 0.5 }, { title: "網址", w: 2.4 }, { title: "狀態碼", w: 0.7 }, { title: "載入", w: 0.7 }, { title: "JS 錯誤", w: 0.7 }, { title: "主控台錯誤", w: 0.8 }, { title: "載入失敗", w: 0.8 }], F.sites.map((t) => [`#${t.n}`, String(t.site.url ?? ""), String(t.site.status ?? "—"), t.site.loadMs != null ? `${t.site.loadMs} ms` : "—", String(t.site.pageErrors?.length ?? 0), String(t.site.consoleErrors?.length ?? 0), String(t.site.badRequests?.length ?? 0)]), { size: 8.5 });
    const last = F.sites.at(-1);
    const img = last.site.shot ? s.shots?.[last.site.shot] : null;
    if (img) {
      doc.para(`第 ${last.n} 棒之後的畫面截圖：`, { size: 9, color: PRINT["fg-2"] });
      const b64 = String(img).replace(/^data:image\/jpeg;base64,/, "");
      doc.jpeg(Buffer.from(b64, "base64"), doc.width * 0.8, { maxH: 280 });
    }
  } else doc.para("這次沒有設定網站檢查（可以用 --check-url 在每次實作後自動打開頁面檢查）。", { size: 9.5, color: PRINT["fg-2"] });
  H2("驗收結論");
  doc.callout(F.final ? `${s.lead} 於第 ${F.approvedTurn?.n ?? "?"} 棒確認符合驗收標準。` : "尚未取得審查者的驗收通過。", { tone: F.final ? "ok" : "warn" });

  // ── 7 資訊安全 ──
  doc.addPage();
  resetH2();
  H1("資訊安全");
  doc.bullets([
    "所有工作都在本機的工作資料夾進行；報告在本機產生，沒有上傳。",
    "內建金鑰保護：.env、私鑰、憑證等金鑰類檔案被改動時會先停下來；檔案內容裡像金鑰的字串會被掃描。",
    "交給 AI 的工單、AI 的回覆、文件和報告裡像金鑰的內容都會遮蔽（只留頭尾幾個字）。",
    "登入資訊由各 AI 自己的 CLI 保管，本工具不讀取也不保存密碼或金鑰。",
  ]);
  H2("受保護檔案與金鑰掃描");
  if (F.hits.length) {
    doc.table([{ title: "棒", w: 0.5 }, { title: "檔案", w: 2.6 }, { title: "原因", w: 3 }], F.hits.map((h) => [`#${h.n}`, h.path, inline(h.why ?? "")]), { size: 8.6 });
  } else doc.callout("這次任務沒有動到受保護的檔案，也沒有在變更的檔案裡掃到像金鑰的內容。", { tone: "ok" });

  // ── 8 風險與未結事項 ──
  doc.addPage();
  resetH2();
  H1("風險與未結事項");
  const open = F.tasks.filter((t) => !t.done);
  const limits = listItems(pickSection(pmSecs, /限制|風險|注意|limit|risk|caveat/i));
  const riskRows = [
    ...open.map((t) => [t.id, `需求未完成：${t.text}`, "中", "排入下一輪，或與需求方確認是否延後"]),
    ...F.failed.map((t) => [`#${t.n}`, `${t.agent} ${ROLE[t.role] ?? t.role}${STATUS[t.status] ?? t.status}：${clip(String(t.error ?? "").split("\n")[0], 80)}`, t.status === "quota" ? "中" : "低", t.status === "quota" ? "額度恢復後重跑，或換另一位 AI" : "已由後續棒次處理，請確認"]),
    ...F.conflicts.map((c) => [`#${c.n}`, `子代理修改同一檔案：${c.path}（採用 ${c.kept ?? "-"} 號，未採用 ${c.dropped} 號）`, "中", "請檢查該檔案是否遺漏未採用的修改"]),
    ...F.sites.filter((t) => (t.site.pageErrors?.length ?? 0) + (t.site.consoleErrors?.length ?? 0) > 0).slice(-1).map((t) => [`#${t.n}`, `頁面仍有錯誤：JS ${t.site.pageErrors?.length ?? 0}、主控台 ${t.site.consoleErrors?.length ?? 0}`, "中", "請修正或確認可接受"]),
    ...limits.map((l, k) => [`L${String(k + 1).padStart(2, "0")}`, `已知限制：${l}`, "低", "列入後續規劃"]),
  ];
  if (!F.final) riskRows.unshift(["—", "尚未通過驗收", "高", "完成修正並重新審查後再結案"]);
  if (riskRows.length) doc.table([{ title: "編號", w: 0.7 }, { title: "說明", w: 3.6 }, { title: "影響", w: 0.6 }, { title: "處理建議", w: 2 }], riskRows, { size: 8.6 });
  else doc.callout("沒有未結事項。", { tone: "ok" });

  // ── 9 資源使用 ──
  resetH2();
  H1("資源使用");
  doc.table([{ title: "AI", w: 1 }, { title: "主代理模型", w: 1.6 }, { title: "子代理模型", w: 1.6 }, { title: "棒數", w: 0.6, align: "right" }, { title: "工作時間", w: 1.2 }, { title: "子代理次數", w: 0.9, align: "right" }],
    ["Claude", "Codex", "Gemini"].filter((k) => k !== "Gemini" || F.per[k] || F.workerAgents[k] || s.lead === k || s.coder === k).map((k) => [k, models[k]?.lead || "CLI 預設", models[k]?.sub || "—", String(F.per[k]?.turns ?? 0), fmtSecs(F.per[k]?.secs ?? 0), String(F.workerAgents[k] ?? 0)]), { size: 9 });
  doc.para("用量和費用由各 AI 帳號自己計算，本工具拿不到，請到各家的帳號頁面查看。", { size: 9, color: PRINT["fg-2"] });

  // ── 10 後續建議 ──
  resetH2();
  H1("後續建議");
  const next = listItems(pickSection(pmSecs, /下一步|建議|後續|next|recommend/i));
  const nexts = [...open.map((t) => `完成 ${t.id}：${t.text}`), ...next];
  doc.bullets(nexts.length ? nexts.slice(0, 25) : ["目前沒有待辦。之後要加功能，可以在同一個資料夾用「繼續做」接著開發，需求會沿用並新增案號。"]);

  // ── 11 結案與簽核 ──
  doc.addPage();
  resetH2();
  H1("結案與簽核");
  doc.para(F.final ? "本專案已完成規劃、實作與審查，並通過驗收。請負責人核對本報告後勾選結案意見並簽核。" : "本專案尚未通過驗收。若要在此階段結案，請在下方註明原因與後續處理方式。");
  doc.space(4);
  doc.checkbox("同意結案", false);
  doc.checkbox("有條件結案（條件：＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿）", false);
  doc.checkbox("不同意結案，需要修正", false);
  doc.space(10);
  doc.para("備註：", { size: 10, bold: true });
  for (let k = 0; k < 3; k++) {
    doc.line(doc.margin.left, doc.y + 18, doc.margin.left + doc.width, doc.y + 18, { color: PRINT["border-strong"], lw: 0.5 });
    doc.y += 24;
  }
  doc.space(16);
  doc.signatures(["專案負責人", "技術審查", "驗收人"]);

  // ── 附錄 ──
  const prd = s.docText?.prd ?? "";
  if (spec) {
    doc.addPage();
    resetH2();
    doc.heading(1, "附錄 A　規格書", { toc: true });
    markdownToPdf(doc, spec, { maxChars: 20000 });
  }
  if (prd) {
    doc.addPage();
    doc.heading(1, `附錄 ${spec ? "B" : "A"}　PRD（產品需求文件）`, { toc: true });
    markdownToPdf(doc, prd, { maxChars: 15000 });
  }
  doc.addPage();
  doc.heading(1, `附錄 ${["A", "B", "C"][Number(Boolean(spec)) + Number(Boolean(prd))]}　名詞說明`, { toc: true });
  doc.table([{ title: "名詞", w: 1 }, { title: "說明", w: 4 }], [
    ["棒", "一位 AI 做完一段工作（規劃、實作或審查）就是一棒。"],
    ["輪", "一次「實作 → 審查」算一輪。"],
    ["案號", "每項需求固定的編號（例如 A01），新增的往後編，不會重新編號。"],
    ["子代理", "實作時把工作拆給幾個小分身同時做，各自在資料夾副本裡做完再合併；模型比主代理低一階。"],
    ["驗收", "審查者確認成果符合驗收標準，回覆 APPROVED。"],
    ["受保護檔案", "金鑰、設定等重要檔案；AI 動到時會先停下來請你決定。"],
  ], { size: 9 });
}
