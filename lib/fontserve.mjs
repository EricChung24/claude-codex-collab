// 本機伺服器提供內附的字型檔（啟動頁、儀表板用）：GET /font/huninn.ttf、/font/sg-400.ttf…
// 字型不是秘密，不需要通行碼；只讀工具資料夾 fonts/ 裡固定的那一個檔案。

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fonts");
// 只提供這幾個固定的檔案，網址對不到就不理
export const FONT_FILES = {
  "huninn.ttf": "Huninn-Regular.ttf",
  "sg-400.ttf": "SpaceGrotesk-Regular.ttf",
  "sg-500.ttf": "SpaceGrotesk-Medium.ttf",
  "sg-700.ttf": "SpaceGrotesk-Bold.ttf",
  "jbm-400.ttf": "JetBrainsMono-Regular.ttf",
  "jbm-600.ttf": "JetBrainsMono-SemiBold.ttf",
};
const cached = new Map();

/** 是字型的網址就回應並回傳 true */
export function serveFont(req, res) {
  const u = String(req.url ?? "").split("?")[0];
  const m = /^\/font\/([a-z0-9-]+\.ttf)$/.exec(u);
  const file = m && Object.hasOwn(FONT_FILES, m[1]) ? FONT_FILES[m[1]] : null;
  if (req.method !== "GET" || !file) return false;
  try {
    if (!cached.has(file)) cached.set(file, readFileSync(path.join(DIR, file)));
    res.writeHead(200, { "content-type": "font/ttf", "cache-control": "public, max-age=604800", "x-content-type-options": "nosniff", "access-control-allow-origin": "null" });
    res.end(cached.get(file));
  } catch {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("字型檔不見了（fonts/" + file + "），會改用電腦內建字型");
  }
  return true;
}
