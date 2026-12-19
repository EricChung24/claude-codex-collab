// ── 每個子指令自己的說明：node collab.mjs <子指令> --help ─────────────
// 以前 --help 只對整個程式有用；寫在子指令後面會被吃掉，結果直接執行
// （例如 ui --help 會開啟動頁、doctor --help 會跑健檢）。現在先印這個子指令的說明，什麼都不做。
// agent、account 的說明在它們自己的檔案裡，這裡只放其他的。

const HELP = {
  history: {
    zh: `
版本點：
  node collab.mjs history -w <資料夾>                     列出這個專案的版本點（#1 是最早的）
  node collab.mjs history -w <資料夾> --json              同上，印成 JSON（給程式讀）
  node collab.mjs history restore <編號或版本碼> -w <資料夾>   退回到那一版（會先把現在存一版，退錯了可以再退回來）
  node collab.mjs history restore <編號> -w <資料夾> --dry-run   只說會退回到哪一版，不改任何檔案

例子：
  node collab.mjs history -w .\\my-todo
  node collab.mjs history restore 3 -w .\\my-todo --dry-run
  node collab.mjs history restore 3 -w .\\my-todo
  node collab.mjs history restore a1b2c3d -w .\\my-todo
`,
    en: `
Version points:
  node collab.mjs history -w <folder>                       list this project's version points (#1 is the oldest)
  node collab.mjs history -w <folder> --json                same, as JSON (for scripts)
  node collab.mjs history restore <number or sha> -w <folder>   roll back to it (the current state is saved first, so you can undo)
  node collab.mjs history restore <number> -w <folder> --dry-run   only say which version it would roll back to; nothing changes

Examples:
  node collab.mjs history -w ./my-todo
  node collab.mjs history restore 3 -w ./my-todo --dry-run
  node collab.mjs history restore 3 -w ./my-todo
  node collab.mjs history restore a1b2c3d -w ./my-todo
`,
  },
  browser: {
    zh: `
瀏覽器檢查（只看不動：截圖、記下錯誤，不點按鈕、不填表單、不登入）：
  node collab.mjs browser                     看裝好了沒（同 browser status）
  node collab.mjs browser install             裝 Playwright 和 Chromium（150–300 MB，會先問你）
  node collab.mjs browser install --yes       不問直接裝（給腳本、AI 用）
  node collab.mjs browser check <網址或檔名> [-w <資料夾>]   馬上檢查一次，截圖存到 .collab/shots

例子：
  node collab.mjs browser install --yes
  node collab.mjs browser check http://localhost:5173
  node collab.mjs browser check index.html -w .\\my-todo
`,
    en: `
Browser check (look only: screenshot and errors; no clicking, no forms, no sign-in):
  node collab.mjs browser                     is it installed? (same as browser status)
  node collab.mjs browser install             install Playwright and Chromium (150–300 MB; asks first)
  node collab.mjs browser install --yes       install without asking (for scripts and AIs)
  node collab.mjs browser check <url or file> [-w <folder>]   check once now; the screenshot goes to .collab/shots

Examples:
  node collab.mjs browser install --yes
  node collab.mjs browser check http://localhost:5173
  node collab.mjs browser check index.html -w ./my-todo
`,
  },
  doctor: {
    zh: `
健檢：檢查 Node、git、claude／codex／gemini 指令、登入狀態、連接埠、工作資料夾。
只看不改。結束碼：0＝沒有 ✖，1＝有要處理的問題（⚠ 只是提醒）。

  node collab.mjs doctor [-w <資料夾>] [--port <數字>] [--claude-account <名字>]

例子：
  node collab.mjs doctor
  node collab.mjs doctor -w .\\my-todo --port 7790
`,
    en: `
Health check: Node, git, the claude / codex / gemini commands, sign-ins, ports, the work folder.
Read-only. Exit code: 0 = no ✖, 1 = something to fix (⚠ is just a heads-up).

  node collab.mjs doctor [-w <folder>] [--port <number>] [--claude-account <name>]

Examples:
  node collab.mjs doctor
  node collab.mjs doctor -w ./my-todo --port 7790
`,
  },
  ui: {
    zh: `
啟動頁：在瀏覽器裡選範本、填目標、按開始。印出的網址帶著通行碼，只接受本機連線。
這個視窗要開著；Ctrl+C 關掉（正在跑的任務也會緊急停止）。

  node collab.mjs ui [--port <數字>] [--no-open] [--new-token] [--lang zh|en]（--new-token 換一組新的通行碼）
  連接埠預設 7787（也可以用環境變數 COLLAB_UI_PORT），被占用會自動換一個。

例子：
  node collab.mjs ui
  node collab.mjs ui --port 7800 --no-open
`,
    en: `
Launcher: pick a template, type a goal and press Start in the browser. The printed URL carries a pass code and only accepts local connections.
Keep this window open; Ctrl+C closes it (and emergency-stops a running task).

  node collab.mjs ui [--port <number>] [--no-open] [--new-token] [--lang zh|en]  (--new-token rotates the access code)
  The port defaults to 7787 (or the COLLAB_UI_PORT environment variable); if it's taken another one is picked.

Examples:
  node collab.mjs ui
  node collab.mjs ui --port 7800 --no-open
`,
  },
  where: {
    zh: `
看 SoCollab 的設定存在哪（帳號、啟動頁的選擇、範本、模型、通行碼）。只看不改。

  node collab.mjs where

例子：
  node collab.mjs where
  node collab.mjs account import <舊資料夾>
`,
    en: `
See where SoCollab keeps its settings (accounts, launcher choices, templates, models, access code). Read-only.

  node collab.mjs where

Examples:
  node collab.mjs where
  node collab.mjs account import <old folder>
`,
  },
  models: {
    zh: `
列出 Claude、Codex、Gemini 可以用的模型，和每個模型的子代理預設用哪個。只看不改。

  node collab.mjs models

例子：
  node collab.mjs models
  node collab.mjs "做一個待辦清單" --claude-model opus --codex-model <上面列出的名稱>
`,
    en: `
List the models Claude, Codex and Gemini can use, and which model each one's sub-agents use by default. Read-only.

  node collab.mjs models

Examples:
  node collab.mjs models
  node collab.mjs "build a to-do list" --claude-model opus --codex-model <a name from the list>
`,
  },
};

export const SUBCOMMANDS = ["ui", "doctor", "account", "agent", "history", "browser", "models", "where"];

/** 一個字是不是子指令打錯字（差一個字母、或兩個字母對調）；是的話回那個子指令，不是回 null。太短的（ui）不猜 */
export function closeSubcommand(word, subs = SUBCOMMANDS) {
  const w = String(word ?? "").trim().toLowerCase();
  if (w.length < 4 || /\s/.test(w)) return null;
  for (const s of subs) {
    if (s.length < 4 || s === w) continue;
    if (Math.abs(s.length - w.length) > 1) continue;
    if (osa(w, s) <= 1) return s;
  }
  return null;
}

// 編輯距離（加、刪、換一個字母，或相鄰兩個字母對調，各算 1）
function osa(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** 子指令的說明；沒有就回 null（agent、account 用它們自己的） */
export function subHelp(name, lang = "zh") {
  const h = HELP[name];
  return h ? (lang === "en" ? h.en : h.zh) : null;
}
