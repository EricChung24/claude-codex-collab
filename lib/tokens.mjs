// ── 色票（design tokens）：整個 SoCollab 只從這裡拿顏色 ─────────
// 比喻：油漆行的色卡。每一面牆（儀表板、啟動頁、介紹頁、PDF）都只能從這一本色卡挑，
// 不會再各自調出「差不多但不一樣」的顏色。
//
// 方向（瑞士／編輯風格）：乾淨、留白、克制用色。
//   - 一個主色：SoCollab logo 的靛紫色。主按鈕、選取中、連結用它；其他地方不搶戲
//   - 中性灰帶一點 logo 的深藍：底色、面板、邊線、文字各分幾層，靠層次分開，不靠發光
//   - 少量語意色：成功、警告、錯誤、資訊（資訊用 logo 的薄荷綠）
//   - 模組、分支、標籤用同一組 8 色：亮度和飽和度一樣，只換色相，排在一起不會有誰特別刺眼
//   - 三位 AI 的顏色（橘、藍、紫）只用在名字和小記號；像素角色本身的顏色不動（在 pixel.mjs）
//   - 深色、淺色各一套；文字對比都過 WCAG AA（scripts/test-colors.mjs 會算）
//
// 顏色用 OKLCH 寫（亮度 L、彩度 C、色相 H），亮度一樣看起來就一樣亮，方便調出一整組協調的顏色；
// 程式在這裡換算成 #rrggbb 給 CSS、SVG 和 PDF 用。
// 其他檔案不准寫死色碼：要顏色就用 CSS 變數 var(--…)，PDF 用 PRINT。

// ── OKLCH → sRGB ──
function oklchToRgb(L, C, H) {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h), b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return lin.map((x) => {
    const v = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.max(x, 0) ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, v)) * 255);
  });
}
/** OKLCH → "#rrggbb"（超出色域的會被夾回去） */
export function oklch(L, C, H) {
  return "#" + oklchToRgb(L, C, H).map((x) => x.toString(16).padStart(2, "0")).join("");
}
/** "#rrggbb" → [r, g, b]（0–255） */
export const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** WCAG 對比值（1–21） */
export function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bb] = hexRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bb;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// ── 色相 ──
const HUE = { neutral: 265, accent: 274, mint: 178, success: 152, warning: 72, danger: 25, claude: 48, codex: 252, gemini: 300 };
/** 模組、分支、標籤用的 8 個色相（橘、青、紫、綠、黃、粉、藍、藍綠） */
const CAT_HUES = [48, 205, 300, 150, 88, 350, 258, 178];

function build(mode) {
  const dark = mode === "dark";
  const N = (L, C) => oklch(L, C, HUE.neutral);
  const t = dark
    ? {
        bg: N(0.165, 0.014), "bg-2": N(0.14, 0.014), surface: N(0.205, 0.015), "surface-2": N(0.235, 0.016), "surface-3": N(0.27, 0.017),
        border: N(0.305, 0.016), "border-strong": N(0.39, 0.018),
        fg: N(0.955, 0.006), "fg-2": N(0.78, 0.014), "fg-3": N(0.67, 0.016),
        accent: oklch(0.56, 0.2, HUE.accent), "accent-hover": oklch(0.51, 0.2, HUE.accent), "accent-text": oklch(0.78, 0.12, HUE.accent), "on-accent": "#ffffff",
        mint: oklch(0.82, 0.12, HUE.mint),
        success: oklch(0.8, 0.14, HUE.success), warning: oklch(0.84, 0.13, HUE.warning), danger: oklch(0.74, 0.15, HUE.danger), info: oklch(0.82, 0.12, HUE.mint),
        "danger-solid": oklch(0.58, 0.19, HUE.danger), "on-solid": "#ffffff",
        claude: oklch(0.8, 0.13, HUE.claude), codex: oklch(0.78, 0.11, HUE.codex), gemini: oklch(0.77, 0.13, HUE.gemini), custom: oklch(0.8, 0.14, HUE.success),
        "shadow-color": "#000000",
      }
    : {
        bg: N(0.982, 0.003), "bg-2": N(0.962, 0.004), surface: "#ffffff", "surface-2": N(0.968, 0.004), "surface-3": N(0.94, 0.006),
        border: N(0.905, 0.007), "border-strong": N(0.83, 0.01),
        fg: N(0.25, 0.035), "fg-2": N(0.44, 0.022), "fg-3": N(0.52, 0.018),
        accent: oklch(0.48, 0.24, HUE.accent), "accent-hover": oklch(0.43, 0.22, HUE.accent), "accent-text": oklch(0.47, 0.22, HUE.accent), "on-accent": "#ffffff",
        mint: oklch(0.52, 0.1, HUE.mint),
        success: oklch(0.5, 0.12, HUE.success), warning: oklch(0.53, 0.11, HUE.warning), danger: oklch(0.52, 0.18, HUE.danger), info: oklch(0.5, 0.09, HUE.mint),
        "danger-solid": oklch(0.53, 0.19, HUE.danger), "on-solid": "#ffffff",
        claude: oklch(0.55, 0.15, HUE.claude), codex: oklch(0.5, 0.15, HUE.codex), gemini: oklch(0.5, 0.18, HUE.gemini), custom: oklch(0.5, 0.12, HUE.success),
        "shadow-color": N(0.25, 0.035),
      };
  CAT_HUES.forEach((h, i) => { t[`cat-${i + 1}`] = dark ? oklch(0.77, 0.115, h) : oklch(0.52, 0.12, h); });
  return t;
}
export const TOKENS = { dark: build("dark"), light: build("light") };
/** PDF 和其他印在白紙上的東西：淺色那一套 */
export const PRINT = { ...TOKENS.light, page: "#ffffff", ink: TOKENS.light.fg };
// PDF 的淺底色塊（提示框、表格斑馬紋、架構圖的方塊）：同色相、很淡
for (const k of ["accent", "info", "success", "warning", "danger", "claude", "codex", "gemini"]) PRINT[`${k}-soft`] = oklch(0.965, 0.022, HUE[k === "info" ? "mint" : k]);
PRINT["brand-navy"] = oklch(0.22, 0.07, 264); // logo 的深藍字，PDF 表頭用
/** 模組／分支／標籤的 8 色（CSS 變數，深淺色自動切換） */
export const CAT_VARS = CAT_HUES.map((_, i) => `var(--cat-${i + 1})`);
export const CAT_PRINT = CAT_HUES.map((_, i) => PRINT[`cat-${i + 1}`]);

const decl = (t) => Object.entries(t).map(([k, v]) => `--${k}: ${v};`).join(" ");
const mix = (v, p, to = "transparent") => `color-mix(in oklab, var(--${v}) ${p}%, ${to})`;

// 舊的變數名稱（各檔案早就在用的）都接到新的色票上，畫面一次換掉
const ALIASES = `
    --ink: var(--fg); --muted: var(--fg-2); --faint: var(--fg-3);
    --line: var(--border); --line2: var(--border-strong); --line-2: var(--border-strong);
    --card: var(--surface); --card-solid: var(--surface); --panel: var(--surface); --panel-2: var(--surface-2);
    --surface-hi: var(--surface-2); --well: var(--bg-2); --hi-line: transparent; --bg2: var(--bg-2);
    --text: var(--fg); --warn: var(--warning); --dim: var(--fg-3); --chip: var(--surface-2);
    /* 原本的「玻璃」和「發光」改成平的：這幾個變數有的被用在好幾層背景裡，所以要寫成漸層的樣子才合法 */
    --glass: linear-gradient(var(--surface), var(--surface));
    --glass-fill: linear-gradient(var(--surface), var(--surface)) padding-box;
    --edge: linear-gradient(var(--border), var(--border)) border-box;
    --edge-soft: linear-gradient(var(--border), var(--border)) border-box;
    --corners: linear-gradient(transparent, transparent); --glow: transparent;
    --primary: var(--accent); --primary-2: var(--accent-hover); --on-bright: var(--on-accent);
    --ok: var(--success); --bad: var(--danger); --stop: var(--danger-solid);
    --plan: var(--accent-text); --code: var(--info); --review: var(--warning);
    --claude-hi: var(--claude); --claude-soft: ${mix("claude", 12)};
    --codex-hi: var(--codex); --codex-violet: var(--gemini); --codex-soft: ${mix("codex", 12)};
    --gemini-hi: var(--gemini); --gemini-soft: ${mix("gemini", 12)};
    --bot: var(--custom); --bot-soft: ${mix("custom", 12)};
    --accent-soft: ${mix("accent", 14)}; --success-soft: ${mix("success", 14)}; --warning-soft: ${mix("warning", 16)}; --danger-soft: ${mix("danger", 14)}; --info-soft: ${mix("info", 14)};
    --hud: var(--accent-text); --hud-c: var(--accent-text); --hud-dim: var(--border); --fm-ref: var(--info);
    --overlay: ${mix("shadow-color", 55)};
    --sh-1: 0 1px 2px ${mix("shadow-color", 12)}, 0 8px 24px -16px ${mix("shadow-color", 30)};
    --sh-2: 0 2px 8px ${mix("shadow-color", 14)}, 0 20px 48px -24px ${mix("shadow-color", 40)};
    --ring: 0 0 0 3px ${mix("accent", 35)};`;

/**
 * 元件層（瑞士／編輯風格）：平的面、一條細邊線、不發光；按鈕只有三種
 *   主要：靛紫實心（開始、結案、確定）
 *   次要：淡灰底＋邊線（大部分按鈕）
 *   幽靈：沒有底，滑過才出現淡底（上方工具列、圖示按鈕）
 * 危險的動作（緊急停止、刪除）用紅色實心。用 !important 是因為舊的樣式層很多、選擇器又很細，這一層要說了算。
 */
const COMPONENTS_CSS = `
  /* ── 元件（lib/tokens.mjs）── */
  .btn { background: var(--surface-2) !important; background-image: none !important; color: var(--fg) !important; border: 1px solid var(--border-strong) !important; box-shadow: none !important; text-shadow: none !important; }
  .btn:hover:not(:disabled) { background: var(--surface-3) !important; border-color: var(--fg-3) !important; }
  .btn.primary, .btn.ok, .btn.go, .btn.main { background: var(--accent) !important; color: var(--on-accent) !important; border-color: var(--accent) !important; }
  .btn.primary:hover:not(:disabled), .btn.ok:hover:not(:disabled), .btn.go:hover:not(:disabled), .btn.main:hover:not(:disabled) { background: var(--accent-hover) !important; border-color: var(--accent-hover) !important; }
  .tbtn, .btn.ib, button.copy { background: transparent !important; background-image: none !important; color: var(--fg-2) !important; border: 1px solid transparent !important; box-shadow: none !important; text-shadow: none !important; }
  .tbtn:hover:not(:disabled), .btn.ib:hover:not(:disabled), button.copy:hover { background: var(--surface-2) !important; color: var(--fg) !important; }
  .tbtn.hot { color: var(--accent-text) !important; border-color: var(--border) !important; }
  .btn.danger, .btn.bad, button.stop { background: var(--danger-solid) !important; background-image: none !important; color: var(--on-solid) !important; border: 1px solid var(--danger-solid) !important; box-shadow: none !important; }
  .btn.warn { color: var(--warning) !important; }
  .btn:disabled, .tbtn:disabled, button.stop:disabled { opacity: .5; }
  /* 標題和品牌字不發光 */
  .brand .c1, .brand .c2, .brand .c3, h1, h2 { text-shadow: none !important; }
  /* 淺色模式：星空和掃描線這些只適合深色的背景效果關掉 */
  :root[data-theme="light"] canvas.sky, :root[data-theme="light"] .sky, :root[data-theme="light"] #sky { display: none !important; }
  @media (prefers-color-scheme: light) { :root:not([data-theme="dark"]) canvas.sky, :root:not([data-theme="dark"]) .sky, :root:not([data-theme="dark"]) #sky { display: none !important; } }
  :root[data-theme="light"]::after, :root[data-theme="light"] body::after { display: none; }
  @media (prefers-color-scheme: light) { :root:not([data-theme="dark"])::after, :root:not([data-theme="dark"]) body::after { display: none; } }
  /* 輪到誰：平的卡片，邊線和淡淡一層換成那位 AI 的顏色（不再是一大片漸層和發光） */
  .agent { background: var(--surface) !important; border: 1px solid var(--border) !important; box-shadow: var(--sh-1) !important; }
  .agent.active { background: color-mix(in oklab, var(--tint, var(--accent)) 9%, var(--surface)) !important; border-color: color-mix(in oklab, var(--tint, var(--accent)) 60%, var(--border)) !important; }
  .brand img, .brandlogo img, img.logo { filter: none !important; }
  /* logo：深色主題用白字那張，淺色用深字那張 */
  .logo-on-light { display: none !important; }
  :root[data-theme="light"] .logo-on-dark { display: none !important; } :root[data-theme="light"] .logo-on-light { display: inline-block !important; }
  @media (prefers-color-scheme: light) { :root:not([data-theme="dark"]) .logo-on-dark { display: none !important; } :root:not([data-theme="dark"]) .logo-on-light { display: inline-block !important; } }
  /* 主題按鈕 */
  [data-theme-toggle] { cursor: pointer; }
  .pause { background: var(--surface-2) !important; background-image: none !important; color: var(--fg) !important; border: 1px solid var(--border-strong) !important; box-shadow: none !important; }
  .pause:not(:disabled):hover { background: var(--surface-3) !important; }
  .pause.on { background: var(--accent) !important; color: var(--on-accent) !important; border-color: var(--accent) !important; }
  .agent:not(.active) .emb-wrap { filter: saturate(.7) !important; }
  .theme-btn { background: transparent; border: 1px solid var(--border); color: var(--fg-2); border-radius: 999px; padding: 5px 12px; font: inherit; font-size: 14px; line-height: 1.2; }
  .theme-btn:hover { color: var(--fg); background: var(--surface-2); }
`;

/**
 * 放在每一頁 <style> 的最後面：先定義色票，再把舊變數接過來。
 * 主題：跟系統（深色／淺色），或照右上角按鈕存的選擇（html 的 data-theme）。
 */
export const TOKENS_CSS = `
  /* ── 色票（lib/tokens.mjs）── */
  :root, :root[data-x] { color-scheme: dark; ${decl(TOKENS.dark)} ${ALIASES} }
  @media (prefers-color-scheme: light) {
    :root:not([data-theme="dark"]), :root[data-x]:not([data-theme="dark"]) { color-scheme: light; ${decl(TOKENS.light)} }
  }
  :root[data-theme="light"], :root[data-x][data-theme="light"] { color-scheme: light; ${decl(TOKENS.light)} }
  :root[data-theme="dark"], :root[data-x][data-theme="dark"] { color-scheme: dark; ${decl(TOKENS.dark)} }
  html, body { background: var(--bg) !important; color: var(--fg); }
  ::selection { background: ${mix("accent", 30)}; }
  a { color: var(--accent-text); }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
${COMPONENTS_CSS}
`;

/** 主題切換：auto（跟系統）→ 淺色 → 深色。選擇存在瀏覽器，下次打開照用（在 <head> 先跑，不會閃一下） */
export const THEME_BOOT_JS = `(function(){try{var t=localStorage.getItem("socollab-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);}catch(e){}addEventListener("storage",function(e){if(e.key!=="socollab-theme")return;var v=e.newValue,d=document.documentElement;if(v==="light"||v==="dark")d.setAttribute("data-theme",v);else d.removeAttribute("data-theme");try{dispatchEvent(new Event("sotheme"));}catch(x){}});})();`;
export const THEME_TOGGLE_JS = String.raw`
(function () {
  var KEY = "socollab-theme";
  function cur() { var t = document.documentElement.getAttribute("data-theme"); return t === "light" || t === "dark" ? t : "auto"; }
  function label(t) {
    var en = !!(window.SoLang && SoLang.lang === "en");
    return t === "light" ? (en ? "Theme: light" : "主題：淺色") : t === "dark" ? (en ? "Theme: dark" : "主題：深色") : (en ? "Theme: auto" : "主題：跟系統");
  }
  function paint() { var b = document.querySelectorAll("[data-theme-toggle]"); for (var i = 0; i < b.length; i++) { b[i].textContent = label(cur()); b[i].setAttribute("translate", "no"); } }
  function set(t) {
    if (t === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", t);
    try { if (t === "auto") localStorage.removeItem(KEY); else localStorage.setItem(KEY, t); } catch (e) {}
    paint();
    try { window.dispatchEvent(new Event("sotheme")); } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-theme-toggle]");
    if (!b) return;
    e.preventDefault();
    var t = cur();
    set(t === "auto" ? "light" : t === "light" ? "dark" : "auto");
  });
  window.addEventListener("solang", paint);
  window.addEventListener("sotheme", paint);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paint); else paint();
})();
`;
/** 現在看到的是深色還是淺色（給畫布、SVG 這種不能用 CSS 變數的地方） */
export const THEME_IS_LIGHT_JS = `function soIsLight(){var t=document.documentElement.getAttribute("data-theme");if(t==="light")return true;if(t==="dark")return false;return !!(window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches);}`;
