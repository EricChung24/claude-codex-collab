// ── GitHub Pages 介紹頁（docs/index.html 中文、docs/en.html 英文）─────────
// 由 scripts/build-pages.mjs 產生。真正的儀表板展示放在 demo.html／demo-en.html，介紹頁把它嵌在首屏。
//
// 設計（SoCollab 自己的樣子，不照抄別人的頁面）：
//   - 背景沿用儀表板的星空（lib/sky.mjs），三位像素角色站在產品視窗的上緣
//   - 大標題兩行，第二行用三位 AI 的顏色（橘、藍、紫）漸層
//   - 首屏只有一個主要按鈕（看線上展示），其他是安靜的文字連結
//   - 一段只講一件事：一輪怎麼走（可以點的步驟）→ 功能 → 金鑰安全 → 安裝
//   - 動態只有開頭一次淡入和角色本身的像素動畫；系統設定「減少動態效果」時全部不動
// 圖示：Lucide（ISC，見 lib/icons.mjs）。logo 是專案擁有者的品牌素材（不在 MIT 授權範圍內）。

import { LOGO_LIGHT, MARK_ICON, logoImg } from "./brand.mjs";
import { THEME_BOOT_JS, THEME_TOGGLE_JS, TOKENS, TOKENS_CSS } from "./tokens.mjs";
import { iconCss } from "./icons.mjs";
import { EMBLEM_CLAUDE, EMBLEM_CODEX, EMBLEM_GEMINI, MINI_CLAUDE, MINI_CODEX, MINI_GEMINI, PIXEL_CSS } from "./pixel.mjs";
import { SKY_CSS, SKY_HTML, SKY_JS } from "./sky.mjs";
import { FONT_FACE, FONT_MONO, FONT_UI } from "./theme.mjs";

const REPO = "https://github.com/EricChung24/socollab";

// 介紹頁最後一次照著功能清單核對過的版本。每次升版都要回來看一次介紹頁（功能卡、步驟、安裝說明）
// 有沒有跟上，核對完再把這裡改成新版號；scripts/test-landing.mjs 會檢查它跟 package.json 一樣，免得漏改。
export const LANDING_CHECKED = "0.28.0";

// 介紹頁、README 中英文都要提到的功能（每項：中文說法、英文說法）。新增一個大功能時加在這裡，測試會檢查四個地方都有寫。
export const LANDING_FEATURES = [
  ["PM", "PM"],
  ["規格書", "spec"],
  ["案號", "case ID"],
  ["模組", "module"],
  ["子代理", "sub-agent"],
  ["版本點", "version point"],
  ["退回", "roll back"],
  ["分支圖", "branch graph"],
  ["API key", "API key"],
  ["skill", "skill"],
  ["品質守門", "quality guard"],
  ["where", "where"],
  ["檔案架構", "file map"],
  ["留意見", "comment"],
  ["截圖", "screenshot"],
  ["自訂 AI", "custom AI"],
  ["沒額度", "quota"],
  ["學習模式", "learning mode"],
  ["PDF", "PDF"],
  ["淺色", "light"],
  ["蜂群", "swarm"],
  ["資安防護", "security mode"],
];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ico = (n) => `<span class="ico ico-${n}" aria-hidden="true"></span>`;

const T = {
  zh: {
    lang: "zh-Hant",
    title: "SoCollab：讓終端機 AI 輪流合作，做到驗收通過",
    desc: "SoCollab 讓 Claude Code、Codex、Gemini CLI 一位規劃審查、一位動手寫，做到驗收通過為止，瀏覽器儀表板即時看進度。",
    skip: "跳到內容",
    nav: { demo: "線上展示", launcher: "啟動頁", report: "範例報告", other: "English", otherLabel: "Switch to English", start: "開始使用" },
    pill: "更新紀錄",
    h1a: "交給 AI 輪流做，",
    h1b: "做到驗收通過為止",
    sub: "一位規劃和審查，一位動手寫。Claude Code、Codex、Gemini CLI 都能上場，你在瀏覽器裡看他們交棒。",
    cta: "看線上展示",
    mac: "Mac 安裝",
    win: "Windows 安裝",
    gh: "GitHub",
    win_title: "SoCollab 儀表板",
    win_badge: "重播一次真實紀錄",
    win_open: "整頁打開",
    frame: "SoCollab 儀表板展示：重播一次示範任務",
    works: "能上場的終端機 AI",
    ais: [
      ["claude", "Claude Code", "npm i -g @anthropic-ai/claude-code"],
      ["codex", "Codex", "npm i -g @openai/codex"],
      ["gemini", "Gemini CLI", "npm i -g @google/gemini-cli"],
    ],
    flowKicker: "一輪怎麼走",
    flowTitle: "像一個小團隊在交棒",
    flowSub: "每一棒做完才換人，誰在做、做到哪，儀表板都看得到。點下面的步驟看看。",
    steps: [
      ["讀規則", "claude", "兩位都先讀 RULES.md 並簽名", "規則講好只在工作資料夾裡動、不碰密碼、不連外部服務。沒簽名就不開工。", "RULES-ACK"],
      ["規劃", "claude", "主管寫計畫", "Claude 把你的目標拆成步驟和驗收標準，任務依功能分模組，每項都有案號：A01 是畫面、B01 是後端、C01 是測試…。", "PLAN.md 寫好了，交給 Codex"],
      ["實作", "codex", "工程師動手做", "Codex 照計畫寫程式。設了子代理就分成幾份，每份標好模組和案號，有依賴的排第 2 批。做完自動存一個版本點。", "改了 3 個檔案 · 子代理 2 份 · 存了版本 #3"],
      ["審查", "claude", "主管驗收", "Claude 看改了哪幾行、跑檢查。不合格就寫清楚哪裡要改，退回給工程師。你也可以在差異上點某一行留意見。", "還差一項：A02 日期格式"],
      ["通過", "claude", "改到通過為止", "修好再送審，直到主管回覆 APPROVED。最後寫交接文件和 PDF 結案報告。", "APPROVED"],
    ],
    featKicker: "做得到的事",
    featTitle: "從需求到結案，都在同一個畫面",
    feats: [
      ["message-circle", "PM 對話框", "隨時問 PM 現在在做什麼，或請它轉告正在工作的 AI 改方向。PM 只能看，不會改檔案。", "pm"],
      ["refresh-cw", "沒額度自動換手", "某位 AI 沒額度時，換同一個 AI 的其他帳號，或換另一個 AI 接手。", ""],
      ["scroll-text", "規格書和案號模組", "PM 先細問、寫出規格書，或直接餵 PRD。任務依功能分模組：A01 畫面、B01 後端、C01 資料…，案號固定不變。", "ids"],
      ["split", "子代理分工和標籤", "每一份都標好模組、角色、負責的案號。有依賴的分批做；打開流水線，等的那份一做完就開工、不用整批等。兩份改到同一個檔案時留負責那個檔案的那份。", "split"],
      ["history", "版本點和退回", "每一棒有改檔案就自動存一版，按「版本」看每一版改了什麼；做壞了先冷卻，再退回到某一版。存在專案自己的 .collab，不碰你的 git。", "vers"],
      ["git-graph", "分支圖", "像 VS Code 那樣一列一個提交：左邊彩色線是分支和合併，分支名和 tag 標成小膠囊。點一列看改了哪些檔案和逐行差異。只讀你的 git，不切分支、不提交。", ""],
      ["network", "檔案架構節點圖", "工作資料夾畫成一張節點圖：資料夾、檔案、誰引用誰，這次改過的標顏色，也能只看某個模組。", ""],
      ["message-square", "差異上直接留意見", "打開某個檔案改了哪幾行，點任何一行寫意見，攢好幾則一起交給下一棒。", ""],
      ["paperclip", "插話附檔案和截圖", "插話時附上檔案或貼上截圖，下一棒的 AI 會打開來看。切到別的視窗時，分頁標題會顯示做完幾棒。", ""],
      ["bot", "自訂 AI", "填一行「名字=指令」，別的終端機 AI 也能上場規劃審查或實作，角色是綠色小機器人。", ""],
      ["file-check", "PDF 結案報告", "按結案就寫交接文件，存一份實務格式的 PDF 報告，在你的電腦上產生。", "pdf"],
      ["book-open", "學習模式", "每一棒做完，PM 用白話說明改了什麼、為什麼，再教一個觀念。", ""],
      ["flask-conical", "品質守門（要用再打開）", "預設關閉，流程不變；打開後每一棒實作完跑測試，沒過就不能驗收；也標出改到別的模組的檔案、找重複的程式碼，要求 AI 寫精簡。", ""],
      ["puzzle", "AI 自己挑 skill（要用再打開）", "預設關閉，流程不變；在啟動頁打開後，規劃時看專案和你電腦上有哪些 skill（某類工作的做法說明書），每項任務配一份，動手的 AI 會拿到內容。缺的時候只從可信來源找，先掃描風險和授權，你在儀表板按了才裝。", ""],
      ["users", "蜂群模式（要用再打開）", "預設關閉，流程不變；打開後，規劃的 AI 當女王照模組派工蜂，每隻只拿自己模組的檔案，改到別的模組不放回；做完跑模組測試，全部做完再跑整套。同時最多 4 隻。", ""],
      ["shield-check", "資安防護（要用再打開）", "預設關閉，流程不變；打開後，sudo、git push、發佈套件這類危險指令先停下來問你，拿掉指向專案外面的捷徑，送出前遮掉金鑰，標出新套件，審查多做資安檢查。限制寫在 README。", ""],
      ["key-round", "更新不丟設定、API key 選用", "帳號、啟動頁的選項、選的模型、範本都放在家目錄，git pull 或換 ZIP 都不會丟，node collab.mjs where 看存在哪。沒有方案時可以選用 API key：金鑰放電腦的保險箱、只顯示末四碼、有用量上限。", ""],
      ["globe", "中文和英文", "介面、訊息、規則和 PDF 報告都能切換繁體中文或英文，選一次就記住；英文模式全英文。", ""],
      ["moon", "深色、淺色、跟系統", "一套重新設計的配色：主色是商標的靛紫，按鈕只有三種樣式，標籤和模組用同一組顏色，文字對比都過 WCAG AA。右上角切換深色、淺色或跟著電腦。", ""],
    ],
    pmQ: "現在做到哪裡了？",
    pmA: "Codex 正在做第 2 項：顯示今天日期。做完會交給 Claude 驗收。",
    pdfLink: "看範例 PDF",
    versRows: [[3, "第 6 棒 · Codex 實作", true], [2, "第 4 棒 · Codex 實作"], [1, "AI 動手前（起點）"]],
    versNow: "現在",
    versBack: "退回",
    safeKicker: "金鑰和安全",
    safeTitle: "你的帳號，SoCollab 不碰",
    safeSub: "預設用你已經登入好的終端機 AI 和你自己的方案額度，不需要 API key；API key 模式要你自己打開才會用。",
    never: "SoCollab 絕不會",
    neverList: ["讀取或保存你的密碼", "把 API key 寫進專案、日誌或報告（選用的金鑰放在電腦的保險箱，只顯示末四碼）", "把儀表板開到網路上（只在這台電腦的 127.0.0.1）", "自動把成果發佈到網路，要你自己按才會上傳", "動你自己的 git，或把版本點推送到網路上", "沒經過你打開，就用 API key 按用量計費"],
    ask: "會先停下來問你",
    askList: ["動到 .env、金鑰、雲端帳號設定", "一次刪掉很多檔案"],
    codeCap: "給 AI 的子程序預設會拿掉這些環境變數",
    codeLines: [["ANTHROPIC_API_KEY", "拿掉"], ["OPENAI_API_KEY", "拿掉"], ["CODEX_API_KEY", "拿掉"]],
    codeFoot: "儀表板只聽 127.0.0.1",
    getTitle: "不用 npm install，下載就能跑",
    getSub: "需要 Node.js 20 以上，和至少一個登入好的終端機 AI。",
    getMac: ["Mac", "7 個步驟，從裝 Node.js 開始", "#mac-快速開始"],
    getWin: ["Windows", "6 個步驟，用 PowerShell", "#windows-快速開始"],
    getGit: "已經會用 git",
    copy: "複製",
    copied: "已複製",
    foot: "讓終端機 AI 輪流合作的小工具。",
    footLinks: [["線上展示", "demo"], ["啟動頁預覽", "launcher.html"], ["範例 PDF 報告", "report.pdf"], ["更新紀錄", REPO + "/blob/main/CHANGELOG.md"], ["MIT 授權", REPO + "/blob/main/LICENSE"], ["GitHub", REPO]],
    readme: REPO + "#",
    changelog: REPO + "/blob/main/CHANGELOG.md",
    demo: "demo.html",
    other: "en.html",
    otherCode: "en",
  },
  en: {
    lang: "en",
    title: "SoCollab: terminal AIs take turns until the work passes review",
    desc: "SoCollab has Claude Code, Codex and Gemini CLI take turns: one plans and reviews, one builds, until the work passes. Watch it live in a browser dashboard.",
    skip: "Skip to content",
    nav: { demo: "Live demo", launcher: "Launcher", report: "Sample report", other: "Chinese", otherLabel: "Switch to Traditional Chinese", start: "Get started" },
    pill: "Changelog",
    h1a: "Two AIs take turns",
    h1b: "until the work passes",
    sub: "One plans and reviews, the other builds. Claude Code, Codex and Gemini CLI can all play, and you watch the hand-overs in your browser.",
    cta: "Watch the live demo",
    mac: "Mac install",
    win: "Windows install",
    gh: "GitHub",
    win_title: "SoCollab dashboard",
    win_badge: "Replaying a real run",
    win_open: "Open full page",
    frame: "SoCollab dashboard demo: a replay of a sample task",
    works: "Terminal AIs that can play",
    ais: [
      ["claude", "Claude Code", "npm i -g @anthropic-ai/claude-code"],
      ["codex", "Codex", "npm i -g @openai/codex"],
      ["gemini", "Gemini CLI", "npm i -g @google/gemini-cli"],
    ],
    flowKicker: "How a round goes",
    flowTitle: "Like a small team passing the baton",
    flowSub: "Each turn finishes before the next one starts, and the dashboard shows who is working and how far they got. Tap a step below.",
    steps: [
      ["Rules", "claude", "Both read RULES.md and sign it", "The rules say: work only in the workspace, no passwords, no outside services. Nobody starts until they sign.", "RULES-ACK"],
      ["Plan", "claude", "The lead writes a plan", "Claude breaks your goal into steps and acceptance checks. Tasks are grouped into modules by function, each with a case ID: A01 for screens, B01 for the back end, C01 for tests…", "PLAN.md ready, over to Codex"],
      ["Build", "codex", "The engineer builds it", "Codex writes the code from the plan. With sub-agents set, the work splits into labelled parts; parts that depend on others run in a second wave. A version point is saved when the turn ends.", "3 files changed · 2 sub-agents · version #3 saved"],
      ["Review", "claude", "The lead checks the work", "Claude reads the changed lines and runs checks. If something is missing, it says exactly what and sends it back. You can also click a line in the diff and leave a comment.", "One left: A02 date format"],
      ["Pass", "claude", "Fix until it passes", "Fixes go back for review until the lead replies APPROVED. Then a hand-over note and a PDF close-out report are written.", "APPROVED"],
    ],
    featKicker: "What it does",
    featTitle: "From the first request to the close-out, on one screen",
    feats: [
      ["message-circle", "PM chat", "Ask the PM what's happening, or have it pass a change of direction to the AI at work. The PM can look but never edits files.", "pm"],
      ["refresh-cw", "Switches when quota runs out", "When an AI runs out of quota, it moves to another account of the same AI, or another AI takes over.", ""],
      ["scroll-text", "Specs and module case IDs", "The PM asks questions and writes a spec, or you feed it a PRD. Tasks are grouped into modules by function: A01 screens, B01 back end, C01 data…, and IDs never change.", "ids"],
      ["split", "Sub-agents with labels", "Every part is labelled with its module, role and case IDs. Parts that depend on others run in waves; with the pipeline on, a part starts as soon as the parts it needs are done. When two parts change one file, the part that owns it wins.", "split"],
      ["history", "Version points and rollback", "Every turn that changes files saves a version; press \"Versions\" to see what each one changed. If something breaks, cool down and roll back to a version. Kept in the project's own .collab, never in your git.", "vers"],
      ["git-graph", "Branch graph", "One commit per row, like VS Code: colored lines show branches and merges, and branch names and tags sit in small pill labels. Click a row in the branch graph to see the files and line-by-line changes. It only reads your git; it never switches branches or commits.", ""],
      ["network", "File map", "The work folder drawn as a node map: folders, files and what references what, with this task's changes in color. You can show one module at a time.", ""],
      ["message-square", "Comments on the diff", "Open the lines a file changed, click any line to write a comment, and send a few together to the next turn.", ""],
      ["paperclip", "Attach files and screenshots", "Attach a file or paste a screenshot when you interject, and the next AI opens it. When you're in another window, the tab title shows how many turns finished.", ""],
      ["bot", "Custom AIs", "Add one line, \"name=command\", and another terminal AI can plan, review or build too. It shows up as a little green robot.", ""],
      ["file-check", "PDF close-out report", "Closing the project writes a hand-over note and a practical PDF report, made on your own computer.", "pdf"],
      ["book-open", "Learning mode", "After each turn the PM explains in plain words what changed and why, then teaches one idea.", ""],
      ["flask-conical", "Quality guard (opt-in)", "Off by default, so the flow doesn't change. Once on, tests run after every build and nothing is signed off until they pass; changes to another module's files are flagged, duplicate code is found, and the AIs are asked for lean code.", ""],
      ["puzzle", "AIs pick their own skills (opt-in)", "Off by default, so the flow doesn't change. Turn it on in the launcher and, while planning, the AI checks which skills (how-to guides for a kind of work) the project and your computer have, gives each task one, and the AI doing it gets the guide. Missing ones are only looked up in trusted sources, scanned for risk and license, and installed after you press Install on the dashboard.", ""],
      ["users", "Swarm mode (opt-in)", "Off by default, so the flow doesn't change. Once on, the planning AI acts as the queen and sends workers by module; each gets only its own module's files, and changes to another module aren't put back. Module tests run as each lands, then the full suite. At most 4 at once.", ""],
      ["shield-check", "Security mode (opt-in)", "Off by default, so the flow doesn't change. Once on, dangerous commands like sudo, git push or publishing a package stop and ask you, links pointing outside the project are removed, keys are hidden before tickets go out, new packages are flagged, and the review adds a security check. The limits are in the README.", ""],
      ["key-round", "Settings survive updates, optional API key", "Accounts, the launcher's choices, picked models and templates live in your home folder, so git pull or a new ZIP never loses them; node collab.mjs where shows where. No plan? Use an API key: it goes into your computer's own safe, only its last 4 characters are shown, and a usage limit stops the run.", ""],
      ["globe", "Chinese and English", "The interface, messages, rules and PDF report switch between Traditional Chinese and English, and your choice is remembered. English mode is fully English.", ""],
      ["moon", "Dark, light or system", "A redesigned color palette: the indigo from the logo as the main color, buttons in only three styles, one shared set of colors for tags and modules, and text contrast that passes WCAG AA. Switch between dark, light or your computer's setting at the top right.", ""],
    ],
    pmQ: "Where are we now?",
    pmA: "Codex is on item 2: show today's date. Claude reviews it next.",
    pdfLink: "See a sample PDF",
    versRows: [[3, "Turn 6 · Codex build", true], [2, "Turn 4 · Codex build"], [1, "Before the AIs started"]],
    versNow: "now",
    versBack: "Roll back",
    safeKicker: "Keys and safety",
    safeTitle: "Your accounts stay yours",
    safeSub: "By default it uses the terminal AIs you're already signed in to and your own plan's quota. No API key needed; API key mode only runs if you turn it on.",
    never: "SoCollab never",
    neverList: ["Reads or stores your passwords", "Writes an API key into the project, logs or reports (an optional key goes into your computer's own safe and only its last 4 characters are shown)", "Opens the dashboard to the network (it listens on 127.0.0.1 only)", "Publishes your work online unless you press the button yourself", "Touches your own git or pushes version points online", "Bills you per use through an API key unless you turned that on"],
    ask: "It stops and asks first",
    askList: ["Before touching .env, keys or cloud account settings", "Before deleting many files at once"],
    codeCap: "Removed from the AIs' child processes by default",
    codeLines: [["ANTHROPIC_API_KEY", "removed"], ["OPENAI_API_KEY", "removed"], ["CODEX_API_KEY", "removed"]],
    codeFoot: "The dashboard listens on 127.0.0.1 only",
    getTitle: "No npm install. Download it and run it.",
    getSub: "You need Node.js 20 or newer and at least one terminal AI you're signed in to.",
    getMac: ["Mac", "7 steps, starting with Node.js", "#mac-quick-start"],
    getWin: ["Windows", "6 steps in PowerShell", "#windows-quick-start"],
    getGit: "Already use git",
    copy: "Copy",
    copied: "Copied",
    foot: "A small tool that has terminal AIs take turns.",
    footLinks: [["Live demo", "demo"], ["Launcher preview", "launcher.html"], ["Sample PDF report", "report-en.pdf"], ["Changelog", REPO + "/blob/main/CHANGELOG.en.md"], ["MIT License", REPO + "/blob/main/LICENSE"], ["GitHub", REPO]],
    readme: REPO + "/blob/main/README.en.md",
    changelog: REPO + "/blob/main/CHANGELOG.en.md",
    demo: "demo-en.html",
    other: "index.html",
    otherCode: "zh-Hant",
  },
};

const EMB = { claude: EMBLEM_CLAUDE, codex: EMBLEM_CODEX, gemini: EMBLEM_GEMINI };
const MINI = { claude: MINI_CLAUDE, codex: MINI_CODEX, gemini: MINI_GEMINI };

/** 產生介紹頁。lang：zh 或 en；version：package.json 的版本 */
export function landingHtml(lang, version) {
  const t = T[lang];
  const me = lang === "zh" ? "zh" : "en";
  const readme = (hash) => (lang === "zh" ? t.readme + hash.slice(1) : t.readme + hash);
  const gitCmd = `git clone ${REPO}.git\ncd socollab\nnode collab.mjs ui`;
  const link = (href) => (href === "demo" ? t.demo : href);
  const feat = ([icon, name, text, extra]) => {
    let more = "";
    if (extra === "pm") more = `<div class="chat" aria-hidden="true"><p class="q">${esc(t.pmQ)}</p><p class="a">${esc(t.pmA)}</p></div>`;
    if (extra === "split") more = `<div class="split" aria-hidden="true"><span class="big">${MINI_CODEX}</span><span class="kid k1">${MINI_CODEX}</span><span class="kid k2">${MINI_CODEX}</span></div>`;
    if (extra === "ids") more = `<ul class="ids" aria-hidden="true"><li><b>A01</b><span></span></li><li><b>B01</b><span></span></li><li><b>C01</b><span></span></li></ul>`;
    if (extra === "vers") more = `<ul class="vers" aria-hidden="true">${t.versRows.map(([n, label, cur]) => `<li${cur ? ' class="cur"' : ""}><b>#${n}</b><span>${esc(label)}</span>${cur ? `<i>${esc(t.versNow)}</i>` : `<em>${ico("history")}${esc(t.versBack)}</em>`}</li>`).join("")}</ul>`;
    if (extra === "pdf") more = `<a class="more" href="${lang === "zh" ? "report.pdf" : "report-en.pdf"}">${esc(t.pdfLink)} ${ico("arrow-right")}</a>`;
    return `<article class="feat${extra === "pm" || extra === "split" || extra === "vers" ? " wide" : ""}"><h3>${ico(icon)}${esc(name)}</h3><p>${esc(text)}</p>${more}</article>`;
  };
  // 語言：跟儀表板展示頁用同一個記憶（localStorage socollab.lang）
  const head = `<script>(function(){try{var l=localStorage.getItem("socollab.lang");${me === "zh" ? 'if(!l&&/^en/i.test(navigator.language||""))l="en";' : ""}if(l&&l.indexOf("${me}")!==0)location.replace("${t.other}"+location.hash);}catch(e){}})();</script>`;

  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
${head}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<meta name="theme-color" content="${TOKENS.dark.bg}">
<script>${THEME_BOOT_JS}</script>
<link rel="icon" href="${MARK_ICON}">
<style>
${FONT_FACE}
${iconCss()}
${PIXEL_CSS}
${SKY_CSS}
:root {
  --sans: ${FONT_UI}; --mono: ${FONT_MONO};
  --wrap: 1120px; --ease: cubic-bezier(.2, .7, .2, 1);
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; color: var(--ink); font-family: var(--sans); font-size: 16px; line-height: 1.65; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
body::before { content: ""; position: fixed; inset: 0; z-index: -3; }
a { color: inherit; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 6px; }
.skip { position: absolute; left: 12px; top: -60px; background: var(--on-accent); color: var(--bg); padding: 8px 14px; border-radius: 8px; z-index: 10; }
.skip:focus { top: 12px; }
.wrap { width: min(var(--wrap), calc(100% - 40px)); margin: 0 auto; }

/* 導覽列 */
.nav { position: sticky; top: 0; z-index: 5; backdrop-filter: blur(14px) saturate(1.2); -webkit-backdrop-filter: blur(14px) saturate(1.2); background: linear-gradient(180deg, color-mix(in oklab, var(--bg) 78%, transparent), color-mix(in oklab, var(--bg) 42%, transparent)); border-bottom: 1px solid color-mix(in oklab, var(--accent) 8%, transparent); }
.nav .wrap { display: flex; align-items: center; gap: 22px; height: 64px; }
.nav .brand { display: inline-flex; align-items: center; }
.nav .brand img { height: 28px; width: auto; display: block; }
.nav .links { margin-left: auto; display: flex; align-items: center; gap: 22px; font-size: 14px; color: var(--muted); }
.nav .links a { text-decoration: none; transition: color .2s; }
.nav .links a:hover { color: var(--ink); }
.nav .lang { display: inline-flex; align-items: center; gap: 6px; }
.btn { display: inline-flex; align-items: center; gap: 8px; border-radius: 999px; text-decoration: none; font-weight: 600; white-space: nowrap; transition: transform .2s var(--ease), box-shadow .2s, background .2s; }
.btn.small { height: 36px; padding: 0 16px; font-size: 14px; }
.btn.main { height: 52px; padding: 0 26px; font-size: 16px; background: linear-gradient(180deg, var(--on-accent), var(--fg)); color: var(--bg); box-shadow: 0 0 0 1px color-mix(in oklab, var(--fg) 50%, transparent) inset, 0 10px 40px -8px color-mix(in oklab, var(--accent) 55%, transparent); }
.btn:hover { transform: translateY(-1px); }
.btn.main:hover { box-shadow: 0 0 0 1px color-mix(in oklab, var(--fg) 60%, transparent) inset, 0 14px 50px -8px color-mix(in oklab, var(--accent) 75%, transparent); }

/* 首屏 */
.hero { text-align: center; padding: 88px 0 0; position: relative; }
.hero::before { content: ""; position: absolute; left: 50%; top: -64px; width: min(1100px, 120vw); height: 620px; transform: translateX(-50%); pointer-events: none; z-index: -1;
  background: radial-gradient(closest-side at 50% 0%, color-mix(in oklab, var(--accent) 26%, transparent), transparent 70%), radial-gradient(closest-side at 28% 30%, color-mix(in oklab, var(--claude) 9%, transparent), transparent 70%), radial-gradient(closest-side at 74% 34%, color-mix(in oklab, var(--accent) 12%, transparent), transparent 70%); }
.pill { display: inline-flex; align-items: center; gap: 10px; height: 34px; padding: 0 8px 0 14px; border-radius: 999px; border: 1px solid var(--line-2); background: color-mix(in oklab, var(--surface) 60%, transparent); font-size: 13px; color: var(--muted); text-decoration: none; }
.pill b { color: var(--ink); font-weight: 600; font-family: var(--mono); font-size: 12.5px; }
.pill i { width: 1px; height: 14px; background: var(--line-2); }
.pill .ico { opacity: .7; }
.pill:hover { border-color: color-mix(in oklab, var(--accent) 45%, transparent); color: var(--ink); }
h1 { margin: 26px auto 0; font-size: clamp(40px, 7.4vw, 88px); line-height: 1.04; letter-spacing: -.035em; font-weight: 700; max-width: none; }
html[lang="zh-Hant"] h1 { letter-spacing: -.01em; line-height: 1.14; max-width: none; }
h1 span { display: block; text-wrap: balance; }
h1 .b { background: linear-gradient(92deg, var(--claude) 0%, var(--claude) 18%, var(--accent) 50%, var(--gemini) 78%, var(--gemini) 100%); -webkit-background-clip: text; background-clip: text; color: transparent; padding-bottom: .06em; }
.sub { margin: 22px auto 0; max-width: 34em; text-wrap: balance; color: var(--fg-2); font-size: clamp(16px, 1.9vw, 19px); }
.actions { margin-top: 34px; display: flex; flex-direction: column; align-items: center; gap: 18px; }
.quiet { display: flex; gap: 26px; flex-wrap: wrap; justify-content: center; font-size: 14px; color: var(--muted); }
.quiet a { display: inline-flex; align-items: center; gap: 7px; text-decoration: none; transition: color .2s; }
.quiet a:hover { color: var(--ink); }

/* 產品視窗：三位角色站在上緣 */
.stage { position: relative; margin: 96px auto 0; }
.cast { position: absolute; left: 0; right: 0; top: -78px; display: flex; justify-content: center; gap: 40px; pointer-events: none; z-index: 2; }
.cast .emb { width: 92px; height: 92px; }
.window { position: relative; border-radius: 18px; overflow: hidden; background: color-mix(in oklab, var(--bg) 92%, transparent); border: 1px solid color-mix(in oklab, var(--accent) 22%, transparent);
  box-shadow: 0 0 0 1px color-mix(in oklab, var(--shadow-color) 50%, transparent), 0 -1px 0 0 color-mix(in oklab, var(--accent) 28%, transparent) inset, 0 40px 120px -30px color-mix(in oklab, var(--accent) 45%, transparent), 0 0 80px -20px color-mix(in oklab, var(--claude) 12%, transparent); }
.window::before { content: ""; position: absolute; left: 8%; right: 8%; top: 0; height: 1px; background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--claude) 70%, transparent), color-mix(in oklab, var(--accent) 90%, transparent), color-mix(in oklab, var(--gemini) 70%, transparent), transparent); z-index: 1; }
.bar { display: flex; align-items: center; gap: 10px; height: 46px; padding: 0 14px 0 16px; border-bottom: 1px solid var(--line); font-size: 13px; color: var(--muted); background: color-mix(in oklab, var(--bg) 80%, transparent); }
.bar img { width: 18px; height: 18px; border-radius: 4px; }
.bar .t { color: var(--ink); font-weight: 600; }
.bar .live { display: inline-flex; align-items: center; gap: 7px; padding: 3px 10px; border-radius: 999px; background: color-mix(in oklab, var(--success) 10%, transparent); color: var(--success); font-size: 12px; }
.bar .live::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 8px var(--ok); }
.bar .open { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; text-decoration: none; padding: 5px 10px; border-radius: 8px; }
.bar .open:hover { background: color-mix(in oklab, var(--accent) 10%, transparent); color: var(--ink); }
.view { position: relative; height: min(68vh, 640px); min-height: 420px; }
.view iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; display: block; background: var(--bg); }
.view::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 90px; background: linear-gradient(180deg, transparent, color-mix(in oklab, var(--bg) 90%, transparent)); pointer-events: none; }

/* 能上場的 AI */
.works { margin: 56px auto 0; text-align: center; }
.works p { margin: 0 0 18px; color: var(--muted); font-size: 14px; }
.works ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.works li { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 14px; border: 1px solid var(--line); background: var(--panel); text-align: left; }
.works .mini-ag { width: 40px; height: 40px; flex: 0 0 auto; }
.works b { display: block; font-size: 15px; }
.works code { display: block; font-family: var(--mono); font-size: 12px; color: var(--faint); overflow-wrap: anywhere; }

/* 段落共用 */
section.block { padding: 128px 0 0; }
.kicker { margin: 0; font-size: 14px; color: var(--accent); font-weight: 600; }
h2 { margin: 10px 0 0; font-size: clamp(28px, 4vw, 44px); line-height: 1.15; letter-spacing: -.02em; font-weight: 700; max-width: 22ch; }
html[lang="zh-Hant"] h2 { letter-spacing: 0; }
.lead { margin: 16px 0 0; color: var(--muted); max-width: 36em; font-size: 17px; }

/* 一輪怎麼走 */
.flow { margin-top: 40px; display: grid; grid-template-columns: 300px 1fr; gap: 20px; align-items: stretch; }
.steps { list-style: none; margin: 0; padding: 6px; display: flex; flex-direction: column; gap: 4px; border: 1px solid var(--line); border-radius: 16px; background: var(--panel); }
.steps button { all: unset; box-sizing: border-box; cursor: pointer; display: flex; align-items: center; gap: 14px; width: 100%; padding: 12px 14px; border-radius: 11px; color: var(--muted); font-size: 15px; transition: background .2s, color .2s; }
.steps button:hover { color: var(--ink); background: color-mix(in oklab, var(--accent) 6%, transparent); }
.steps button[aria-selected="true"] { color: var(--ink); background: color-mix(in oklab, var(--accent) 12%, transparent); box-shadow: 0 0 0 1px color-mix(in oklab, var(--accent) 20%, transparent) inset; }
.steps .n { font-family: var(--mono); font-size: 12px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; border: 1px solid var(--line-2); flex: 0 0 auto; }
.steps button[aria-selected="true"] .n { background: var(--fg); color: var(--bg); border-color: transparent; }
.card { position: relative; border: 1px solid var(--line); border-radius: 16px; background: var(--panel-2); padding: 32px; display: grid; grid-template-columns: 132px 1fr; gap: 28px; align-items: center; min-height: 260px; overflow: hidden; }
.card::before { content: ""; position: absolute; inset: 0; background: radial-gradient(420px 220px at 0% 0%, var(--glow), transparent 70%); pointer-events: none; }
.card[data-who="codex"] { --glow: color-mix(in oklab, var(--accent) 20%, transparent); }
.card .emb { width: 132px; height: 132px; position: relative; }
.card h3 { margin: 0; font-size: 22px; letter-spacing: -.01em; }
.card p { margin: 10px 0 0; color: var(--fg-2); }
.card .log { margin-top: 18px; display: inline-flex; align-items: center; gap: 10px; font-family: var(--mono); font-size: 13px; padding: 8px 12px; border-radius: 10px; background: color-mix(in oklab, var(--shadow-color) 35%, transparent); border: 1px solid var(--line); color: var(--fg); }
.card .log::before { content: "›"; color: var(--faint); }
.card .who { font-size: 13px; color: var(--muted); }
[data-panel][hidden] { display: none; }

/* 功能 */
.grid { margin-top: 40px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.feat { position: relative; border: 1px solid var(--line); border-radius: 16px; background: var(--panel); padding: 24px; overflow: hidden; }
.feat::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 1px; background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--accent) 35%, transparent), transparent); }
.feat.wide { grid-column: span 2; display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; align-content: start; }
.feat.wide h3, .feat.wide > p { grid-column: 1; }
.feat.wide .chat, .feat.wide .split, .feat.wide .vers { grid-column: 2; grid-row: 1 / span 2; }
.vers { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
.vers li { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--line); background: color-mix(in oklab, var(--shadow-color) 25%, transparent); color: var(--fg); }
.vers li.cur { border-color: color-mix(in oklab, var(--info) 55%, transparent); }
.vers b { font-family: var(--mono); color: var(--muted); font-weight: 500; }
.vers span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.vers i, .vers em { font-style: normal; font-size: 12px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--line-2); color: var(--muted); display: inline-flex; align-items: center; gap: 5px; }
.feat h3 { margin: 0; display: flex; align-items: center; gap: 10px; font-size: 17px; }
.feat h3 .ico { color: var(--accent); }
.feat p { margin: 10px 0 0; color: var(--muted); font-size: 15px; }
.chat { display: flex; flex-direction: column; gap: 8px; font-size: 14px; }
.chat p { margin: 0 !important; padding: 9px 13px; border-radius: 14px; max-width: 92%; }
.chat .q { align-self: flex-end; background: var(--fg); color: var(--bg) !important; border-bottom-right-radius: 4px; }
.chat .a { background: color-mix(in oklab, var(--accent) 10%, transparent); border: 1px solid var(--line); color: var(--fg) !important; border-bottom-left-radius: 4px; }
.split { position: relative; display: flex; align-items: center; justify-content: center; min-height: 120px; }
.split .big .mini-ag { width: 84px; height: 84px; }
.split .kid { position: absolute; }
.split .kid .mini-ag { width: 40px; height: 40px; }
.split .k1 { left: 18%; top: 10%; } .split .k2 { right: 18%; top: 18%; }
.ids { list-style: none; margin: 16px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.ids li { display: flex; align-items: center; gap: 10px; }
.ids b { font-family: var(--mono); font-size: 12px; padding: 2px 7px; border-radius: 6px; background: color-mix(in oklab, var(--accent) 14%, transparent); color: var(--gemini); }
.ids span { height: 6px; border-radius: 3px; background: color-mix(in oklab, var(--accent) 14%, transparent); flex: 1; }
.ids li:nth-child(2) span { flex: .7; } .ids li:nth-child(3) span { flex: .45; }
.more { display: inline-flex; align-items: center; gap: 6px; margin-top: 14px; font-size: 14px; color: var(--accent); text-decoration: none; }
.more:hover { color: var(--ink); }

/* 安全 */
.safe { margin-top: 40px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.safe .box { border: 1px solid var(--line); border-radius: 16px; background: var(--panel); padding: 26px; }
.safe h3 { margin: 0 0 12px; font-size: 16px; }
.safe ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.safe li { display: flex; gap: 10px; color: var(--fg); font-size: 15px; }
.safe li .ico { margin-top: .3em; color: var(--ok); }
.safe .askl { margin-top: 22px; }
.safe .askl li .ico { color: var(--warning); }
.term { border: 1px solid var(--line); border-radius: 16px; background: color-mix(in oklab, var(--bg) 78%, transparent); overflow: hidden; display: flex; flex-direction: column; }
.term .tb { display: flex; align-items: center; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--line); font-size: 13px; color: var(--muted); }
.term .tb .ico { color: var(--accent); }
.term pre { margin: 0; padding: 20px; font-family: var(--mono); font-size: 13.5px; line-height: 2; color: var(--fg); white-space: pre-wrap; flex: 1; }
.term .k { color: var(--claude); } .term .x { color: var(--faint); }
.term .ft { padding: 12px 16px; border-top: 1px solid var(--line); font-family: var(--mono); font-size: 12.5px; color: var(--success); display: flex; align-items: center; gap: 8px; }

/* 安裝 */
.get { margin: 128px 0 0; padding: 56px; border-radius: 24px; border: 1px solid var(--line-2); text-align: center; position: relative; overflow: hidden;
  background: radial-gradient(600px 260px at 50% 0%, color-mix(in oklab, var(--accent) 20%, transparent), transparent 70%), color-mix(in oklab, var(--bg) 72%, transparent); }
.get h2 { margin: 0 auto; max-width: none; }
.get .lead { margin: 14px auto 0; }
.opts { margin-top: 36px; display: grid; grid-template-columns: 1fr 1fr 1.4fr; gap: 14px; text-align: left; }
.opt { display: flex; flex-direction: column; gap: 4px; padding: 18px 20px; border-radius: 14px; border: 1px solid var(--line); background: color-mix(in oklab, var(--bg) 55%, transparent); text-decoration: none; transition: border-color .2s, background .2s; }
a.opt:hover { border-color: color-mix(in oklab, var(--accent) 45%, transparent); background: color-mix(in oklab, var(--surface) 70%, transparent); }
.opt b { display: flex; align-items: center; gap: 8px; font-size: 16px; }
.opt span { color: var(--muted); font-size: 14px; }
.opt .arr { margin-left: auto; color: var(--faint); }
.opt pre { margin: 6px 0 0; font-family: var(--mono); font-size: 12.5px; line-height: 1.7; color: var(--fg); white-space: pre-wrap; overflow-wrap: anywhere; }
.copy { all: unset; cursor: pointer; margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--muted); padding: 3px 8px; border-radius: 7px; border: 1px solid var(--line); }
.copy:hover { color: var(--ink); border-color: var(--line-2); }

footer { margin-top: 110px; border-top: 1px solid color-mix(in oklab, var(--accent) 8%, transparent); background: color-mix(in oklab, var(--bg) 60%, transparent); }
footer .wrap { display: flex; gap: 30px; align-items: flex-start; justify-content: space-between; padding: 36px 0 44px; flex-wrap: wrap; }
footer .me img { height: 24px; width: auto; display: block; }
footer .me p { margin: 10px 0 0; color: var(--muted); font-size: 14px; }
footer .me small { display: block; margin-top: 6px; color: var(--faint); font-size: 12.5px; }
footer nav { display: flex; gap: 10px 22px; flex-wrap: wrap; font-size: 14px; color: var(--muted); max-width: 520px; }
footer nav a { text-decoration: none; } footer nav a:hover { color: var(--ink); }

/* 開場：只有一次，從上到下淡入 */
@media (prefers-reduced-motion: no-preference) {
  .rise { animation: rise .8s var(--ease) both; }
  .rise.d1 { animation-delay: .06s; } .rise.d2 { animation-delay: .14s; } .rise.d3 { animation-delay: .22s; } .rise.d4 { animation-delay: .34s; }
  @keyframes rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  [data-panel] { animation: swap .36s var(--ease); }
  @keyframes swap { from { opacity: .2; transform: translateY(6px); } to { opacity: 1; transform: none; } }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .px .bob, .px .fa, .px .fb, .px .eyes .open, .px .eyes .shut, .px .orbit, .px .tw { animation: none !important; }
  .btn:hover { transform: none; }
}

@media (max-width: 900px) {
  .nav .links .hide-s { display: none; }
  .works ul, .safe { grid-template-columns: 1fr; }
  .flow { grid-template-columns: 1fr; }
  .steps { flex-direction: row; overflow-x: auto; }
  .steps button { width: auto; padding: 10px 12px; }
  .grid { grid-template-columns: 1fr; }
  .feat.wide { grid-column: auto; grid-template-columns: 1fr; }
  .feat.wide .chat, .feat.wide .split, .feat.wide .vers { grid-column: 1; grid-row: auto; }
  .opts { grid-template-columns: 1fr; }
  .get { padding: 36px 20px; }
  .cast { gap: 18px; top: -58px; } .cast .emb { width: 68px; height: 68px; }
  .card { grid-template-columns: 1fr; padding: 24px; } .card .emb { width: 96px; height: 96px; }
  section.block { padding-top: 96px; }
}
${TOKENS_CSS}
</style>
</head>
<body>
${SKY_HTML}
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="nav">
  <div class="wrap">
    <a class="brand" href="#top" aria-label="SoCollab">${logoImg("logo", 28)}</a>
    <nav class="links" aria-label="${lang === "zh" ? "主要連結" : "Main links"}">
      <a class="hide-s" href="${t.demo}">${esc(t.nav.demo)}</a>
      <a class="hide-s" href="launcher.html">${esc(t.nav.launcher)}</a>
      <a class="hide-s" href="${REPO}" aria-label="GitHub">GitHub</a>
      <button class="theme-btn" type="button" data-theme-toggle>${lang === "zh" ? "主題：跟系統" : "Theme: auto"}</button>
      <a class="lang" href="${t.other}" data-lang="${t.otherCode}" aria-label="${esc(t.nav.otherLabel)}">${ico("globe")}${esc(t.nav.other)}</a>
      <a class="btn small primary" href="#get">${esc(t.nav.start)}</a>
    </nav>
  </div>
</header>

<main id="main">
  <section class="hero" id="top">
    <div class="wrap">
      <a class="pill rise" href="${t.changelog}"><b>v${esc(version)}</b><i></i>${esc(t.pill)}${ico("chevron-right")}</a>
      <h1 class="rise d1"><span>${esc(t.h1a)}</span><span class="b">${esc(t.h1b)}</span></h1>
      <p class="sub rise d2">${esc(t.sub)}</p>
      <div class="actions rise d3">
        <a class="btn main" href="${t.demo}">${ico("play")}${esc(t.cta)}</a>
        <div class="quiet">
          <a href="${readme(t.getMac[2])}">${ico("laptop")}${esc(t.mac)}</a>
          <a href="${readme(t.getWin[2])}">${ico("monitor")}${esc(t.win)}</a>
          <a href="${REPO}">${ico("git-branch")}${esc(t.gh)}</a>
        </div>
      </div>
      <div class="stage rise d4">
        <div class="cast" aria-hidden="true">${EMBLEM_CLAUDE}${EMBLEM_CODEX}${EMBLEM_GEMINI}</div>
        <div class="window">
          <div class="bar"><img src="${MARK_ICON}" alt=""><span class="t">${esc(t.win_title)}</span><span class="live">${esc(t.win_badge)}</span>
            <a class="open" href="${t.demo}">${esc(t.win_open)} ${ico("arrow-right")}</a></div>
          <div class="view"><iframe src="${t.demo}" title="${esc(t.frame)}" loading="eager"></iframe></div>
        </div>
      </div>
      <div class="works">
        <p>${esc(t.works)}</p>
        <ul>${t.ais.map(([k, name, cmd]) => `<li>${MINI[k]}<div><b>${esc(name)}</b><code>${esc(cmd)}</code></div></li>`).join("")}</ul>
      </div>
    </div>
  </section>

  <section class="block" id="flow" aria-labelledby="flow-h">
    <div class="wrap">
      <p class="kicker">${esc(t.flowKicker)}</p>
      <h2 id="flow-h">${esc(t.flowTitle)}</h2>
      <p class="lead">${esc(t.flowSub)}</p>
      <div class="flow">
        <div class="steps" role="tablist" aria-label="${esc(t.flowKicker)}">
          ${t.steps.map(([name], i) => `<button role="tab" id="st-${i}" aria-controls="sp-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><span class="n">${i + 1}</span>${esc(name)}</button>`).join("\n          ")}
        </div>
        <div>
          ${t.steps.map(([name, who, h, p, log], i) => `<div class="card" data-panel data-who="${who}" role="tabpanel" id="sp-${i}" aria-labelledby="st-${i}"${i ? " hidden" : ""}>${EMB[who]}<div><span class="who">${who === "claude" ? "Claude" : "Codex"}</span><h3>${esc(h)}</h3><p>${esc(p)}</p><span class="log">${esc(log)}</span></div></div>`).join("\n          ")}
        </div>
      </div>
    </div>
  </section>

  <section class="block" id="features" aria-labelledby="feat-h">
    <div class="wrap">
      <p class="kicker">${esc(t.featKicker)}</p>
      <h2 id="feat-h">${esc(t.featTitle)}</h2>
      <div class="grid">${t.feats.map(feat).join("")}</div>
    </div>
  </section>

  <section class="block" id="safety" aria-labelledby="safe-h">
    <div class="wrap">
      <p class="kicker">${esc(t.safeKicker)}</p>
      <h2 id="safe-h">${esc(t.safeTitle)}</h2>
      <p class="lead">${esc(t.safeSub)}</p>
      <div class="safe">
        <div class="box">
          <h3>${esc(t.never)}</h3>
          <ul>${t.neverList.map((x) => `<li>${ico("shield-check")}<span>${esc(x)}</span></li>`).join("")}</ul>
          <h3 class="askl">${esc(t.ask)}</h3>
          <ul class="askl">${t.askList.map((x) => `<li>${ico("lock")}<span>${esc(x)}</span></li>`).join("")}</ul>
        </div>
        <div class="term" aria-label="${esc(t.codeCap)}">
          <div class="tb">${ico("terminal")}${esc(t.codeCap)}</div>
          <pre>${t.codeLines.map(([k, v]) => `<span class="k">${esc(k)}</span>  <span class="x">→ ${esc(v)}</span>`).join("\n")}</pre>
          <div class="ft">${ico("lock")}${esc(t.codeFoot)}</div>
        </div>
      </div>
    </div>
  </section>

  <div class="wrap">
    <section class="get" id="get" aria-labelledby="get-h">
      <h2 id="get-h">${esc(t.getTitle)}</h2>
      <p class="lead">${esc(t.getSub)}</p>
      <div class="opts">
        <a class="opt" href="${readme(t.getMac[2])}"><b>${ico("laptop")}${esc(t.getMac[0])}<span class="arr">${ico("arrow-right")}</span></b><span>${esc(t.getMac[1])}</span></a>
        <a class="opt" href="${readme(t.getWin[2])}"><b>${ico("monitor")}${esc(t.getWin[0])}<span class="arr">${ico("arrow-right")}</span></b><span>${esc(t.getWin[1])}</span></a>
        <div class="opt"><b>${ico("terminal")}${esc(t.getGit)}<button class="copy" type="button" data-copy="${esc(gitCmd)}" data-done="${esc(t.copied)}">${ico("copy")}<span>${esc(t.copy)}</span></button></b><pre>${esc(gitCmd)}</pre></div>
      </div>
    </section>
  </div>
</main>

<footer>
  <div class="wrap">
    <div class="me">${logoImg("logo", 24)}<p>${esc(t.foot)}</p><small>© 2026 EricChung24 · MIT</small></div>
    <nav aria-label="${lang === "zh" ? "更多連結" : "More links"}">${t.footLinks.map(([n, h]) => `<a href="${esc(link(h))}">${esc(n)}</a>`).join("")}</nav>
  </div>
</footer>

<script>
${SKY_JS}
(function () {
  // 換語言：記住選擇，展示頁也跟著換
  document.querySelectorAll("[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () { try { localStorage.setItem("socollab.lang", a.getAttribute("data-lang")); } catch (e) {} });
  });
  // 一輪怎麼走：可以點，也可以用左右鍵切換
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".steps [role=tab]"));
  function pick(i, focus) {
    tabs.forEach(function (b, j) {
      var on = i === j;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
      document.getElementById(b.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (b, i) {
    b.addEventListener("click", function () { pick(i); });
    b.addEventListener("keydown", function (e) {
      var k = e.key, n = tabs.length;
      if (k === "ArrowRight" || k === "ArrowDown") { e.preventDefault(); pick((i + 1) % n, true); }
      if (k === "ArrowLeft" || k === "ArrowUp") { e.preventDefault(); pick((i - 1 + n) % n, true); }
      if (k === "Home") { e.preventDefault(); pick(0, true); }
      if (k === "End") { e.preventDefault(); pick(n - 1, true); }
    });
  });
  // 複製安裝指令
  document.querySelectorAll(".copy").forEach(function (b) {
    var label = b.querySelector("span:last-child"), orig = label.textContent;
    b.addEventListener("click", function () {
      var txt = b.getAttribute("data-copy");
      var done = function () { label.textContent = b.getAttribute("data-done"); setTimeout(function () { label.textContent = orig; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () {});
    });
  });
})();
</script>
<script>window.SoLang = window.SoLang || { lang: ${JSON.stringify(lang)} };</script>
<script>${THEME_TOGGLE_JS}</script>
</body>
</html>
`;
}
