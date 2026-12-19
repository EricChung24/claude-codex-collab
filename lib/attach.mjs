// ── 插話附件：把檔案或圖片交給 AI ─────────────────────────────
// 比喻：在交接簿旁邊夾一個資料袋。你拖進來的截圖、規格、範例檔都放進袋子
// （工作資料夾的 .collab/attachments/），插話裡寫上「請看袋子裡的某某檔案」，
// 下一棒的 AI 就會自己打開來看。袋子在 .collab 裡，不會被當成「改了哪些檔案」。

import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export const ATTACH_DIR = ".collab/attachments";
export const ATTACH_MAX = 8 * 1024 * 1024; // 一個檔案最多 8 MB
export const ATTACH_LIMIT = 60; // 一個工作資料夾最多放這麼多個附件

const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".svg"]);

/** 檔名只留安全的字：去掉資料夾、控制字元和奇怪符號，太長就截斷，保留副檔名 */
export function safeAttachName(name) {
  let base = String(name ?? "").replace(/\\/g, "/").split("/").pop() || "";
  base = base.normalize("NFC").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  base = base.replace(/[^\p{L}\p{N}._ -]/gu, "_").replace(/\s+/g, "_").replace(/^\.+/, "");
  if (!base || /^_*$/.test(base)) base = "file";
  let ext = path.extname(base).toLowerCase().replace(/[^a-z0-9.]/g, "").slice(0, 10);
  let stem = base.slice(0, base.length - path.extname(base).length) || "file";
  if (stem.length > 60) stem = stem.slice(0, 60);
  return stem + ext;
}

export const isImageName = (name) => IMAGE_EXT.has(path.extname(String(name)).toLowerCase());

/**
 * 存一個附件到 <工作資料夾>/.collab/attachments/。
 * 回傳 { ok, path: ".collab/attachments/<檔名>", name, size, image } 或 { ok: false, error }
 */
export function saveAttachment(workspace, name, buf, { lang = "zh", now = Date.now() } = {}) {
  const L = (zh, en) => (lang === "en" ? en : zh);
  if (!Buffer.isBuffer(buf) || !buf.length) return { ok: false, error: L("檔案是空的", "The file is empty") };
  if (buf.length > ATTACH_MAX) return { ok: false, error: L("檔案太大（最多 8 MB）", "The file is too big (8 MB max)") };
  const dir = path.join(workspace, ATTACH_DIR);
  mkdirSync(dir, { recursive: true });
  const have = existsSync(dir) ? readdirSync(dir).length : 0;
  if (have >= ATTACH_LIMIT) return { ok: false, error: L(`附件太多了（最多 ${ATTACH_LIMIT} 個）`, `Too many attachments (${ATTACH_LIMIT} max)`) };
  const clean = safeAttachName(name);
  const d = new Date(now);
  const stamp = [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, "0")).join("");
  let file = `${stamp}-${clean}`;
  for (let i = 2; existsSync(path.join(dir, file)); i++) file = `${stamp}-${i}-${clean}`;
  const full = path.join(dir, file);
  // 再確認一次真的在袋子裡（檔名已經清過，這只是保險）
  if (path.relative(dir, full).startsWith("..") || path.isAbsolute(path.relative(dir, full))) return { ok: false, error: L("檔名不對", "Bad file name") };
  writeFileSync(full, buf, { flag: "wx" });
  return { ok: true, path: `${ATTACH_DIR}/${file}`, name: clean, size: buf.length, image: isImageName(clean) };
}
