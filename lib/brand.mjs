// SoCollab 品牌：logo 和分頁圖示（檔案在 assets/，是專案擁有者的品牌素材，不在 MIT 授權範圍內）
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const asset = (name) => fileURLToPath(new URL(`../assets/${name}`, import.meta.url));
const dataUri = (name, type) => {
  try {
    return `data:${type};base64,${readFileSync(asset(name)).toString("base64")}`;
  } catch {
    return "";
  }
};

export const BRAND = "SoCollab";
/** 深色畫面用：字是白色的 logo（高 96px，頁首顯示約 32–40px） */
export const LOGO_LIGHT = dataUri("socollab-logo-light-96.png", "image/png");
/** 分頁圖示：只有 SC 標誌 */
export const MARK_ICON = dataUri("socollab-mark-64.png", "image/png");
/** PDF 封面用：白底 JPEG */
export const LOGO_JPEG_FILE = asset("socollab-logo.jpg");
/** <img> 標籤：沒有檔案時退回文字 */
export function logoImg(cls = "logo", h = 34) {
  return LOGO_LIGHT ? `<img class="${cls}" src="${LOGO_LIGHT}" alt="${BRAND}" height="${h}" width="${Math.round((h * 366) / 96)}">` : `<b class="${cls}">${BRAND}</b>`;
}
