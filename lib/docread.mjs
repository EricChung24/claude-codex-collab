// 把使用者丟進來的文件（PRD、規格、會議紀錄）轉成純文字，給 PM 和兩位 AI 讀
//   - .md .txt .mmd .csv .json：直接讀（會處理 UTF-8 / UTF-16 的 BOM）
//   - .html：拿掉標籤
//   - .docx：解開 zip，讀 word/document.xml（標題變成 #、清單變成 -、表格變成 | 欄 |）
//   - .pptx：每一張投影片的文字
//   - .pdf：盡量把文字拿出來（含中文字型的 ToUnicode 對照）；掃描檔或加密的 PDF 拿不到字，會說明
// 不用任何外部套件；只讀不寫，也不會執行文件裡的任何東西。

import { inflateRawSync, inflateSync } from "node:zlib";

export const MAX_FILE_BYTES = 20 * 1024 * 1024; // 上傳檔最大 20 MB
export const MAX_TEXT = 60000; // 存下來的文字最多 6 萬字
const MAX_ENTRY = 40 * 1024 * 1024; // zip 裡單一檔案解開後最多 40 MB（防 zip 炸彈）

export const DOC_EXTS = [".md", ".markdown", ".txt", ".mmd", ".mermaid", ".csv", ".json", ".html", ".htm", ".docx", ".pptx", ".pdf"];

const extOf = (name) => {
  const m = /\.[a-z0-9]+$/i.exec(String(name ?? ""));
  return m ? m[0].toLowerCase() : "";
};

/** 文件 → 純文字。回傳 { ok, text, kind, warn?, error? } */
export function extractText(buf, name = "") {
  if (!Buffer.isBuffer(buf)) buf = Buffer.from(buf ?? []);
  if (buf.length > MAX_FILE_BYTES) return { ok: false, error: `檔案太大（最多 ${MAX_FILE_BYTES / 1024 / 1024} MB）` };
  let ext = extOf(name);
  // 沒副檔名或副檔名不對時，看開頭幾個位元組猜
  const head = buf.subarray(0, 5).toString("latin1");
  if (head.startsWith("%PDF")) ext = ".pdf";
  else if (head.startsWith("PK\x03\x04") && ![".docx", ".pptx"].includes(ext)) ext = guessZip(buf);
  try {
    let r;
    if (ext === ".pdf") r = pdfText(buf);
    else if (ext === ".docx") r = docxText(buf);
    else if (ext === ".pptx") r = pptxText(buf);
    else if (ext === ".html" || ext === ".htm") r = { text: htmlText(decodeText(buf)) };
    else if (ext === ".doc" || ext === ".ppt" || ext === ".xls" || ext === ".xlsx") return { ok: false, error: "這種格式讀不了：請另存成 .docx 或 PDF，或直接複製文字貼上" };
    else if (head.startsWith("PK\x03\x04")) return { ok: false, error: "這個壓縮檔不是 Word（.docx）或 PowerPoint（.pptx），讀不了" };
    else r = { text: decodeText(buf) };
    let text = tidy(r.text);
    const kind = ext.replace(".", "") || "txt";
    if (!text.trim()) return { ok: false, kind, error: r.warn || "檔案裡找不到文字" };
    let warn = r.warn || "";
    if (text.length > MAX_TEXT) {
      text = text.slice(0, MAX_TEXT);
      warn = (warn ? warn + "；" : "") + `內容太長，只留前 ${MAX_TEXT} 字`;
    }
    return { ok: true, text, kind, ...(warn ? { warn } : {}) };
  } catch (err) {
    return { ok: false, error: `讀不了這個檔案：${String(err?.message ?? err).slice(0, 160)}` };
  }
}

function guessZip(buf) {
  try {
    const names = zipEntries(buf).map((e) => e.name);
    if (names.includes("word/document.xml")) return ".docx";
    if (names.some((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) return ".pptx";
  } catch {}
  return ".zip";
}

/** 文字檔：認得 UTF-8、UTF-16 的 BOM，其餘當 UTF-8 */
export function decodeText(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.subarray(2).toString("utf16le");
  if (buf[0] === 0xfe && buf[1] === 0xff) {
    const b = Buffer.from(buf.subarray(2));
    b.swap16();
    return b.toString("utf16le");
  }
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return buf.subarray(3).toString("utf8");
  return buf.toString("utf8");
}

function tidy(s) {
  return String(s ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function unescapeXml(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}

export function htmlText(html) {
  return unescapeXml(
    String(html)
      .replace(/<(script|style|noscript|template)[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<h([1-6])[^>]*>/gi, (_, n) => "\n\n" + "#".repeat(Number(n)) + " ")
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<\/(p|div|h[1-6]|tr|ul|ol|table|section|article|header|footer|blockquote|pre)>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/t[dh]>/gi, " | ")
      .replace(/<[^>]+>/g, ""),
  );
}

// ─────────────────────────────────────────────────────────
// zip（只讀）
// ─────────────────────────────────────────────────────────
function zipEntries(buf) {
  // 從檔尾找 End of Central Directory
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("壓縮檔壞了（找不到目錄）");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = [];
  for (let k = 0; k < count && p + 46 <= buf.length; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const usize = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28);
    const xlen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nlen).toString("utf8");
    out.push({ name, method, csize, usize, local });
    p += 46 + nlen + xlen + clen;
  }
  return out;
}

function zipRead(buf, entries, name) {
  const e = entries.find((x) => x.name === name);
  if (!e) return null;
  if (e.usize > MAX_ENTRY) throw new Error("文件裡的內容太大");
  const p = e.local;
  if (buf.readUInt32LE(p) !== 0x04034b50) throw new Error("壓縮檔壞了");
  const start = p + 30 + buf.readUInt16LE(p + 26) + buf.readUInt16LE(p + 28);
  const data = buf.subarray(start, start + e.csize);
  if (e.method === 0) return data.toString("utf8");
  if (e.method === 8) return inflateRawSync(data, { maxOutputLength: MAX_ENTRY }).toString("utf8");
  throw new Error("不支援這種壓縮方式");
}

// ─────────────────────────────────────────────────────────
// Word（.docx）
// ─────────────────────────────────────────────────────────
function docxText(buf) {
  const entries = zipEntries(buf);
  const xml = zipRead(buf, entries, "word/document.xml");
  if (xml == null) throw new Error("找不到 Word 的內文");
  // 樣式名稱：Heading1 / 標題 1 → 第幾級標題
  const styles = zipRead(buf, entries, "word/styles.xml") ?? "";
  const headingOf = new Map();
  const listStyle = new Set();
  for (const m of styles.matchAll(/<w:style\b[^>]*w:styleId="([^"]+)"[^>]*>([\s\S]*?)<\/w:style>/g)) {
    const nm = /<w:name w:val="([^"]+)"/.exec(m[2])?.[1] ?? "";
    const lv = /<w:outlineLvl w:val="(\d)"/.exec(m[2])?.[1];
    const h = /^(?:heading|標題)\s*(\d)$/i.exec(nm)?.[1];
    if (/^list (bullet|number|paragraph)|^清單|<w:numPr>/i.test(nm) || /<w:numPr>/.test(m[2])) listStyle.add(m[1]);
    if (/^title$/i.test(nm)) headingOf.set(m[1], 0); // 0 = 文件標題（最後決定要不要把其他標題往下降一級）
    else if (h) headingOf.set(m[1], Number(h));
    else if (lv != null) headingOf.set(m[1], Number(lv) + 1);
  }
  const body = /<w:body>([\s\S]*)<\/w:body>/.exec(xml)?.[1] ?? xml;
  const titleIds = [...headingOf].filter(([, v]) => v === 0).map(([k]) => k);
  const shift = titleIds.some((id) => body.includes(`<w:pStyle w:val="${id}"/>`)) ? 1 : 0; // 有文件標題：Heading 1 變成 ##
  const lines = [];
  // 表格先換成一行一列
  const para = (p) => {
    const style = /<w:pStyle w:val="([^"]+)"/.exec(p)?.[1];
    const isList = /<w:numPr>/.test(p) || (style && listStyle.has(style));
    let t = "";
    for (const m of p.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>|<w:cr\/>/g)) {
      if (m[1] != null) t += unescapeXml(m[1]);
      else t += m[0] === "<w:tab/>" ? "\t" : "\n";
    }
    if (!t.trim()) return "";
    const raw = style ? headingOf.get(style) ?? (/^heading(\d)$/i.exec(style) ? Number(RegExp.$1) : -1) : -1;
    const lv = raw < 0 ? 0 : raw === 0 ? 1 : Math.min(6, raw + shift);
    if (lv) return "#".repeat(Math.min(6, lv)) + " " + t.trim();
    if (isList) return "- " + t.trim();
    return t;
  };
  for (const m of body.matchAll(/<w:tbl>([\s\S]*?)<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>|<w:p\b[^>]*\/>/g)) {
    if (m[1] != null) {
      lines.push("");
      let sep = false;
      for (const row of m[1].matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)) {
        const cells = [...row[0].matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g)].map((cl) =>
          [...cl[0].matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((p) => para(p[0])).filter(Boolean).join(" ").replace(/\|/g, "／").trim(),
        );
        if (!cells.some(Boolean)) continue;
        lines.push("| " + cells.join(" | ") + " |");
        if (!sep) {
          lines.push("|" + cells.map(() => " --- ").join("|") + "|");
          sep = true;
        }
      }
      lines.push("");
    } else {
      const t = para(m[0]);
      if (t) lines.push(t.startsWith("#") ? "\n" + t : t);
    }
  }
  return { text: lines.join("\n") };
}

// ─────────────────────────────────────────────────────────
// PowerPoint（.pptx）
// ─────────────────────────────────────────────────────────
function pptxText(buf) {
  const entries = zipEntries(buf);
  const slides = entries
    .map((e) => /^ppt\/slides\/slide(\d+)\.xml$/.exec(e.name))
    .filter(Boolean)
    .map((m) => [Number(m[1]), m[0]])
    .sort((a, b) => a[0] - b[0]);
  if (!slides.length) throw new Error("找不到投影片");
  const out = [];
  for (const [n, name] of slides.slice(0, 300)) {
    const xml = zipRead(buf, entries, name) ?? "";
    const paras = [...xml.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)]
      .map((p) => [...p[1].matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((t) => unescapeXml(t[1])).join(""))
      .filter((t) => t.trim());
    if (!paras.length) continue;
    out.push(`## 投影片 ${n}：${paras[0].trim()}`);
    for (const p of paras.slice(1)) out.push("- " + p.trim());
    out.push("");
  }
  return { text: out.join("\n") };
}

// ─────────────────────────────────────────────────────────
// PDF：盡量把文字拿出來
// ─────────────────────────────────────────────────────────
function pdfText(buf) {
  const src = buf.toString("latin1");
  if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(src.slice(-4096)) || /\/Encrypt\s*<</.test(src)) {
    return { text: "", warn: "這個 PDF 有加密或限制複製，讀不到字。請用 PDF 閱讀器打開，全選複製文字貼上" };
  }
  // 1) 收集所有物件：編號 → { dict, stream(已解壓) }
  const objs = new Map();
  const reObj = /(\d+)\s+(\d+)\s+obj\b/g;
  let m;
  while ((m = reObj.exec(src))) {
    const num = Number(m[1]);
    const start = m.index + m[0].length;
    const end = src.indexOf("endobj", start);
    if (end < 0) break;
    const body = src.slice(start, end);
    const si = body.search(/\bstream\r?\n/);
    let dict = body;
    let stream = null;
    if (si >= 0) {
      dict = body.slice(0, si);
      const dataStart = start + si + (body[si + 6] === "\r" ? 8 : 7);
      let dataEnd = src.lastIndexOf("endstream", end);
      if (dataEnd < dataStart) dataEnd = end;
      stream = decodeStream(dict, buf.subarray(dataStart, dataEnd));
    }
    objs.set(num, { dict, stream });
    reObj.lastIndex = end;
  }
  // 2) 物件串流（PDF 1.5 之後，字型常常放在這裡面）
  for (const o of [...objs.values()]) {
    if (!o.stream || !/\/Type\s*\/ObjStm/.test(o.dict)) continue;
    const n = Number(/\/N\s+(\d+)/.exec(o.dict)?.[1] ?? 0);
    const first = Number(/\/First\s+(\d+)/.exec(o.dict)?.[1] ?? 0);
    const s = o.stream.toString("latin1");
    const nums = s.slice(0, first).trim().split(/\s+/).map(Number);
    for (let k = 0; k < n && k * 2 + 1 < nums.length; k++) {
      const a = first + nums[k * 2 + 1];
      const b = k + 1 < n ? first + nums[k * 2 + 3] : s.length;
      if (!objs.has(nums[k * 2])) objs.set(nums[k * 2], { dict: s.slice(a, b), stream: null });
    }
  }
  // 3) 字型：物件編號 → 字碼對照（ToUnicode）
  const cmapOf = new Map();
  for (const [num, o] of objs) {
    if (!/\/Type\s*\/Font\b/.test(o.dict) && !/\/ToUnicode\b/.test(o.dict)) continue;
    const ref = /\/ToUnicode\s+(\d+)\s+\d+\s+R/.exec(o.dict);
    const cm = ref && objs.get(Number(ref[1]))?.stream;
    if (cm) cmapOf.set(num, parseCMap(cm.toString("latin1")));
    else cmapOf.set(num, { map: new Map(), bytes: /Identity-H|Identity-V/.test(o.dict) ? 2 : 1 });
  }
  // 4) 每一頁：字型資源名稱 → 字型；再讀內容串流
  const resolveDict = (d) => {
    const r = /^\s*(\d+)\s+\d+\s+R\s*$/.exec(d);
    return r ? objs.get(Number(r[1]))?.dict ?? "" : d;
  };
  const fontsIn = (dict, seen = new Set()) => {
    const map = new Map();
    let res = /\/Resources\s*(\d+\s+\d+\s+R|<<[\s\S]*)/.exec(dict)?.[1] ?? "";
    res = resolveDict(res.startsWith("<<") ? res : res);
    let fd = /\/Font\s*(\d+\s+\d+\s+R|<<[^>]*>>)/.exec(res)?.[1] ?? "";
    fd = resolveDict(fd);
    for (const f of fd.matchAll(/\/([^\s/<>[\]()]+)\s+(\d+)\s+\d+\s+R/g)) map.set(f[1], Number(f[2]));
    // 沒有資源就往上一層（Pages 的 Parent）找
    if (!map.size) {
      const parent = /\/Parent\s+(\d+)\s+\d+\s+R/.exec(dict)?.[1];
      if (parent && !seen.has(parent)) {
        seen.add(parent);
        return fontsIn(objs.get(Number(parent))?.dict ?? "", seen);
      }
    }
    return map;
  };
  const pages = [...objs.entries()].filter(([, o]) => /\/Type\s*\/Page\b(?!s)/.test(o.dict));
  const out = [];
  const used = new Set();
  for (const [, page] of pages) {
    const fonts = fontsIn(page.dict);
    const c = /\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/.exec(page.dict)?.[1] ?? "";
    const refs = [...c.matchAll(/(\d+)\s+\d+\s+R/g)].map((x) => Number(x[1]));
    const content = Buffer.concat(refs.map((r) => (used.add(r), objs.get(r)?.stream ?? Buffer.alloc(0))).map((b) => Buffer.concat([b, Buffer.from("\n")])));
    // 表單 XObject 裡面也可能有字
    const t = contentText(content, fonts, cmapOf);
    if (t.trim()) out.push(t.trim());
  }
  if (!out.length) {
    // 找不到頁面結構：把看起來像內容的串流都讀一次
    for (const [num, o] of objs) {
      if (used.has(num) || !o.stream || /\/(Type\s*\/(XRef|ObjStm|Metadata)|Subtype\s*\/Image|Length1)/.test(o.dict)) continue;
      const s = o.stream.toString("latin1");
      if (!/\bBT\b/.test(s)) continue;
      const t = contentText(o.stream, new Map(), cmapOf);
      if (t.trim()) out.push(t.trim());
    }
  }
  const text = out.join("\n\n");
  if (!text.trim()) return { text: "", warn: "這個 PDF 裡沒有可以讀的文字（可能是掃描檔或圖片）。請用 PDF 閱讀器複製文字貼上，或把重點打在下面" };
  const bad = (text.match(/�/g) || []).length;
  return { text, warn: bad > text.length / 20 ? "有些字讀不出來（字型沒有對照表），請檢查一下內容，必要時複製文字貼上" : "" };
}

function decodeStream(dict, data) {
  const f = /\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(dict)?.[1] ?? "";
  const chain = [...f.matchAll(/\/(\w+)/g)].map((x) => x[1]);
  let out = data;
  for (const name of chain) {
    if (!out) return null;
    if (name === "FlateDecode" || name === "Fl") out = inflate(out);
    else if (name === "ASCII85Decode" || name === "A85") out = a85(out);
    else if (name === "ASCIIHexDecode" || name === "AHx") out = hexToBuf(out.toString("latin1").split(">")[0]);
    else return null; // 圖片類（DCT、JPX…）或少見的壓縮：不讀
  }
  return out;
}

function inflate(data) {
  try {
    return inflateSync(data, { maxOutputLength: MAX_ENTRY });
  } catch {
    try {
      return inflateSync(data, { finishFlush: 2, maxOutputLength: MAX_ENTRY }); // 尾巴不完整時盡量解
    } catch {
      return null;
    }
  }
}

function a85(buf) {
  const s = buf.toString("latin1").replace(/^<~/, "").split("~>")[0].replace(/\s+/g, "");
  const out = [];
  let grp = [];
  for (const ch of s) {
    if (ch === "z" && !grp.length) {
      out.push(0, 0, 0, 0);
      continue;
    }
    const c = ch.charCodeAt(0) - 33;
    if (c < 0 || c > 84) continue;
    grp.push(c);
    if (grp.length === 5) {
      let v = 0;
      for (const d of grp) v = v * 85 + d;
      out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
      grp = [];
    }
  }
  if (grp.length) {
    const n = grp.length;
    while (grp.length < 5) grp.push(84);
    let v = 0;
    for (const d of grp) v = v * 85 + d;
    const bytes = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
    out.push(...bytes.slice(0, n - 1));
  }
  return Buffer.from(out);
}

const hexToBuf = (h) => {
  h = h.replace(/[^0-9a-f]/gi, "");
  if (h.length % 2) h += "0";
  return Buffer.from(h, "hex");
};
const utf16be = (b) => {
  const c = Buffer.from(b);
  if (c.length % 2) return c.toString("latin1");
  c.swap16();
  return c.toString("utf16le");
};

/** ToUnicode CMap：字碼 → 文字 */
export function parseCMap(s) {
  const map = new Map();
  let bytes = 1;
  const cs = /begincodespacerange\s*<([0-9a-f]+)>/i.exec(s);
  if (cs) bytes = Math.max(1, Math.ceil(cs[1].length / 2));
  for (const blk of s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const p of blk[1].matchAll(/<([0-9a-f]+)>\s*<([0-9a-f]*)>/gi)) map.set(parseInt(p[1], 16), utf16be(hexToBuf(p[2])));
  }
  for (const blk of s.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const p of blk[1].matchAll(/<([0-9a-f]+)>\s*<([0-9a-f]+)>\s*(<[0-9a-f]*>|\[[^\]]*\])/gi)) {
      const lo = parseInt(p[1], 16);
      const hi = Math.min(parseInt(p[2], 16), lo + 65535);
      if (p[3][0] === "[") {
        const arr = [...p[3].matchAll(/<([0-9a-f]*)>/gi)];
        for (let k = lo; k <= hi && k - lo < arr.length; k++) map.set(k, utf16be(hexToBuf(arr[k - lo][1])));
      } else {
        const base = hexToBuf(p[3].slice(1, -1));
        for (let k = lo; k <= hi; k++) {
          const b = Buffer.from(base);
          if (b.length) {
            let carry = k - lo;
            for (let i = b.length - 1; i >= 0 && carry; i--) {
              const v = b[i] + carry;
              b[i] = v & 0xff;
              carry = v >> 8;
            }
          }
          map.set(k, utf16be(b));
        }
      }
    }
  }
  return { map, bytes };
}

// WinAnsi 0x80–0x9f 不同於 latin1 的那幾個
const WIN = { 0x80: "€", 0x82: "‚", 0x83: "ƒ", 0x84: "„", 0x85: "…", 0x86: "†", 0x87: "‡", 0x88: "ˆ", 0x89: "‰", 0x8a: "Š", 0x8b: "‹", 0x8c: "Œ", 0x8e: "Ž", 0x91: "‘", 0x92: "’", 0x93: "“", 0x94: "”", 0x95: "•", 0x96: "–", 0x97: "—", 0x98: "˜", 0x99: "™", 0x9a: "š", 0x9b: "›", 0x9c: "œ", 0x9e: "ž", 0x9f: "Ÿ" };

function decodeShow(bytes, font) {
  if (font && font.map.size) {
    let s = "";
    const n = font.bytes;
    for (let i = 0; i + n <= bytes.length; i += n) {
      let code = 0;
      for (let k = 0; k < n; k++) code = code * 256 + bytes[i + k];
      s += font.map.get(code) ?? (n === 1 ? String.fromCharCode(code) : "�");
    }
    return s;
  }
  if (font && font.bytes === 2) return "�".repeat(bytes.length >> 1);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return utf16be(bytes.subarray(2));
  let s = "";
  for (const b of bytes) s += WIN[b] ?? String.fromCharCode(b);
  return s;
}

/** 讀內容串流裡的文字指令（Tj、TJ、'、"），用 Td/Tm/T* 換行 */
function contentText(buf, fonts, cmapOf) {
  const s = buf.toString("latin1");
  let i = 0;
  const n = s.length;
  const stack = [];
  let font = null;
  let out = "";
  let y = 0; // 目前文字的 y 座標（同一行的字 y 一樣）
  let lineY = null;
  let line = "";
  let gap = false; // 同一行裡換了一段（例如換字型），接上時視情況補空白
  const flush = () => {
    if (line.trim()) out += line.trim() + "\n";
    line = "";
    gap = false;
  };
  const moveTo = (ny) => {
    if (lineY != null && Math.abs(ny - lineY) > 1) flush();
    else if (line) gap = true;
    y = ny;
    lineY = ny;
  };
  const show = (bytes) => {
    const t = decodeShow(bytes, font).replace(/[\uE000-\uF8FF]/g, "");
    if (!t) return;
    if (gap && line && !/\s$/.test(line) && /[\x21-\x7e]$/.test(line) && /^[\x21-\x7e]/.test(t)) line += " ";
    gap = false;
    line += t;
  };
  const readLiteral = () => {
    // 從 ( 之後開始
    const bytes = [];
    let depth = 1;
    while (i < n) {
      const ch = s[i++];
      if (ch === "\\") {
        const nx = s[i++];
        if (nx === "n") bytes.push(10);
        else if (nx === "r") bytes.push(13);
        else if (nx === "t") bytes.push(9);
        else if (nx === "b") bytes.push(8);
        else if (nx === "f") bytes.push(12);
        else if (nx === "\r" || nx === "\n") {
          if (nx === "\r" && s[i] === "\n") i++;
        } else if (nx >= "0" && nx <= "7") {
          let oct = nx;
          while (oct.length < 3 && s[i] >= "0" && s[i] <= "7") oct += s[i++];
          bytes.push(parseInt(oct, 8) & 0xff);
        } else bytes.push(nx.charCodeAt(0));
      } else if (ch === "(") {
        depth++;
        bytes.push(40);
      } else if (ch === ")") {
        if (--depth === 0) break;
        bytes.push(41);
      } else bytes.push(ch.charCodeAt(0));
    }
    return Buffer.from(bytes);
  };
  while (i < n) {
    const ch = s[i];
    if (ch === "%") {
      while (i < n && s[i] !== "\n" && s[i] !== "\r") i++;
      continue;
    }
    if (ch === " " || ch === "\n" || ch === "\r" || ch === "\t" || ch === "\f" || ch === "\0") {
      i++;
      continue;
    }
    if (ch === "(") {
      i++;
      stack.push({ str: readLiteral() });
      continue;
    }
    if (ch === "<" && s[i + 1] !== "<") {
      const e = s.indexOf(">", i);
      stack.push({ str: hexToBuf(s.slice(i + 1, e < 0 ? n : e)) });
      i = e < 0 ? n : e + 1;
      continue;
    }
    if (ch === "<" || ch === ">") {
      i += 2;
      continue;
    }
    if (ch === "[") {
      stack.push({ mark: "[" });
      i++;
      continue;
    }
    if (ch === "]") {
      const arr = [];
      while (stack.length && !stack[stack.length - 1].mark) arr.unshift(stack.pop());
      stack.pop();
      stack.push({ arr });
      i++;
      continue;
    }
    if (ch === "{" || ch === "}") {
      i++;
      continue;
    }
    if (ch === "/") {
      let j = i + 1;
      while (j < n && !/[\s/\[\]()<>{}%]/.test(s[j])) j++;
      stack.push({ name: s.slice(i + 1, j) });
      i = j;
      continue;
    }
    // 數字或指令
    let j = i;
    while (j < n && !/[\s/\[\]()<>{}%]/.test(s[j])) j++;
    const tok = s.slice(i, j) || s[i];
    i = j > i ? j : i + 1;
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(tok)) {
      stack.push({ num: Number(tok) });
      continue;
    }
    const nums = () => stack.filter((x) => x.num != null).map((x) => x.num);
    switch (tok) {
      case "BI": {
        // 內嵌圖片：跳到 EI
        const e = s.indexOf("EI", i);
        i = e < 0 ? n : e + 2;
        break;
      }
      case "Tf": {
        const nm = [...stack].reverse().find((x) => x.name)?.name;
        const ref = nm != null ? fonts.get(nm) : undefined;
        font = ref != null ? cmapOf.get(ref) ?? null : null;
        break;
      }
      case "Tj":
      case "'":
      case '"': {
        if (tok !== "Tj") moveTo(y - 12);
        const st = stack[stack.length - 1];
        if (st?.str) show(st.str);
        break;
      }
      case "TJ": {
        const a = stack[stack.length - 1]?.arr ?? [];
        for (const x of a) {
          if (x.str) show(x.str);
          else if (x.num != null && x.num < -180 && !/\s$/.test(line)) line += " ";
        }
        break;
      }
      case "Td":
      case "TD": {
        const v = nums();
        moveTo(y + (v[v.length - 1] ?? 0));
        break;
      }
      case "Tm": {
        const v = nums();
        if (v.length >= 6) moveTo(v[v.length - 1]);
        break;
      }
      case "T*":
        flush();
        break;
      case "BT":
        y = 0; // 每段文字開始時座標歸零（之後的 Td/Tm 會再移過去）
        break;
      default:
        break;
    }
    if (/^[A-Za-z'"*]+$/.test(tok)) stack.length = 0;
  }
  flush();
  return out;
}
