// 讀電腦上已經有的中文字型（TrueType），只取報告用到的字，嵌進 PDF。
// 不用任何套件、不上網：字型就是你電腦裡的（Windows 的微軟正黑體、Mac 的黑體、Linux 的文泉驛等）。
//   - 支援 .ttf 和 .ttc（字型集合，取第一個字型）
//   - 只支援 TrueType 外框（glyf）；OpenType/CFF 字型會被跳過，改找下一個
//   - 子集化：保留原本的字形編號，沒用到的字形清空，所以檔案很小

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** 依作業系統列出可能的中文字型檔（第一個能用的就用） */
export function fontCandidates(env = process.env, platform = process.platform) {
  const out = [];
  if (env.COLLAB_PDF_FONT) out.push(env.COLLAB_PDF_FONT);
  if (platform === "win32") {
    const dir = path.join(env.WINDIR || env.SystemRoot || "C:\\Windows", "Fonts");
    for (const f of ["msjh.ttc", "msjh.ttf", "mingliu.ttc", "kaiu.ttf", "msyh.ttc", "simsun.ttc", "simhei.ttf"]) out.push(path.join(dir, f));
    if (env.LOCALAPPDATA) out.push(path.join(env.LOCALAPPDATA, "Microsoft", "Windows", "Fonts", "msjh.ttc"));
  } else if (platform === "darwin") {
    out.push(
      "/System/Library/Fonts/STHeiti Medium.ttc",
      "/System/Library/Fonts/STHeiti Light.ttc",
      "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
      "/Library/Fonts/Arial Unicode.ttf",
      "/System/Library/Fonts/Supplemental/Songti.ttc",
      "/System/Library/Fonts/PingFang.ttc",
      path.join(os.homedir(), "Library/Fonts/msjh.ttc"),
    );
  }
  // Linux（和其他系統的後備）：在常見的字型資料夾裡找中文字型
  const dirs = platform === "win32" ? [] : ["/usr/share/fonts", "/usr/local/share/fonts", path.join(os.homedir(), ".fonts"), path.join(os.homedir(), ".local/share/fonts")];
  const NAME = /(wqy|wenquanyi|droidsansfallback|uming|ukai|taipei|cwtex|notosanstc|notoseriftc|msjh|heiti|arphic)/i;
  const found = [];
  const walk = (d, depth) => {
    if (depth > 4 || found.length > 30) return;
    let names;
    try {
      names = readdirSync(d);
    } catch {
      return;
    }
    for (const n of names) {
      const p = path.join(d, n);
      let st;
      try {
        st = statSync(p);
      } catch {
        continue;
      }
      if (st.isDirectory()) walk(p, depth + 1);
      else if (/\.tt[fc]$/i.test(n) && NAME.test(n)) found.push(p);
    }
  };
  for (const d of dirs) if (existsSync(d)) walk(d, 0);
  return [...out, ...found.sort((a, b) => (/wqy|zenhei/i.test(b) ? 1 : 0) - (/wqy|zenhei/i.test(a) ? 1 : 0))];
}

/** 找一個能用的中文字型：回傳 Font 物件，找不到回傳 null（附上試過哪些） */
export function findCjkFont(env = process.env, platform = process.platform) {
  const tried = [];
  for (const file of fontCandidates(env, platform)) {
    if (!file || !existsSync(file)) continue;
    try {
      const f = loadFont(readFileSync(file), file);
      if (f.gid(0x4e2d) && f.gid(0x6587)) return f; // 「中」「文」都有
      tried.push(`${file}（沒有中文字）`);
    } catch (err) {
      tried.push(`${file}（${err.message}）`);
    }
  }
  return { missing: true, tried };
}

/** 解析字型檔（ttf 或 ttc 的第一個字型） */
export function loadFont(buf, file = "") {
  let base = 0;
  if (buf.toString("latin1", 0, 4) === "ttcf") base = buf.readUInt32BE(12);
  const numTables = buf.readUInt16BE(base + 4);
  const tables = {};
  for (let i = 0; i < numTables; i++) {
    const r = base + 12 + i * 16;
    tables[buf.toString("latin1", r, r + 4)] = { off: buf.readUInt32BE(r + 8), len: buf.readUInt32BE(r + 12) };
  }
  for (const t of ["head", "hhea", "hmtx", "maxp", "cmap"]) if (!tables[t]) throw new Error(`字型少了 ${t}`);
  if (!tables.glyf || !tables.loca) throw new Error("不是 TrueType 外框（可能是 CFF），跳過");
  const T = (name) => buf.subarray(tables[name].off, tables[name].off + tables[name].len);
  const head = T("head");
  const upm = head.readUInt16BE(18);
  const locFmt = head.readInt16BE(50);
  const bbox = [head.readInt16BE(36), head.readInt16BE(38), head.readInt16BE(40), head.readInt16BE(42)];
  const hhea = T("hhea");
  const ascent = hhea.readInt16BE(4);
  const descent = hhea.readInt16BE(6);
  const nHm = hhea.readUInt16BE(34);
  const numGlyphs = T("maxp").readUInt16BE(4);
  const hmtx = T("hmtx");
  const loca = T("loca");
  const glyf = T("glyf");
  const locaAt = (g) => (locFmt === 0 ? loca.readUInt16BE(g * 2) * 2 : loca.readUInt32BE(g * 4));
  const cmap = parseCmap(T("cmap"));
  let capHeight = Math.round(ascent * 0.7);
  if (tables["OS/2"] && tables["OS/2"].len >= 90) {
    const os2 = T("OS/2");
    if (os2.readUInt16BE(0) >= 2) capHeight = os2.readInt16BE(88) || capHeight;
  }
  const font = {
    file, upm, ascent, descent, bbox, capHeight, numGlyphs,
    name: path.basename(file).replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9]/g, "") || "CJK",
    gid: (cp) => cmap(cp) || 0,
    adv: (g) => hmtx.readUInt16BE(Math.min(g, nHm - 1) * 4),
    /** 給網頁用的子集：只留這些字（有真正的 Unicode 對照表，沒有的字瀏覽器會用後備字型） */
    webSubset(codepoints) {
      const pairs = [...new Set(codepoints)].sort((a, b) => a - b).map((cp) => [cp, cmap(cp) || 0]).filter(([, g]) => g);
      return this.subset(pairs.map(([, g]) => g), buildCmap12(pairs));
    },
    /** 只留用到的字形，做成一個新的字型檔 */
    subset(used, cmapTable = MIN_CMAP) {
      const keep = new Set([0, ...used]);
      const glyphOf = (g) => (g < numGlyphs ? glyf.subarray(locaAt(g), locaAt(g + 1)) : Buffer.alloc(0));
      // 組合字形會用到其他字形，一起留下來
      const queue = [...keep];
      while (queue.length) {
        const g = queue.pop();
        const d = glyphOf(g);
        if (d.length < 10 || d.readInt16BE(0) >= 0) continue;
        let p = 10;
        for (;;) {
          const flags = d.readUInt16BE(p);
          const comp = d.readUInt16BE(p + 2);
          if (!keep.has(comp)) {
            keep.add(comp);
            queue.push(comp);
          }
          p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
          if (!(flags & 0x20) || p >= d.length) break;
        }
      }
      const parts = [];
      const newLoca = Buffer.alloc((numGlyphs + 1) * 4);
      let off = 0;
      for (let g = 0; g < numGlyphs; g++) {
        newLoca.writeUInt32BE(off, g * 4);
        if (!keep.has(g)) continue;
        const d = glyphOf(g);
        if (!d.length) continue;
        const pad = (4 - (d.length % 4)) % 4;
        parts.push(d, Buffer.alloc(pad));
        off += d.length + pad;
      }
      newLoca.writeUInt32BE(off, numGlyphs * 4);
      const newHead = Buffer.from(head);
      newHead.writeUInt32BE(0, 8); // checkSumAdjustment 等一下算
      newHead.writeInt16BE(1, 50); // loca 用長格式
      const out = {
        head: newHead, hhea: Buffer.from(hhea), maxp: Buffer.from(T("maxp")), hmtx: Buffer.from(hmtx),
        loca: newLoca, glyf: Buffer.concat(parts), cmap: cmapTable, post: MIN_POST,
      };
      for (const t of ["cvt ", "fpgm", "prep", "OS/2", "name"]) if (tables[t]) out[t] = Buffer.from(T(t));
      return buildSfnt(out);
    },
  };
  return font;
}

function parseCmap(cm) {
  const n = cm.readUInt16BE(2);
  let best = null;
  for (let i = 0; i < n; i++) {
    const pid = cm.readUInt16BE(4 + i * 8);
    const eid = cm.readUInt16BE(6 + i * 8);
    const off = cm.readUInt32BE(8 + i * 8);
    const fmt = cm.readUInt16BE(off);
    const score = fmt === 12 ? 3 : fmt === 4 && ((pid === 3 && eid === 1) || pid === 0) ? 2 : 0;
    if (score && (!best || score > best.score)) best = { off, fmt, score };
  }
  if (!best) throw new Error("字型沒有 Unicode 對照表");
  const t = cm.subarray(best.off);
  if (best.fmt === 12) {
    const groups = t.readUInt32BE(12);
    return (cp) => {
      let lo = 0, hi = groups - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const p = 16 + mid * 12;
        const s = t.readUInt32BE(p), e = t.readUInt32BE(p + 4);
        if (cp < s) hi = mid - 1;
        else if (cp > e) lo = mid + 1;
        else return t.readUInt32BE(p + 8) + (cp - s);
      }
      return 0;
    };
  }
  const segX2 = t.readUInt16BE(6);
  const ends = 14, starts = 16 + segX2, deltas = starts + segX2, ranges = deltas + segX2;
  return (cp) => {
    if (cp > 0xffff) return 0;
    for (let i = 0; i < segX2; i += 2) {
      if (t.readUInt16BE(ends + i) < cp) continue;
      const s = t.readUInt16BE(starts + i);
      if (s > cp) return 0;
      const delta = t.readInt16BE(deltas + i);
      const ro = t.readUInt16BE(ranges + i);
      if (!ro) return (cp + delta) & 0xffff;
      const g = t.readUInt16BE(ranges + i + ro + (cp - s) * 2);
      return g ? (g + delta) & 0xffff : 0;
    }
    return 0;
  };
}

/** Unicode 對照表（format 12，連續的字合成一組） */
function buildCmap12(pairs) {
  const groups = [];
  for (const [cp, g] of pairs) {
    const last = groups.at(-1);
    if (last && cp === last[1] + 1 && g === last[2] + (cp - last[0])) last[1] = cp;
    else groups.push([cp, cp, g]);
  }
  const sub = Buffer.alloc(16 + groups.length * 12);
  sub.writeUInt16BE(12, 0);
  sub.writeUInt32BE(sub.length, 4);
  sub.writeUInt32BE(groups.length, 12);
  groups.forEach(([s, e, g], i) => {
    sub.writeUInt32BE(s, 16 + i * 12);
    sub.writeUInt32BE(e, 20 + i * 12);
    sub.writeUInt32BE(g, 24 + i * 12);
  });
  const head = Buffer.alloc(12);
  head.writeUInt16BE(0, 0);
  head.writeUInt16BE(1, 2);
  head.writeUInt16BE(3, 4);
  head.writeUInt16BE(10, 6);
  head.writeUInt32BE(12, 8);
  return Buffer.concat([head, sub]);
}

// 最小的 cmap（PDF 用字形編號直接對應，不需要真正的對照表，但有些閱讀器要看到這張表）
const MIN_CMAP = (() => {
  const b = Buffer.alloc(4 + 8 + 24);
  b.writeUInt16BE(0, 0);
  b.writeUInt16BE(1, 2);
  b.writeUInt16BE(3, 4);
  b.writeUInt16BE(1, 6);
  b.writeUInt32BE(12, 8);
  const s = 12;
  b.writeUInt16BE(4, s); // format 4
  b.writeUInt16BE(24, s + 2);
  b.writeUInt16BE(0, s + 4);
  b.writeUInt16BE(2, s + 6); // segCountX2
  b.writeUInt16BE(2, s + 8);
  b.writeUInt16BE(0, s + 10);
  b.writeUInt16BE(0, s + 12);
  b.writeUInt16BE(0xffff, s + 14); // endCode
  b.writeUInt16BE(0, s + 16);
  b.writeUInt16BE(0xffff, s + 18); // startCode
  b.writeUInt16BE(1, s + 20); // idDelta
  b.writeUInt16BE(0, s + 22); // idRangeOffset
  return b;
})();
const MIN_POST = (() => {
  const b = Buffer.alloc(32);
  b.writeUInt32BE(0x00030000, 0);
  return b;
})();

function checksum(b) {
  let sum = 0;
  const n = Math.ceil(b.length / 4) * 4;
  const p = b.length === n ? b : Buffer.concat([b, Buffer.alloc(n - b.length)]);
  for (let i = 0; i < n; i += 4) sum = (sum + p.readUInt32BE(i)) >>> 0;
  return sum;
}

function buildSfnt(tables) {
  const tags = Object.keys(tables).sort();
  const n = tags.length;
  let es = 0;
  while (1 << (es + 1) <= n) es++;
  const dir = Buffer.alloc(12 + n * 16);
  dir.writeUInt32BE(0x00010000, 0);
  dir.writeUInt16BE(n, 4);
  dir.writeUInt16BE((1 << es) * 16, 6);
  dir.writeUInt16BE(es, 8);
  dir.writeUInt16BE(n * 16 - (1 << es) * 16, 10);
  let off = dir.length;
  const bodies = [];
  tags.forEach((tag, i) => {
    const data = tables[tag];
    const r = 12 + i * 16;
    dir.write(tag.padEnd(4, " "), r, "latin1");
    dir.writeUInt32BE(checksum(data), r + 4);
    dir.writeUInt32BE(off, r + 8);
    dir.writeUInt32BE(data.length, r + 12);
    const pad = (4 - (data.length % 4)) % 4;
    bodies.push(data, Buffer.alloc(pad));
    off += data.length + pad;
  });
  const file = Buffer.concat([dir, ...bodies]);
  const headOff = dir.readUInt32BE(12 + tags.indexOf("head") * 16 + 8);
  file.writeUInt32BE((0xb1b0afba - checksum(file)) >>> 0, headOff + 8);
  return file;
}
