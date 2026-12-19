import { PRINT } from "./tokens.mjs";
// ── 自動架構圖 ───────────────────────────────────────────────
// 規格書的「## 技術架構」一節（前後端、前端、後端、資料庫、部署各一行）
// → 一張 Mermaid 流程圖，放進規格書的「## 架構圖」。
// 也提供一個小小的 Mermaid flowchart 解析和排版，讓 PDF 結案報告能把圖畫出來。

const MARK = "%% socollab:arch";

const KEYS = [
  ["split", /^(前後端(分離)?|架構型態|front[\s-]*end\s*\/\s*back[\s-]*end|split|architecture style)/i],
  ["front", /^(前端(框架)?|front[\s-]*end( framework)?|ui|client)/i],
  ["back", /^(後端(語言|框架|語言和框架)?|back[\s-]*end( language| framework)?|server|api)/i],
  ["db", /^(資料庫|database|db|storage)/i],
  ["deploy", /^(部署(方式)?|deploy(ment)?|hosting)/i],
];

/** 找出規格書裡「技術架構」那一節的內容 */
export function archSection(md) {
  const lines = String(md ?? "").split("\n");
  const at = lines.findIndex((l) => /^#{2,3}\s*(技術架構|technical architecture|architecture)\s*$/i.test(l.trim()));
  if (at < 0) return null;
  const body = [];
  for (let i = at + 1; i < lines.length && !/^#{1,3}\s/.test(lines[i]); i++) body.push(lines[i]);
  return { start: at, end: at + body.length, body };
}

const NOT_NEEDED = /^(不需要|不用|沒有|無|n\/a|none|not needed|no\b|skip)/i;

/** 從「技術架構」一節讀出每一項的選擇（拿掉括號裡的理由） */
export function parseArch(md) {
  const sec = archSection(md);
  if (!sec) return null;
  const out = {};
  for (const raw of sec.body) {
    const m = /^\s*[-*+]\s*(?:\*\*)?([^:：*]+?)(?:\*\*)?\s*[:：]\s*(.+)$/.exec(raw);
    if (!m) continue;
    const key = KEYS.find(([, re]) => re.test(m[1].trim()))?.[0];
    if (!key || out[key] != null) continue;
    let v = m[2].replace(/\*\*/g, "").trim();
    const none = NOT_NEEDED.test(v);
    v = v.replace(/[（(][^）)]*[）)]/g, "").split(/[，,；;。]|\s[-–—]\s/)[0].trim();
    out[key] = none ? "" : v.slice(0, 40);
  }
  return Object.keys(out).length >= 2 ? out : null;
}

const q = (s) => String(s).replace(/["[\]{}()|<>]/g, " ").replace(/\s+/g, " ").trim();

/** 把架構選擇變成 Mermaid flowchart */
export function archMermaid(a, en = false) {
  if (!a) return "";
  const T = en
    ? { user: "User", front: "Front end", back: "Back end", db: "Database", deploy: "Deployed on", fs: "Full stack" }
    : { user: "使用者", front: "前端", back: "後端", db: "資料庫", deploy: "部署", fs: "全端" };
  const C = en ? ": " : "：";
  const fullStack = a.split && /(全端|full[\s-]*stack|同一個|monolith|single)/i.test(a.split);
  const lines = ["flowchart LR", `  ${MARK}`, `  U([${T.user}])`];
  let last = "U";
  if (a.front && a.back && fullStack) {
    lines.push(`  F[${T.fs}${C}${q(a.front)} + ${q(a.back)}]`, `  ${last} --> F`);
    last = "F";
  } else {
    if (a.front) {
      lines.push(`  F[${T.front}${C}${q(a.front)}]`, `  ${last} --> F`);
      last = "F";
    }
    if (a.back) {
      lines.push(`  B[${T.back}${C}${q(a.back)}]`, `  ${last} -->|API| B`);
      last = "B";
    }
  }
  if (a.db) lines.push(`  D[(${T.db}${C}${q(a.db)})]`, `  ${last} --> D`);
  if (a.deploy) lines.push(`  P{{${T.deploy}${C}${q(a.deploy)}}}`, `  ${last === "U" ? "U" : last} -.- P`);
  return lines.join("\n");
}

/** 在規格書的「技術架構」後面放（或更新）「架構圖」；沒有技術架構就原樣回傳 */
export function withArchDiagram(md, en = /^#{2,3}\s*technical architecture/im.test(String(md ?? ""))) {
  const src = String(md ?? "");
  const a = parseArch(src);
  if (!a) return src;
  const head = en ? "## Architecture diagram" : "## 架構圖";
  const note = en ? "Drawn automatically from the technical architecture above." : "依上面的技術架構自動畫出來的。";
  const block = `${head}\n\n${note}\n\n\`\`\`mermaid\n${archMermaid(a, en)}\n\`\`\``;
  // 已經有自動畫的圖：換掉
  const re = /#{2,3}\s*(架構圖|Architecture diagram)\s*\n(?:[^\n]*\n)*?```mermaid\n[^`]*?%% socollab:arch[\s\S]*?```/i;
  if (re.test(src)) return src.replace(re, block);
  const lines = src.split("\n");
  const sec = archSection(src);
  lines.splice(sec.end + 1, 0, "", block, "");
  return lines.join("\n").replace(/\n{4,}/g, "\n\n\n");
}

// ── 給 PDF 用的小型 flowchart 解析和排版 ──
const SHAPES = [["([", "])", "round"], ["[(", ")]", "db"], ["{{", "}}", "hex"], ["((", "))", "round"], ["[", "]", "rect"], ["(", ")", "round"], ["{", "}", "diamond"]];

export function parseFlow(code) {
  const lines = String(code ?? "").split(/\n|;/).map((l) => l.replace(/%%.*$/, "").trim()).filter(Boolean);
  const head = /^(flowchart|graph)\s*(TD|TB|LR|RL|BT)?\s*$/i.exec(lines[0] || "");
  if (!head) return null;
  const nodes = new Map();
  const edges = [];
  const node = (tok) => {
    const m = /^([\w\u4e00-\u9fff.-]+)\s*(.*)$/.exec(tok.trim().replace(/:::\w+$/, ""));
    if (!m) return null;
    let label = null, shape = "rect";
    const rest = m[2].trim();
    for (const [a, b, sh] of SHAPES) {
      if (rest.startsWith(a) && rest.endsWith(b) && rest.length >= a.length + b.length) {
        label = rest.slice(a.length, rest.length - b.length).replace(/^"|"$/g, "").replace(/<br\s*\/?>/gi, " ").trim();
        shape = sh;
        break;
      }
    }
    if (!nodes.has(m[1])) nodes.set(m[1], { id: m[1], label: label ?? m[1], shape });
    else if (label != null) Object.assign(nodes.get(m[1]), { label, shape });
    return m[1];
  };
  const ARROW = /\s*(-->|-\.->|-\.-|---|==>)\s*(\|[^|]*\|)?\s*/;
  for (const raw of lines.slice(1)) {
    if (/^(subgraph|end$|classDef|class\s|style\s|linkStyle|click\s|direction\s)/i.test(raw)) continue;
    let rest = raw, prev = null, guard = 0;
    while (rest && guard++ < 30) {
      const m = ARROW.exec(rest);
      const id = node(m ? rest.slice(0, m.index) : rest);
      if (prev && id) edges.push({ a: prev.id, b: id, label: prev.label, dot: prev.dot });
      if (!m) break;
      prev = { id, label: m[2] ? m[2].slice(1, -1).trim() : "", dot: m[1].includes(".") };
      rest = rest.slice(m.index + m[0].length);
    }
  }
  if (!nodes.size || nodes.size > 24) return null;
  const rank = new Map([...nodes.keys()].map((k) => [k, 0]));
  for (let i = 0; i < nodes.size; i++) for (const e of edges) if (e.a !== e.b && rank.get(e.b) <= rank.get(e.a) && !e.dot) rank.set(e.b, rank.get(e.a) + 1);
  for (const e of edges) if (e.dot && rank.get(e.b) === 0 && e.a !== e.b) rank.set(e.b, rank.get(e.a));
  return { dir: (head[2] || "TD").toUpperCase(), nodes: [...nodes.values()], edges, rank };
}

/** 在 PDF 目前的位置畫出 flowchart；畫不出來回傳 false */
export function drawFlow(doc, code, { en = false } = {}) {
  const f = parseFlow(code);
  if (!f) return false;
  const cols = new Map();
  for (const n of f.nodes) {
    const r = f.rank.get(n.id);
    if (!cols.has(r)) cols.set(r, []);
    cols.get(r).push(n);
  }
  const ranks = [...cols.keys()].sort((a, b) => a - b);
  const width = doc.width ?? 480;
  const x0 = doc.margin?.left ?? 56;
  const gap = 22;
  const bw = Math.min(150, (width - gap * (ranks.length - 1)) / Math.max(1, ranks.length));
  const size = bw < 95 ? 7.6 : 8.6;
  const boxH = (n) => Math.max(30, doc.wrap(n.label, bw - 12, size).length * size * 1.35 + 14);
  const colH = (c) => c.reduce((h, n) => h + boxH(n) + 12, -12);
  const totalH = Math.max(...ranks.map((r) => colH(cols.get(r)))) + 26;
  doc.ensure(totalH + 10);
  const top = doc.y + 6;
  const pos = new Map();
  ranks.forEach((r, i) => {
    const c = cols.get(r);
    let y = top + (totalH - 26 - colH(c)) / 2;
    for (const n of c) {
      const h = boxH(n);
      pos.set(n.id, { x: x0 + i * (bw + gap), y, w: bw, h });
      y += h + 12;
    }
  });
  const FILL = { round: PRINT["surface-2"], db: PRINT["surface-2"], hex: PRINT["surface-2"], rect: PRINT["surface-2"], diamond: PRINT["surface-2"] };
  const STROKE = { round: PRINT["accent"], db: PRINT["success"], hex: PRINT["claude"], rect: PRINT["gemini"], diamond: PRINT["danger"] };
  for (const e of f.edges) {
    const a = pos.get(e.a), b = pos.get(e.b);
    if (!a || !b) continue;
    const sameCol = Math.abs(a.x - b.x) < 1;
    const x1 = sameCol ? a.x + a.w / 2 : a.x + a.w, y1 = sameCol ? a.y + a.h : a.y + a.h / 2;
    const x2 = sameCol ? b.x + b.w / 2 : b.x, y2 = sameCol ? b.y : b.y + b.h / 2;
    doc.line(x1, y1, x2, y2, { color: PRINT["gemini"], lw: 0.9, dash: e.dot ? [2, 2] : null });
    if (!e.dot) {
      const ang = Math.atan2(y2 - y1, x2 - x1), L = 5;
      doc.line(x2, y2, x2 - L * Math.cos(ang - 0.45), y2 - L * Math.sin(ang - 0.45), { color: PRINT["gemini"], lw: 0.9 });
      doc.line(x2, y2, x2 - L * Math.cos(ang + 0.45), y2 - L * Math.sin(ang + 0.45), { color: PRINT["gemini"], lw: 0.9 });
    }
    if (e.label) doc.text((x1 + x2) / 2 - 20, (y1 + y2) / 2 - 3, e.label, { size: 7, color: PRINT["gemini"], align: "center", width: 40 });
  }
  for (const n of f.nodes) {
    const p = pos.get(n.id);
    doc.rect(p.x, p.y, p.w, p.h, { fill: FILL[n.shape] ?? FILL.rect, stroke: STROKE[n.shape] ?? STROKE.rect, lw: 0.9 });
    if (n.shape === "db") doc.line(p.x, p.y + 5, p.x + p.w, p.y + 5, { color: STROKE.db, lw: 0.6 });
    const ls = doc.wrap(n.label, p.w - 12, size);
    let ty = p.y + (p.h - ls.length * size * 1.35) / 2 + size;
    for (const l of ls) {
      doc.text(p.x + 6, ty, l, { size, color: PRINT["fg"], align: "center", width: p.w - 12 });
      ty += size * 1.35;
    }
  }
  doc.y = top + totalH;
  doc.text(x0, doc.y - 8, en ? "Architecture diagram (from the spec)" : "架構圖（依規格書自動畫出）", { size: 7.5, color: PRINT["gemini"] });
  doc.space?.(6);
  return true;
}

