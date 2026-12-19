// 小型 PDF 產生器：不用任何套件，在本機把報告排成 A4 的 PDF。
//   - 中文字型嵌入（用 ttf.mjs 從你電腦的字型取用到的字）
//   - 自動換行（中文可以在任何字之間斷，英文單字不拆）、避頭點（。，、）不會出現在行首）
//   - 標題、段落、條列、表格（跨頁會重複表頭）、提示框、長條圖、JPEG 圖片
//   - 頁首頁尾、「第 X 頁／共 Y 頁」、書籤（左側目錄）、文件資訊
// 座標：程式裡的 y 由上往下算（比較好排版），寫進 PDF 時再換成由下往上。

import { PRINT } from "./tokens.mjs";
import { deflateSync } from "node:zlib";

export const A4 = { w: 595.28, h: 841.89 };
const NO_LINE_START = new Set([..."。，、；：？！）」』】〉》,.;:?!)]}%·…—～"]);
const NO_LINE_END = new Set([..."（「『【〈《([{"]);
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}]/gu;

const hex = (c) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(c || "");
  if (!m) return [0, 0, 0];
  const n = parseInt(m[1], 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const f2 = (n) => (Math.round(n * 100) / 100).toString();
const rgb = (c) => hex(c).map(f2).join(" ");

export class PdfDoc {
  /** fonts：一個字型或字型陣列（第一個是主要字型，後面的補缺字） */
  constructor(fonts, opts = {}) {
    this.fonts = (Array.isArray(fonts) ? fonts : [fonts]).filter((f) => f && !f.missing);
    this.font = this.fonts[0];
    this.usedBy = this.fonts.map(() => new Map()); // 每個字型：gid → unicode
    this.pages = [];
    this.images = [];
    this.outline = [];
    this.margin = { top: 78, bottom: 70, left: 58, right: 58, ...(opts.margin ?? {}) };
    this.width = A4.w - this.margin.left - this.margin.right;
    this.page = null;
    this.y = 0;
    this.info = opts.info ?? {};
    this.tr = typeof opts.tr === "function" ? opts.tr : null; // 換語言用（英文版報告）
    this.onText = typeof opts.onText === "function" ? opts.onText : null; // 測試用：收集寫進 PDF 的字
  }

  // ── 基本 ──
  addPage(opts = {}) {
    this.page = { ops: [], plain: Boolean(opts.plain), links: [] };
    this.pages.push(this.page);
    this.y = this.margin.top;
    return this.page;
  }
  get bottom() {
    return A4.h - this.margin.bottom;
  }
  /** 剩下的空間不夠 h 就換頁；回傳有沒有換頁 */
  ensure(h) {
    if (!this.page || this.y + h > this.bottom) {
      this.addPage();
      return true;
    }
    return false;
  }
  clean(s) {
    const out = String(this.tr ? this.tr(String(s ?? "")) : s ?? "").replace(EMOJI, "").replace(/\t/g, "  ").replace(/\r/g, "");
    if (this.onText && out.trim()) this.onText(out);
    return out;
  }
  glyphs(s) {
    const out = [];
    for (const ch of this.clean(s)) {
      const cp = ch.codePointAt(0);
      if (cp < 32) continue;
      let u = cp;
      let fi = this.fonts.findIndex((f) => f.gid(cp));
      if (fi < 0) {
        const alt = { 0x2714: "V", 0x2713: "V", 0x2716: "X", 0x2718: "X", 0x2192: "->", 0x2190: "<-", 0x25a0: "■", 0x2022: "·" }[cp];
        if (alt) {
          for (const a of alt) out.push(...this.glyphs(a));
          continue;
        }
        fi = 0;
        u = 0x3f;
      }
      const f = this.fonts[fi];
      const g = f.gid(u);
      out.push({ g, u, f: fi, w: (f.adv(g) * 1000) / f.upm });
    }
    return out;
  }
  measure(s, size) {
    let w = 0;
    for (const x of this.glyphs(s)) w += x.w;
    return (w * size) / 1000;
  }
  /** 把一段文字切成多行（不含換行字元的處理由呼叫的人做） */
  wrapLine(s, width, size) {
    const gl = this.glyphs(s);
    if (!gl.length) return [""];
    const scale = size / 1000;
    const lines = [];
    let start = 0, w = 0, lastBreak = -1;
    const chars = gl.map((x) => String.fromCodePoint(x.u));
    const isWordChar = (c) => /[A-Za-z0-9_\-./:@#%&+=~'"]/.test(c);
    for (let i = 0; i < gl.length; i++) {
      const cw = gl[i].w * scale;
      // 可以斷的位置：空白之後、中文字前後
      if (i > start && (chars[i - 1] === " " || !isWordChar(chars[i]) || !isWordChar(chars[i - 1]))) {
        if (!NO_LINE_START.has(chars[i]) && !NO_LINE_END.has(chars[i - 1])) lastBreak = i;
      }
      if (w + cw > width && i > start) {
        let cut = lastBreak > start ? lastBreak : i;
        // 避頭點：如果切點的字是標點，往前借一個字（真的沒辦法就讓標點超出一點點）
        if (cut === i && NO_LINE_START.has(chars[i]) && i - 1 > start) cut = i - 1;
        lines.push(chars.slice(start, cut).join("").replace(/\s+$/, ""));
        start = cut;
        while (start < gl.length && chars[start] === " ") start++;
        w = 0;
        for (let k = start; k <= i; k++) w += gl[k].w * scale;
        lastBreak = -1;
        if (start > i) w = 0;
        continue;
      }
      w += cw;
    }
    if (start < gl.length) lines.push(chars.slice(start).join(""));
    return lines.length ? lines : [""];
  }
  wrap(s, width, size) {
    return this.clean(s).split("\n").flatMap((l) => this.wrapLine(l, width, size));
  }
  /** 在 (x, y) 寫一行字，y 是基線（由上往下算） */
  text(x, y, s, { size = 10.5, color = PRINT["fg"], bold = false, align = "left", width = 0 } = {}) {
    const gl = this.glyphs(s);
    if (!gl.length) return;
    let tw = 0;
    for (const g of gl) {
      tw += g.w;
      if (!this.usedBy[g.f].has(g.g)) this.usedBy[g.f].set(g.g, g.u);
    }
    tw = (tw * size) / 1000;
    const dx = align === "right" ? width - tw : align === "center" ? (width - tw) / 2 : 0;
    // 依字型切成幾段（主要字型缺的字用後備字型）
    let runs = "";
    for (let i = 0; i < gl.length; ) {
      let j = i;
      while (j < gl.length && gl[j].f === gl[i].f) j++;
      runs += `/F${gl[i].f + 1} ${f2(size)} Tf <${gl.slice(i, j).map((g) => g.g.toString(16).padStart(4, "0")).join("")}> Tj `;
      i = j;
    }
    const mode = bold ? `2 Tr ${f2(size * 0.035)} w ${rgb(color)} RG` : "0 Tr";
    this.page.ops.push(`BT ${mode} ${rgb(color)} rg ${f2(x + dx)} ${f2(A4.h - y)} Td ${runs}ET`);
  }
  rect(x, y, w, h, { fill = null, stroke = null, lw = 0.6 } = {}) {
    const p = `${f2(x)} ${f2(A4.h - y - h)} ${f2(w)} ${f2(h)} re`;
    if (fill && stroke) this.page.ops.push(`${rgb(fill)} rg ${rgb(stroke)} RG ${f2(lw)} w ${p} B`);
    else if (fill) this.page.ops.push(`${rgb(fill)} rg ${p} f`);
    else if (stroke) this.page.ops.push(`${rgb(stroke)} RG ${f2(lw)} w ${p} S`);
  }
  /** 以 (cx, cy) 為中心轉 deg 度（逆時針）畫 fn 裡的東西：結案印記用 */
  rotated(cx, cy, deg, fn) {
    const r = (deg * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r), X = cx, Y = A4.h - cy;
    this.page.ops.push(`q 1 0 0 1 ${f2(X)} ${f2(Y)} cm ${f2(c)} ${f2(sn)} ${f2(-sn)} ${f2(c)} 0 0 cm 1 0 0 1 ${f2(-X)} ${f2(-Y)} cm`);
    try { fn(); } finally { this.page.ops.push("Q"); }
  }
  line(x1, y1, x2, y2, { color = PRINT["border-strong"], lw = 0.6, dash = null } = {}) {
    this.page.ops.push(`${rgb(color)} RG ${f2(lw)} w ${dash ? `[${dash.join(" ")}] 0 d` : "[] 0 d"} ${f2(x1)} ${f2(A4.h - y1)} m ${f2(x2)} ${f2(A4.h - y2)} l S [] 0 d`);
  }
  /** 在指定位置放一張 JPEG（不移動游標，不加框）：封面 logo 用 */
  jpegAt(buf, x, y, w) {
    const dim = jpegSize(buf);
    if (!dim) return 0;
    const h = (w * dim.h) / dim.w;
    const name = `Im${this.images.length + 1}`;
    this.images.push({ name, buf, ...dim });
    this.page.ops.push(`q ${f2(w)} 0 0 ${f2(h)} ${f2(x)} ${f2(A4.h - y - h)} cm /${name} Do Q`);
    return h;
  }
  /** 放一張 JPEG（Buffer）：寬度 w，高度照比例 */
  jpeg(buf, w, { maxH = 300 } = {}) {
    const dim = jpegSize(buf);
    if (!dim) return false;
    let h = (w * dim.h) / dim.w;
    if (h > maxH) {
      w = (w * maxH) / h;
      h = maxH;
    }
    this.ensure(h + 8);
    const name = `Im${this.images.length + 1}`;
    this.images.push({ name, buf, ...dim });
    this.page.ops.push(`q ${f2(w)} 0 0 ${f2(h)} ${f2(this.margin.left)} ${f2(A4.h - this.y - h)} cm /${name} Do Q`);
    this.rect(this.margin.left, this.y, w, h, { stroke: PRINT["border-strong"], lw: 0.5 });
    this.y += h + 8;
    return true;
  }

  // ── 排版用的區塊 ──
  space(h) {
    this.y += h;
  }
  /** 段落 */
  para(s, { size = 10.5, color = PRINT["fg"], bold = false, indent = 0, lead = 1.62, after = 6, align = "left" } = {}) {
    const lines = this.wrap(s, this.width - indent, size);
    const lh = size * lead;
    for (const l of lines) {
      this.ensure(lh);
      this.text(this.margin.left + indent, this.y + size, l, { size, color, bold, align, width: this.width - indent });
      this.y += lh;
    }
    this.y += after;
  }
  /** 標題：level 1 換新段、有色條；會加進書籤和目錄 */
  heading(level, s, { num = "", toc = true } = {}) {
    const size = level === 1 ? 16 : level === 2 ? 12.5 : 11;
    const before = level === 1 ? 10 : 8;
    this.ensure(before + size * 2.6 + 30); // 標題不要孤零零留在頁底
    this.y += before;
    const label = num ? `${num}　${s}` : s;
    if (level === 1) {
      this.rect(this.margin.left, this.y + 2, 4, size + 4, { fill: PRINT["accent"] });
      this.text(this.margin.left + 12, this.y + size, label, { size, bold: true, color: PRINT["fg"] });
      this.y += size + 10;
      this.line(this.margin.left, this.y, A4.w - this.margin.right, this.y, { color: PRINT["border-strong"], lw: 0.8 });
      this.y += 10;
    } else {
      this.text(this.margin.left, this.y + size, label, { size, bold: true, color: level === 2 ? PRINT["claude"] : PRINT["fg"] });
      this.y += size + 8;
    }
    if (toc) this.outline.push({ level, title: label, page: this.pages.length - 1, y: this.y - size - 20 });
  }
  /** 條列（可以巢狀：字串前面加兩個空白代表下一層） */
  bullets(items, { size = 10.5, numbered = false, color = PRINT["fg"] } = {}) {
    let k = 0;
    for (const raw of items) {
      const depth = Math.min(3, Math.floor((/^ */.exec(raw)[0].length) / 2));
      const s = raw.trim();
      const ind = 14 + depth * 14;
      const mark = numbered && depth === 0 ? `${++k}.` : depth ? "–" : "•";
      const lines = this.wrap(s, this.width - ind - 4, size);
      const lh = size * 1.6;
      lines.forEach((l, i) => {
        this.ensure(lh);
        if (i === 0) this.text(this.margin.left + ind - 12, this.y + size, mark, { size, color: PRINT["claude"] });
        this.text(this.margin.left + ind, this.y + size, l, { size, color });
        this.y += lh;
      });
    }
    this.y += 5;
  }
  /** 提示框：tone = info / ok / warn / bad */
  callout(s, { tone = "info", title = "", size = 10 } = {}) {
    const c = { info: [PRINT["surface-2"], PRINT["accent"]], ok: [PRINT["surface-2"], PRINT["success"]], warn: [PRINT["surface-2"], PRINT["warning"]], bad: [PRINT["surface-3"], PRINT["danger"]] }[tone];
    const lines = [...(title ? [{ t: title, b: true }] : []), ...this.wrap(s, this.width - 26, size).map((t) => ({ t }))];
    const lh = size * 1.6;
    const h = lines.length * lh + 14;
    if (h < this.bottom - this.margin.top) this.ensure(h + 6);
    const y0 = this.y;
    this.rect(this.margin.left, y0, this.width, h, { fill: c[0] });
    this.rect(this.margin.left, y0, 3.5, h, { fill: c[1] });
    let y = y0 + 7;
    for (const l of lines) {
      this.text(this.margin.left + 14, y + size, l.t, { size, bold: l.b, color: l.b ? c[1] : PRINT["fg"] });
      y += lh;
    }
    this.y = y0 + h + 10;
  }
  /**
   * 表格。cols: [{ title, w（比例）, align }]，rows: 字串陣列的陣列（儲存格可以是 { t, color, bold, fill }）
   */
  table(cols, rows, { size = 9.2, head = PRINT["brand-navy"], zebra = true, after = 10 } = {}) {
    const total = cols.reduce((a, c) => a + (c.w ?? 1), 0);
    const widths = cols.map((c) => (this.width * (c.w ?? 1)) / total);
    const pad = 5;
    const lh = size * 1.5;
    const cell = (v) => (v && typeof v === "object" ? v : { t: String(v ?? "") });
    const drawHead = () => {
      const hl = cols.map((c, i) => this.wrap(c.title, widths[i] - pad * 2, size));
      const h = Math.max(...hl.map((l) => l.length)) * lh + pad * 2 - 2;
      this.rect(this.margin.left, this.y, this.width, h, { fill: head });
      let x = this.margin.left;
      hl.forEach((ls, i) => {
        ls.forEach((l, k) => this.text(x + pad, this.y + pad + size + k * lh - 1, l, { size, bold: true, color: PRINT["page"], align: cols[i].align, width: widths[i] - pad * 2 }));
        x += widths[i];
      });
      this.y += h;
    };
    this.ensure(lh * 4);
    drawHead();
    rows.forEach((row, ri) => {
      const cells = row.map(cell);
      const ls = cells.map((c, i) => this.wrap(c.t, widths[i] - pad * 2, c.size ?? size));
      const h = Math.max(1, ...ls.map((l) => l.length)) * lh + pad * 2 - 2;
      if (this.ensure(h)) drawHead();
      const y0 = this.y;
      if (zebra && ri % 2 === 1) this.rect(this.margin.left, y0, this.width, h, { fill: PRINT["surface-2"] });
      let x = this.margin.left;
      cells.forEach((c, i) => {
        if (c.fill) this.rect(x, y0, widths[i], h, { fill: c.fill });
        ls[i].forEach((l, k) => this.text(x + pad, y0 + pad + size + k * lh - 1, l, { size: c.size ?? size, bold: c.bold, color: c.color ?? PRINT["fg"], align: cols[i].align, width: widths[i] - pad * 2 }));
        x += widths[i];
      });
      this.line(this.margin.left, y0 + h, this.margin.left + this.width, y0 + h, { color: PRINT["border-strong"], lw: 0.5 });
      this.y += h;
    });
    this.y += after;
  }
  /** 兩欄的資料表（左欄是名稱） */
  facts(pairs, opts = {}) {
    this.table([{ title: opts.k ?? "項目", w: 1 }, { title: opts.v ?? "內容", w: 2.6 }], pairs.map(([k, v]) => [{ t: k, bold: true }, v]), { zebra: true, ...opts });
  }
  /** 橫條圖：items = [{ label, value, color, note }] */
  barChart(title, items, { unit = "", max = null, h = 15 } = {}) {
    const labW = 120;
    const totalH = 22 + items.length * (h + 8) + 6;
    this.ensure(totalH);
    this.text(this.margin.left, this.y + 11, title, { size: 10, bold: true, color: PRINT["fg"] });
    this.y += 22;
    const m = max ?? Math.max(1, ...items.map((i) => i.value));
    const barW = this.width - labW - 70;
    for (const it of items) {
      this.text(this.margin.left, this.y + h - 3.5, it.label, { size: 9, color: PRINT["fg"], width: labW - 8 });
      this.rect(this.margin.left + labW, this.y, barW, h, { fill: PRINT["surface-3"] });
      const w = Math.max(it.value ? 2 : 0, (barW * it.value) / m);
      this.rect(this.margin.left + labW, this.y, w, h, { fill: it.color ?? PRINT["accent"] });
      this.text(this.margin.left + labW + barW + 6, this.y + h - 3.5, `${it.note ?? it.value}${it.note ? "" : unit}`, { size: 9, color: PRINT["fg"] });
      this.y += h + 8;
    }
    this.y += 6;
  }
  /** 直條圖（堆疊）：groups = [{ label, parts: [{ value, color }] }] */
  columnChart(title, groups, legend = [], { height = 130 } = {}) {
    this.ensure(height + 60);
    this.text(this.margin.left, this.y + 11, title, { size: 10, bold: true, color: PRINT["fg"] });
    this.y += 20;
    const raw = Math.max(1, ...groups.map((g) => g.parts.reduce((a, p) => a + p.value, 0)));
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000, 50000].find((x) => x * 4 >= raw) ?? Math.ceil(raw / 4);
    const max = step * 4;
    const left = this.margin.left + 34;
    const w = this.width - 40;
    const y0 = this.y;
    // 格線和刻度
    for (let k = 0; k <= 4; k++) {
      const yy = y0 + height - (height * k) / 4;
      this.line(left, yy, left + w, yy, { color: k ? PRINT["border"] : PRINT["fg-3"], lw: k ? 0.4 : 0.8 });
      this.text(this.margin.left, yy + 3, String(Math.round((max * k) / 4)), { size: 7.5, color: PRINT["fg-3"], align: "right", width: 28 });
    }
    const n = Math.max(1, groups.length);
    const slot = w / n;
    const bw = Math.max(4, Math.min(28, slot * 0.6));
    groups.forEach((g, i) => {
      let top = y0 + height;
      const x = left + slot * i + (slot - bw) / 2;
      for (const p of g.parts) {
        const hh = (height * p.value) / max;
        if (hh > 0) this.rect(x, top - hh, bw, hh, { fill: p.color });
        top -= hh;
      }
      if (n <= 24 || i % Math.ceil(n / 24) === 0) this.text(left + slot * i, y0 + height + 11, g.label, { size: 7.5, color: PRINT["fg-2"], align: "center", width: slot });
    });
    this.y = y0 + height + 18;
    let lx = this.margin.left + 34;
    for (const l of legend) {
      this.rect(lx, this.y, 8, 8, { fill: l.color });
      this.text(lx + 12, this.y + 7.5, l.label, { size: 8.5, color: PRINT["fg"] });
      lx += 20 + this.measure(l.label, 8.5) + 10;
    }
    this.y += 20;
  }
  /** 進度條 */
  progress(label, done, total, { color = PRINT["success"] } = {}) {
    this.ensure(30);
    const pct = total ? done / total : 0;
    this.text(this.margin.left, this.y + 10, `${label}　${done}/${total}（${Math.round(pct * 100)}%）`, { size: 9.5, color: PRINT["fg"] });
    this.y += 15;
    this.rect(this.margin.left, this.y, this.width, 8, { fill: PRINT["surface-3"] });
    this.rect(this.margin.left, this.y, this.width * pct, 8, { fill: color });
    this.y += 18;
  }
  /** 簽名欄 */
  signatures(roles) {
    const colW = this.width / roles.length;
    this.ensure(90);
    roles.forEach((r, i) => {
      const x = this.margin.left + colW * i;
      this.text(x, this.y + 10, r, { size: 9.5, bold: true, color: PRINT["fg"] });
      this.line(x, this.y + 52, x + colW - 18, this.y + 52, { color: PRINT["fg-2"], lw: 0.7 });
      this.text(x, this.y + 64, "簽名", { size: 8, color: PRINT["fg-3"] });
      this.line(x, this.y + 86, x + colW - 18, this.y + 86, { color: PRINT["fg-2"], lw: 0.7 });
      this.text(x, this.y + 98, "日期", { size: 8, color: PRINT["fg-3"] });
    });
    this.y += 110;
  }
  /** 方框勾選項 */
  checkbox(label, checked = false) {
    this.ensure(20);
    this.rect(this.margin.left + 2, this.y + 2, 10, 10, { stroke: PRINT["fg"], lw: 0.8 });
    if (checked) this.rect(this.margin.left + 4.5, this.y + 4.5, 5, 5, { fill: PRINT["fg"] });
    this.text(this.margin.left + 18, this.y + 11, label, { size: 10 });
    this.y += 19;
  }

  // ── 輸出 ──
  /** decorate(doc, pageIndex, totalPages)：每一頁畫頁首頁尾（最後才畫，才知道總頁數） */
  toBuffer(decorate) {
    const total = this.pages.length;
    if (decorate) {
      this.pages.forEach((p, i) => {
        const keep = this.page;
        this.page = p;
        decorate(this, i, total);
        this.page = keep;
      });
    }
    const objs = [];
    const add = (body) => {
      objs.push(body);
      return objs.length;
    };
    const ref = (n) => `${n} 0 R`;
    const stream = (dict, data, compress = true) => {
      const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, "latin1");
      const body = compress ? deflateSync(buf) : buf;
      return { dict: `${dict}${compress ? " /Filter /FlateDecode" : ""} /Length ${body.length}`, data: body };
    };
    const catalogN = add(null);
    const pagesN = add(null);
    // 字型（每個用到的字型各嵌一份子集）
    const fontRefs = [];
    this.fonts.forEach((font, fi) => {
      const usedMap = this.usedBy[fi];
      if (!usedMap.size && fi > 0) return;
      const used = [...usedMap.keys()].sort((a, b) => a - b);
      const tag = `AAAAA${String.fromCharCode(65 + fi)}+${font.name}`;
      const fontFile = font.subset(used);
      const fileN = add(stream(`<< /Length1 ${fontFile.length}`, fontFile));
      objs[fileN - 1].dict += " >>";
      const sc = 1000 / font.upm;
      const bb = font.bbox.map((v) => Math.round(v * sc));
      const descN = add(`<< /Type /FontDescriptor /FontName /${tag} /Flags 4 /FontBBox [${bb.join(" ")}] /ItalicAngle 0 /Ascent ${Math.round(font.ascent * sc)} /Descent ${Math.round(font.descent * sc)} /CapHeight ${Math.round(font.capHeight * sc)} /StemV 80 /FontFile2 ${ref(fileN)} >>`);
      const W = used.map((g) => `${g} [${Math.round(font.adv(g) * sc)}]`).join(" ");
      const cidN = add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${tag} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${ref(descN)} /DW 1000 /W [${W}] /CIDToGIDMap /Identity >>`);
      const tuN = add(stream("<<", toUnicodeCMap(usedMap)));
      objs[tuN - 1].dict += " >>";
      fontRefs.push(`/F${fi + 1} ${ref(add(`<< /Type /Font /Subtype /Type0 /BaseFont /${tag} /Encoding /Identity-H /DescendantFonts [${ref(cidN)}] /ToUnicode ${ref(tuN)} >>`))}`);
    });
    // 圖片
    const imgRefs = {};
    for (const im of this.images) {
      const n = add({ dict: `<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /${im.comps === 1 ? "DeviceGray" : im.comps === 4 ? "DeviceCMYK" : "DeviceRGB"} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.buf.length}`, data: im.buf });
      objs[n - 1].dict += " >>";
      imgRefs[im.name] = n;
    }
    const xobj = Object.keys(imgRefs).length ? ` /XObject << ${Object.entries(imgRefs).map(([k, n]) => `/${k} ${ref(n)}`).join(" ")} >>` : "";
    // 頁面
    const pageNs = [];
    for (const p of this.pages) {
      const content = stream("<<", p.ops.join("\n"));
      content.dict += " >>";
      const cN = add(content);
      const pN = add(null);
      objs[pN - 1] = `<< /Type /Page /Parent ${ref(pagesN)} /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /Font << ${fontRefs.join(" ")} >>${xobj} >> /Contents ${ref(cN)} >>`;
      pageNs.push(pN);
    }
    objs[pagesN - 1] = `<< /Type /Pages /Kids [${pageNs.map(ref).join(" ")}] /Count ${pageNs.length} >>`;
    // 書籤
    let outlinesRef = "";
    if (this.outline.length) {
      const top = add(null);
      const nodes = this.outline.map((o) => ({ ...o, n: add(null), kids: [] }));
      const roots = [];
      let lastL1 = null;
      for (const nd of nodes) {
        if (nd.level === 1 || !lastL1) {
          roots.push(nd);
          lastL1 = nd;
        } else lastL1.kids.push(nd);
      }
      const link = (list, parent) => {
        list.forEach((nd, i) => {
          const dest = `[${ref(pageNs[nd.page])} /XYZ 0 ${f2(A4.h - Math.max(0, nd.y))} 0]`;
          let s = `<< /Title ${pdfText(nd.title)} /Parent ${ref(parent)} /Dest ${dest}`;
          if (i > 0) s += ` /Prev ${ref(list[i - 1].n)}`;
          if (i < list.length - 1) s += ` /Next ${ref(list[i + 1].n)}`;
          if (nd.kids.length) {
            s += ` /First ${ref(nd.kids[0].n)} /Last ${ref(nd.kids.at(-1).n)} /Count ${nd.kids.length}`;
            link(nd.kids, nd.n);
          }
          objs[nd.n - 1] = s + " >>";
        });
      };
      link(roots, top);
      objs[top - 1] = `<< /Type /Outlines /First ${ref(roots[0].n)} /Last ${ref(roots.at(-1).n)} /Count ${roots.length} >>`;
      outlinesRef = ` /Outlines ${ref(top)} /PageMode /UseOutlines`;
    }
    objs[catalogN - 1] = `<< /Type /Catalog /Pages ${ref(pagesN)}${outlinesRef} /Lang (zh-TW) /ViewerPreferences << /DisplayDocTitle true >> >>`;
    const d = new Date();
    const p2 = (x) => String(x).padStart(2, "0");
    const date = `D:${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
    const infoN = add(`<< /Title ${pdfText(this.info.title ?? "")} /Subject ${pdfText(this.info.subject ?? "")} /Author ${pdfText(this.info.author ?? "")} /Creator ${pdfText("claude-codex-collab")} /Producer ${pdfText("claude-codex-collab PDF")} /CreationDate (${date}) >>`);
    // 組檔
    const chunks = [Buffer.from("%PDF-1.7\n%\xe2\xe3\xcf\xd3\n", "latin1")];
    let off = chunks[0].length;
    const xref = [];
    objs.forEach((o, i) => {
      xref.push(off);
      let b;
      if (typeof o === "string") b = Buffer.from(`${i + 1} 0 obj\n${o}\nendobj\n`, "latin1");
      else b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n${o.dict}\nstream\n`, "latin1"), o.data, Buffer.from("\nendstream\nendobj\n", "latin1")]);
      chunks.push(b);
      off += b.length;
    });
    let x = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (const o of xref) x += `${String(o).padStart(10, "0")} 00000 n \n`;
    x += `trailer\n<< /Size ${objs.length + 1} /Root ${ref(catalogN)} /Info ${ref(infoN)} >>\nstartxref\n${off}\n%%EOF\n`;
    chunks.push(Buffer.from(x, "latin1"));
    return Buffer.concat(chunks);
  }
}

/** PDF 文字字串（UTF-16BE，給書籤、文件資訊用） */
function pdfText(s) {
  const b = Buffer.from("﻿" + String(s), "utf16le").swap16();
  return `<${b.toString("hex")}>`;
}

function toUnicodeCMap(used) {
  const entries = [...used.entries()].sort((a, b) => a[0] - b[0]);
  let body = "";
  for (let i = 0; i < entries.length; i += 100) {
    const part = entries.slice(i, i + 100);
    body += `${part.length} beginbfchar\n`;
    for (const [g, u] of part) {
      const s = Buffer.from(String.fromCodePoint(u), "utf16le").swap16().toString("hex");
      body += `<${g.toString(16).padStart(4, "0")}> <${s}>\n`;
    }
    body += "endbfchar\n";
  }
  return `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${body}endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n`;
}

/** JPEG 的寬高和色彩通道數 */
export function jpegSize(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let p = 2;
  while (p + 9 < buf.length) {
    if (buf[p] !== 0xff) {
      p++;
      continue;
    }
    const m = buf[p + 1];
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
      p += 2;
      continue;
    }
    const len = buf.readUInt16BE(p + 2);
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(m)) {
      return { h: buf.readUInt16BE(p + 5), w: buf.readUInt16BE(p + 7), comps: buf[p + 9] };
    }
    p += 2 + len;
  }
  return null;
}
