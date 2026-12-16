// 本機伺服器提供粉圓體字型檔（啟動頁、儀表板用）：GET /font/huninn.ttf
// 字型不是秘密，不需要通行碼；只讀工具資料夾 fonts/ 裡固定的那一個檔案。

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fonts", "Huninn-Regular.ttf");
let cached = null;

/** 是字型的網址就回應並回傳 true */
export function serveFont(req, res) {
  const u = String(req.url ?? "").split("?")[0];
  if (req.method !== "GET" || u !== "/font/huninn.ttf") return false;
  try {
    cached ??= readFileSync(FILE);
    res.writeHead(200, { "content-type": "font/ttf", "cache-control": "public, max-age=604800", "x-content-type-options": "nosniff", "access-control-allow-origin": "null" });
    res.end(cached);
  } catch {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("字型檔不見了（fonts/Huninn-Regular.ttf），會改用電腦內建字型");
  }
  return true;
}
