// ── 英文翻譯表 ───────────────────────────────────────────────
// 一行一組：「中文 => English」。
// 開頭是 = 的只在整段文字完全一樣時才換（像「棒」「輪」這種單字，免得把句子裡的字也換掉）。
// 其他的會在較長的文字裡找出來換掉（長的先換），最後把全形標點換成半形。
// 要補翻譯：照格式加一行就好；漏翻的字會維持中文，不會壞掉。

export const EN_DICT = String.raw`
=棒 => Turn
=輪 => Round
=秒 => s
=分 => min
=小時 => h
=則 => notes
=次 => times
=行 => lines
=個 =>
=共 => Total
=筆 => entries
=誰 => Who
=時間 => Time
=結果 => Result
=說明 => Description
=日期 => Date
=版本 => Version
=角色 => Role
=姓名 => Name
=簽名 => Signature
=對象 => Recipient
=用途 => Purpose
=目錄 => Contents
=目標 => Goal
=文件 => Documents
=大小 => Size
=權限 => Permissions
=工作 => Work
=耗時 => Duration
=變更 => Changes
=網址 => URL
=載入 => Load
=原因 => Reason
=編號 => ID
=影響 => Impact
=中 => Medium
=低 => Low
=高 => High
=名詞 => Term
=備註： => Notes:
=分工 => Roles
=附錄 => Appendix
=新增 => Added
=修改 => Modified
=刪除 => Deleted
=檔案 => File
=案號 => Case ID
=需求 => Requirement
=驗證 => Verification
=狀態 => Status
=事件 => Event
=指標 => Metric
=結論 => Conclusion
=驗收 => Acceptance
=通過 => Passed
=未通過 => Not passed
=無 => None
=審查者 => Reviewer
=子代理 => Sub-agents
=規劃 => Plan
=實作 => Build
=審查 => Review
=完成 => Done
=失敗 => Failed
=結束 => Ended
=預設 => Default
=自動 => Auto
=開始 => Start
=健檢 => Check-up
=帳號 => Accounts
=登入 => Sign in
=登出 => Sign out
=取消 => Cancel
=關閉 => Close
=送出 => Send
=繼續 => Continue
=結案 => Close out
=排版 => Formatted
=原文 => Source
=預覽 => Preview
=編輯 => Edit
=清掉 => Clear
=範本 => Template
=模型 => Model
=速度 => Speed
=搜尋 => Search
=種類 => Kind
=給誰 => To
=問題 => Questions
=建議 => Suggested
=刪掉 => Delete
=新的 => New
=未設定 => Not set
=網站 => Website
=圖片 => Image
=流程圖 => Flowchart
=輪數 => Rounds
=總棒數 => Turns
=沒成功 => Didn't work
=小章魚 => Little octopus
=小雲朵 => Little cloud
=小星星 => Little star
=主代理 => Main agents
=動手寫 => Builds
=規劃審查 => Plans & reviews
=重新整理 => Refresh
=模型清單 => Model list
=模型名稱 => Model name
=要做什麼 => What to do
=工作資料夾 => Workspace folder
=開發方式 => How to develop
=怎麼做 => How it works
=最多幾輪 => Max rounds
=瀏覽器檢查 => Browser check
=靜態 => Static
=已結束 => Ended
=下一棒 => next turn
=1號 => #1
=2號 => #2

# ── 範本（整段換）──
=開發新專案（網頁 App） => New project (web app)
=從零做一個可以實際使用的網頁應用程式：[寫你要的功能，例如：記帳、預約、清單]。先規劃資料夾結構和功能清單，用最少的套件完成；要有 README 說明怎麼安裝、執行；畫面在手機和電腦都要好看；完成後實際打開確認沒有錯誤。 => Build a real, usable web app from scratch: [describe the features, e.g. expense tracker, bookings, lists]. Plan the folder structure and feature list first, and use as few packages as possible. Include a README on how to install and run it. It should look good on phones and computers. When done, actually open it and confirm there are no errors.
=小工具 / 腳本 => Small tool / script
=寫一個小工具：[寫它要做什麼，例如：把資料夾裡的圖片批次改名、把 CSV 轉成 Excel]。用 Node.js 或 Python 單一檔案完成，要有使用說明（--help）、錯誤時給看得懂的訊息、附幾個範例；先用測試資料跑過一次確認正確。 => Write a small tool: [describe what it does, e.g. batch-rename the images in a folder, convert CSV to Excel]. Use a single Node.js or Python file, with usage help (--help), clear error messages and a few examples. Run it once on test data to confirm it works.
=學習筆記整理 => Study notes
=把這個資料夾裡的學習資料（筆記、講義、文字檔）整理成一份結構清楚的繁體中文學習筆記 NOTES.md：分章節、重點條列、名詞解釋、常見錯誤、自我測驗題（附答案）。不要刪改原始檔案。 => Turn the study material in this folder (notes, handouts, text files) into one well-structured study guide, NOTES.md, in English: chapters, key points, glossary, common mistakes and self-test questions (with answers). Don't change or delete the original files.
=形象網站 / 落地頁 => Brand site / landing page
=做一個單頁形象網站（index.html + style.css，不用外部框架）：[寫品牌或活動名稱與重點]。要有主視覺、特色介紹、常見問題、聯絡方式區塊；手機版要好看、載入快、有基本的 SEO 標籤。 => Build a one-page brand site (index.html + style.css, no external frameworks): [brand or event name and key points]. Include a hero, features, FAQ and contact sections. It should look good on phones, load fast and have basic SEO tags.
=API / 後端服務 => API / backend service
=用 Node.js 做一個 REST API：[寫資源，例如：待辦事項的新增、查詢、修改、刪除]。資料先存在 JSON 檔；要有輸入檢查、清楚的錯誤回應、單元測試，以及 README 寫出每個 API 的用法和範例。 => Build a REST API with Node.js: [the resources, e.g. create, read, update and delete to-dos]. Store data in a JSON file for now. Include input validation, clear error responses, unit tests and a README with usage and examples for every endpoint.
=修 bug => Fix a bug
=找出並修好這個資料夾裡的程式錯誤：[描述你看到的問題與重現步驟]。先寫一個能重現問題的測試，修好後所有測試都要通過，並說明原因。 => Find and fix the bug in this folder: [describe the problem and how to reproduce it]. First write a test that reproduces it; after the fix all tests must pass. Explain the cause.
=重構整理 => Refactor
=在不改變功能的前提下，把重複或難懂的程式碼整理乾淨。先補上能保護現有功能的測試，再小步重構；最後列出改了什麼、為什麼。 => Clean up duplicated or hard-to-read code without changing behavior. First add tests that protect current behavior, then refactor in small steps. Finally list what changed and why.
=補測試 => Add tests
=替這個資料夾裡現有的程式補上單元測試，涵蓋主要功能和邊界情況，不要改變原本的功能；說明怎麼執行測試。 => Add unit tests for the existing code in this folder, covering the main features and edge cases, without changing behavior. Explain how to run the tests.
=寫 README / 文件 => Write README / docs
=讀懂這個資料夾裡的專案，寫一份給新手看的繁體中文 README.md：做什麼用、怎麼安裝、怎麼執行、常見問題，並附上專案結構說明。 => Read the project in this folder and write a beginner-friendly README.md in English: what it does, how to install, how to run, FAQ, plus a description of the project structure.
=資料整理 / 清洗 => Data cleanup
=整理這個資料夾裡的資料檔（CSV / Excel / JSON）：找出重複、缺漏、格式不一致的資料並修正，輸出一份乾淨的新檔案和一份說明改了哪些地方的報告；原始檔案不要動。 => Clean up the data files in this folder (CSV / Excel / JSON): find and fix duplicates, gaps and inconsistent formats, and output a clean new file plus a report of what changed. Don't touch the original files.
=網站測試與修正 => Website test & fix
=用瀏覽器檢查這個網站（請在「要測的網址」填網址或 index.html），找出 JavaScript 錯誤、載入失敗的資源和版面問題，逐一修好，最後再檢查一次確認沒有錯誤。 => Check this website in a browser (put the URL or index.html in "URL to test"), find JavaScript errors, resources that fail to load and layout problems, fix them one by one, then check again to confirm there are no errors.
=單頁小網頁（練習） => One-page web page (practice)
=做一個顯示今天日期和現在時間的 hello 網頁（index.html，不用任何外部套件），手機也要好看 => Make a hello web page that shows today's date and the current time (index.html, no external packages). It should look good on phones too.

# ── 啟動頁 ──
SoCollab 啟動頁 => SoCollab launcher
Claude、Codex、Gemini 一起工作：一位規劃和審查，一位動手寫，做到驗收通過為止。填好目標，按「開始」。 => Claude, Codex and Gemini work together: one plans and reviews, one writes the code, until the work passes review. Fill in a goal and press "Start".
選一個會幫你填好目標 => Pick one to fill in the goal for you
自己寫 => Write my own
用電腦的視窗選一個資料夾 => Choose a folder with your computer's window
📁 瀏覽… => 📁 Browse…
最近用過的資料夾… => Recent folders…
最近用過的資料夾 => Recent folders
越具體越好：要做什麼、做到什麼程度算完成 => The more specific the better: what to build and what counts as done
例如：用 HTML + JS 做一個待辦清單，資料存在 localStorage => e.g. a to-do list in HTML + JS that saves to localStorage
📄 PRD（需求文件，選填） => 📄 PRD (requirements doc, optional)
＋ 放一份 PRD => + Add a PRD
放進來後，PM 會先讀完、整理成規格書和任務清單給你確認，你按「照規格書開發」才開工 => Once added, the PM reads it and turns it into a spec and task list for you to confirm. Work starts when you press "Build from spec"
PRD 顯示方式 => PRD view
排版預覽 => Formatted preview
選檔案… => Choose file…
或把檔案拖到這裡：Markdown、文字檔、Word（.docx）、PDF、PowerPoint（.pptx）、網頁。檔案只在這台電腦上轉成文字。 => Or drop a file here: Markdown, text, Word (.docx), PDF, PowerPoint (.pptx), web page. Files are converted to text on this computer only.
也可以直接貼上 PRD 的內容（Markdown 最好） => Or paste the PRD here (Markdown works best)
直接開工 => Start right away
📝 規格書：PM 先問清楚，我確認後才開工 => 📝 Spec first: the PM asks, I approve, then build
做到一個段落時 => At each milestone
PM 白話說明，等我結案或交代下一步 => PM explains, then waits for me
PM 說明後自動結案 => PM explains, then closes out
專案指示、匯入規格或流程圖（選填） => Project instructions, imported spec or flowchart (optional)
每一棒都會看，例如：用 TypeScript、介面用繁體中文、不要用外部套件 => Read on every turn, e.g. use TypeScript, English UI, no external packages
寫在這裡會存成 .collab/PROJECT.md => Saved as .collab/PROJECT.md
匯入規格或流程圖 => Import a spec or flowchart
貼上 Markdown 或 Mermaid，或選檔案（.md .txt .mmd，也可以選 Word、PDF、PowerPoint） => Paste Markdown or Mermaid, or choose a file (.md .txt .mmd, or Word, PDF, PowerPoint)
誰規劃審查、誰動手寫（可以選同一位） => Who plans and reviews, who writes the code (can be the same AI)
規劃審查： => Plans & reviews:
動手寫： => Builds:
實作 → 審查 => build → review
AI 的權限 => AI permissions
全開（預設：不會停下來問） => Full (default: doesn't stop to ask)
改檔案 + 跑指令（較保守） => Edit files + run commands (safer)
只能改檔案（最保守） => Edit files only (safest)
⚡ 全開：AI 可以改檔案、跑任何指令。受保護的檔案、一次刪很多檔、緊急停止仍然有效。 => ⚡ Full: the AI can edit files and run any command. Protected files, bulk-delete checks and the emergency stop still work.
設了就一定分工：每一棒實作都會拆成幾份同時做（各用一份資料夾副本，做完合併回來；模型比主代理低一階；合計最多 8 個） => When set, the work is always split: every build turn is divided into parts done at the same time (each on a copy of the folder, merged back after; their model is one tier lower; 8 at most in total)
小章魚分身 => Octopus helpers
小雲朵分身 => Cloud helpers
小星星分身 => Star helpers
子代理減一 => sub-agent: one fewer
子代理加一 => sub-agent: one more
不分身：主代理自己做 => No helpers: the main agent works alone
主代理模型 => main model
子代理模型 => sub-agent model
預設（Claude Code 自己決定） => Default (Claude Code decides)
預設（Codex 自己決定） => Default (Codex decides)
預設（Gemini CLI 自己決定） => Default (Gemini CLI decides)
自己輸入… => Type my own…
例如 => e.g.
預設比主代理低一階 => Default: one tier below the main agent
要測的網址（選填） => URL to test (optional)
實作完用瀏覽器打開檢查 => Opened in a browser after each build
例如 http://localhost:5173 或 index.html => e.g. http://localhost:5173 or index.html
AI 沒額度時 => When an AI runs out of quota
先問我要換誰 => Ask me who to switch to
自動換（先換帳號，再換另一位 AI） => Switch automatically (account, then AI)
只看不動：不點按鈕、不填表單、不登入。第一次要先在終端機執行 => Look only: no clicks, no forms, no sign-ins. The first time, run this in a terminal:
讀取中… => Loading…
刪除這個帳號 => Delete this account
每個帳號是一個獨立的登入。按「登入」會開一個新視窗，在瀏覽器裡登入你要的帳號；這個頁面不會看到密碼。「平常的登入」就是你直接打 claude、codex、gemini 時用的那個。 => Each account is a separate sign-in. "Sign in" opens a new window where you sign in to the account you want in your browser; this page never sees your password. "Usual sign-in" is the one used when you type claude, codex or gemini yourself.
Gemini CLI 需要 Google AI Pro／Ultra、Workspace（Code Assist）或 API 金鑰；免費版和 Google One 從 2026-06-18 起改用 Antigravity CLI => Gemini CLI needs Google AI Pro/Ultra, Workspace (Code Assist) or an API key; the free tier and Google One moved to Antigravity CLI on 2026-06-18
存成範本 => Save as template
選資料夾 => Choose folder
選工作資料夾 => Choose workspace folder
⬆ 上一層 => ⬆ Up one level
用這個資料夾 => Use this folder
只能選家目錄底下的資料夾。要用別的地方，直接在框裡打完整路徑。 => Only folders inside your home folder can be picked here. For other places, type the full path in the box.
被緊急停止 => Emergency-stopped
出錯停下來 => Stopped with an error
自動（比主代理低一階 => Auto (one tier below the main agent
，用 CLI 預設 => , CLI default
個（models.json） =>  (models.json)
問 codex 本身 => asked codex itself
清單沒有的可以選「自己輸入…」 => Not in the list? Choose "Type my own…"
讀不到模型清單 => Couldn't load the model list
沒有選檔案 => No file chosen
不支援這種檔案：請用 .md .txt .docx .pdf .pptx .html => This file type isn't supported: use .md .txt .docx .pdf .pptx .html
檔案太大了（最多 15 MB） => The file is too large (15 MB max)
和啟動程式的連線中斷了（終端機那邊可能關掉了） => Lost the connection to the launcher (the terminal may have closed)
和啟動程式的連線中斷了 => Lost the connection to the launcher
內容太長，只留前 2 萬字（很長的文件請放到 PRD） => Too long: kept the first 20,000 characters (put long documents in the PRD)
匯入了 => Imported
選填：沒寫就用 PRD 的標題當目標（例如：先做會員登入和預約功能） => Optional: if empty, the PRD's title is used as the goal (e.g. build member sign-in and booking first)
有 PRD：PM 會先把它整理成規格書給你確認（規格書模式）。 => PRD added: the PM will first turn it into a spec for you to confirm (spec mode).
還沒有 PRD。 => No PRD yet.
正在讀 => Reading
讀不出來 => Couldn't read it
不明原因 => unknown reason
讀好了 => Read
。可以按「排版預覽」看看有沒有讀對。 => . Press "Formatted preview" to check it was read correctly.
注意 => Note
這個資料夾已經有 SPEC.md：直接開工也會照它做；選規格書模式會在它的基礎上再問。 => This folder already has SPEC.md: starting right away follows it; spec mode builds on it with more questions.
這個資料夾上次用的 PRD（.collab/PRD.md）。 => The PRD this folder used last time (.collab/PRD.md).
實作時分成 => During building, split into
個子代理同時做 =>  sub-agents working at the same time
做完回到各自的 AI 身上 => they return to their own AI when done
已經是上限 8 個 => That's the maximum of 8
不分身：主代理自己做。按 ＋ 讓它分出迷你分身一起做 => No helpers: the main agent works alone. Press + to split off mini helpers
＋ 新增帳號… => + Add account…
等你在新視窗登入… => Waiting for you to sign in in the new window…
這台電腦找不到 => Not found on this computer:
已登入 => Signed in
還沒登入，按「登入」 => Not signed in, press "Sign in"
還沒登入 => Not signed in
看不出有沒有登入 => Can't tell whether signed in
位置 => Location
先安裝 => Install first
執行下面其中一行 => run one of these lines
在PowerShell執行下面其中一行 => In PowerShell, run one of these lines
在終端機（Terminal）執行下面其中一行 => In Terminal, run one of these lines
在終端機執行下面其中一行 => In a terminal, run one of these lines
裝完把 => After installing, close
關掉重開，再執行一次 node collab.mjs ui。 =>  and reopen it, then run node collab.mjs ui again.
要先更新 => Update needed
訊息 => Message
讀不到帳號狀態 => Couldn't read the account status
帳號叫什麼名字？（例如：工作、個人） => Name for this account? (e.g. work, personal)
要現在登入「 => Sign in to "
」嗎？會開一個新視窗。 => " now? A new window will open.
已開一個新視窗登入 => Opened a new window to sign in to
如果沒看到視窗，也可以自己在終端機執行： => If you don't see the window, run this in a terminal yourself:
請在另一個終端機執行這一行，照畫面登入： => Run this line in another terminal and follow the screen to sign in:
登入沒有完成 => Sign-in didn't finish
可以再按一次「登入」，或自己在終端機執行： => Press "Sign in" again, or run this in a terminal yourself:
登入成功 => signed in
和它的登入？之後要用要重新登入。 =>  and its sign-in? You'll need to sign in again to use it.
打開儀表板 ↗ => Open dashboard ↗
任務進行中 => Task running
上一個任務 => Last task
■ 停止這個任務 => ■ Stop this task
會關掉兩位 AI 和它們叫出來的所有程式 => Closes the AIs and every program they started
終端機最後幾行 => Last terminal lines
確定要停止這個任務嗎？兩位 AI 會馬上停下來，做到一半的改動會留著，之後可以「接著上次做」。 => Stop this task? The AIs stop right away. Half-done changes stay, and you can "continue from last time" later.
停止中… => Stopping…
已強制關掉 => Force-closed
已停止 => Stopped
和啟動頁的連線中斷了 => Lost the connection to the launcher
還不存在，會自動建立 => doesn't exist yet, it will be created
這個資料夾有上次沒做完的任務 => This folder has an unfinished task from last time
上次 => Last time
接著上次做 => Continue from last time
相對於 => relative to
先寫目標、選一個範本，或放一份 PRD => Write a goal, pick a template or add a PRD first
先選好帳號 => Choose accounts first
接著上次的任務，啟動中… => Continuing the last task, starting…
啟動中…（第一次可能要等幾秒） => Starting… (the first time may take a few seconds)
開始了！正在打開儀表板… => Started! Opening the dashboard…
開始了，請看終端機。 => Started, see the terminal.
沒開始 => Didn't start
已經有一個任務在跑了。 => A task is already running.
=進階設定 => Advanced settings
輪數、權限、模型、沒額度時、要測的網址；不改也能直接開始 => Rounds, permissions, models, out-of-quota, URL to test; you can start without changing them
檢查 Node、AI 指令、選的帳號有沒有登入、資料夾能不能寫 => Checks Node, the AI commands, whether the chosen accounts are signed in, and whether the folder is writable
把目標、輪數和主代理存起來，下次從「範本」選 => Saves the goal, rounds and main agents; pick them from "Template" next time
健檢中…（會檢查 Node、兩個 CLI、選的帳號有沒有登入、資料夾） => Checking… (Node, the CLIs, whether the chosen accounts are signed in, the folder)
（沒有輸出） => (no output)
健檢完成：可以開始了 => Check-up done: ready to start
健檢發現問題，照下面的說明處理後再試一次 => The check-up found problems; follow the notes below and try again
先寫目標再存成範本 => Write a goal before saving a template
範本名稱（同名會覆蓋）： => Template name (same name overwrites):
範本存好了 => Template saved
存好了，下次打開就看得到（存在 templates.json） => Saved; you'll see it next time (in templates.json)
沒存成 => Not saved
還沒有用過的資料夾 => No folders used yet
（已不存在） => (no longer exists)
打不開 => Can't open
（沒有子資料夾） => (no subfolders)
📁 等你選… => 📁 Waiting for your pick…
＋ 開新專案 => + New project
表單清空了，也幫你換了一個新的工作資料夾： => The form is cleared and a new workspace folder was picked:
（不想要可以改）。上一個專案的紀錄、報告都還在原本的資料夾。 =>  (change it if you like). The last project's records and reports are still in its folder.
開新專案：寫下新的目標就可以開始 => New project: write a new goal to start
要選 Claude、Codex 或 Gemini => Choose Claude, Codex or Gemini
平常的登入 => usual sign-in
已經有了，已切換過去 => already exists, switched to it
新增了 => Added
刪掉了 => Deleted
已登出 => Signed out
登出時出了點問題 => Something went wrong while signing out
指令，所以沒辦法登入 =>  command, so sign-in isn't possible
已開一個新視窗 => Opened a new window
請在另一個終端機執行 => Run this in another terminal
不認得的動作 => Unknown action
沒有結束紀錄 => No exit record
結束碼 => exit code
健檢啟動失敗 => The check-up couldn't start
已經有一個任務在跑了，一次只能跑一個。 => A task is already running; only one at a time.
PRD 太長了 => The PRD is too long
請先寫目標，或放一份 PRD => Write a goal or add a PRD first
目標太長了 => The goal is too long
工作資料夾的路徑不對 => The workspace folder path is wrong
子代理合計最多 8 個 => 8 sub-agents at most in total
要測的網址看起來不對：要是 http:// 或 https:// 開頭的網址，或工作資料夾裡的檔名（例如 index.html） => The URL to test looks wrong: use an address starting with http:// or https://, or a file name in the workspace (e.g. index.html)
模型名稱看起來不對 => The model name looks wrong
存不了 => Couldn't save
匯入的規格 => Imported spec
太長了 => too long
最多 => max
（接著上次） =>  (continued)
照 PRD 開發 => Build from the PRD
啟動失敗 => Failed to start
任務結束 => Task ended
。啟動頁還開著，可以再開新任務；要關掉就在這裡按 Ctrl+C。 => . The launcher is still open for a new task; press Ctrl+C here to close it.
程式結束了 => The program ended
任務開始了，但還沒看到儀表板網址，請看終端機。 => The task started but no dashboard address yet; see the terminal.
範本要有名字和目標 => A template needs a name and a goal
範本太多了（最多 50 個），請先在 templates.json 刪掉一些 => Too many templates (50 max); delete some in templates.json first
存不進 templates.json => Couldn't save to templates.json
只接受本機連線 => Only local connections are accepted
需要通行碼：請用終端機上印出的完整網址打開。 => A pass code is needed: open the full address printed in the terminal.
檢查不了 => Can't check
格式不對 => Wrong format
📁 打開選資料夾的視窗… => 📁 Opening the folder picker…
內容太長 => Too long
檔案太大了 => The file is too large
檔案內容不對 => The file content is wrong
文字太長，只留前 => Text too long, kept the first
📄 讀了 => 📄 Read
上傳的檔案 => uploaded file
啟動頁按了停止：正在關掉目前的任務和兩位 AI… => Stop pressed in the launcher: closing the task and the AIs…
現在沒有任務在跑 => No task is running
啟動頁開不起來 => The launcher couldn't open
啟動頁 => Launcher
在瀏覽器選範本、填目標，按「開始」。這個視窗要開著；按 Ctrl+C 關掉（正在跑的任務也會緊急停止）。 => Pick a template in the browser, fill in a goal and press "Start". Keep this window open; Ctrl+C closes it (and emergency-stops any running task).
正在停止目前的任務…（再按一次 Ctrl+C 立刻關掉） => Stopping the current task… (press Ctrl+C again to close right away)
驗收通過 ✅ => Passed ✅
出錯了 => Something went wrong
參數或資料夾有問題 => Problem with the options or folder
輪數用完還沒通過 => Out of rounds, not passed yet
已緊急停止 => Emergency-stopped
動態：開 => Motion: on
動態：關 => Motion: off
沒辦法自動開終端機 => Couldn't open a terminal automatically
沒辦法自動開視窗 => Couldn't open a window automatically
按 Enter 關閉這個視窗 => Press Enter to close this window
帳號： => Account:

# ── 儀表板 ──
SoCollab 儀表板 => SoCollab dashboard
儀表板的緊急停止按鈕 => the dashboard's emergency stop button
參數不對 => Wrong parameters
沒有差異紀錄 => No diff record
沒有工單紀錄 => No ticket record
沒有文件 => No document
沒有這張截圖 => No such screenshot
找不到啟動頁：請在終端機執行 node collab.mjs ui => Launcher not found: run node collab.mjs ui in a terminal
回到啟動頁，用新的表單、新的資料夾開下一個專案（這次的紀錄都會留著） => Back to the launcher to start the next project with a new form and folder (this run's records stay)
回到啟動頁 => Back to launcher
這個版本不能產生 PDF => This version can't make a PDF
沒有報告 => No report
不支援 => Not supported
連線中 => Connecting
▶ 重播這次任務 => ▶ Replay this task
PRD、規格書、專案指示、規則、交接文件：用 Markdown 排好版看，也能切換看原文 => PRD, spec, project instructions, rules, handoff: formatted Markdown, or switch to the source
📄 文件 => 📄 Docs
正式的結案報告（PDF）：封面、版本紀錄、需求追溯表、測試、資安、風險、簽核欄，在這台電腦產生 => Formal close-out report (PDF): cover, revision history, traceability, tests, security, risks, sign-off; made on this computer
⬇ 下載報告（PDF） => ⬇ Download report (PDF)
把目前的畫面、每一棒的工單和差異存成一個 HTML 檔，可以離線打開、也能重播 => Save this screen, every turn's ticket and diffs as one HTML file you can open offline and replay
HTML 重播版 => HTML replay
🔕 通知：關 => 🔕 Alerts: off
🔔 通知：開 => 🔔 Alerts: on
✨ 動態：開 => ✨ Motion: on
✨ 動態：關 => ✨ Motion: off
🗺 規劃・審查 => 🗺 Plan & review
🔧 實作 => 🔧 Build
⏸ 暫停重播 => ⏸ Pause replay
↺ 從頭 => ↺ Restart
播放位置 => Playback position
這是重播：用一次真實執行留下的紀錄，把每一棒壓成幾秒重新演一次。底下的按鈕都能按，但不會真的叫 AI 做事。 => This is a replay: a real run's records, with each turn squeezed into a few seconds. The buttons work, but no AI is actually called.
冷卻中斷 => Cooled down
冷卻中 => Cooling down
兩位 AI 放下手邊的工作在休息。做到一半的那一棒，按繼續後會從中斷的地方接著做。可以趁現在看看資料夾，或在下面插話。 => The AIs have put their work down and are resting. The half-done turn picks up where it stopped when you press Continue. Look at the folder now, or add a note below.
▶ 繼續 => ▶ Continue
✎ 插話給下一棒 => ✎ Note for the next turn
例如：按鈕改成藍色；或：先不要動 README => e.g. make the button blue; or: leave the README alone for now
給下一棒（不管是誰） => To the next turn (whoever it is)
只給 => Only for
會加進下一棒的工單裡。正在做的那一棒收不到，要等它交棒。 => Added to the next turn's ticket. The turn in progress won't see it until it hands over.
會加進下一棒的工單裡。正在做的那一棒收不到，要等它交棒。可以把檔案或截圖拖進來一起給 AI。 => Added to the next turn's ticket. The turn in progress won't see it until it hands over. You can drag files or screenshots here for the AI too.
附上檔案或圖片給 AI（也可以直接拖進來或貼上截圖） => Attach files or images for the AI (you can also drag them here or paste a screenshot)
=附檔案 => Attach
點任何一行，可以寫意見給 AI。 => Click any line to leave the AI a comment.
=清掉意見 => Clear comments
=送給下一棒 => Send to the next turn
你不在的時候做完的 => Finished while you were away
=檔案架構 => File map
把工作資料夾畫成節點圖：資料夾、檔案、誰引用誰，這次改過的會標顏色 => Draw the work folder as a node map: folders, files and what references what, with this task's changes in color
重新掃一次工作資料夾 => Scan the work folder again
=找檔案 => Find a file
=引用線 => References
=只看改過的 => Changed only
=放大 => Zoom in
=縮小 => Zoom out
=整張放進畫面 => Fit to screen
=這次新增 => Added this task
=這次修改 => Changed this task
=這次刪除 => Deleted this task
=最新一棒動到的 => Touched in the latest turn
引用（import、<script src>…） => References (import, <script src>…)
拖節點、拖背景移動，滾輪縮放，點資料夾的 ▸ 收合 => Drag nodes or the background, scroll to zoom, click a folder's ▸ to fold it
＋ 自訂 AI => + Custom AI
把別的終端機 AI 加進來，例如 OpenCode、Aider => Bring in another terminal AI, like OpenCode or Aider
=名字=指令 => name=command
=加入 => Add
工單從 stdin 送進去；指令裡寫 {prompt_file} 會換成存著工單的檔案。它要把結果印在終端機上。SoCollab 沒辦法限制它的權限，但每一棒做完照樣會檢查受保護的檔案。 => The ticket goes in through stdin; {prompt_file} in the command becomes the path of a file holding the ticket. It has to print its result to the terminal. SoCollab can't limit its permissions, but protected files are still checked after every turn.
操作紀錄 => Activity log
全部都看 => Everyone
全部動作 => All actions
只看改檔案 => File edits only
只看指令和讀檔 => Commands and reads only
搜尋，例如 npm、index.html => Search, e.g. npm, index.html
做了什麼 => What happened
這個資料夾跑過的任務 => Tasks run in this folder
開始時間 => Started
輪／棒 => Rounds / turns
AI 工作時間 => AI working time
顯示方式 => View
複製原文 => Copy source
兩位 AI 馬上放下手邊的工作休息，按繼續再接著做 => The AIs put their work down right away; press Continue to resume
🧊 冷卻 => 🧊 Cool down
緊急停止 => Emergency stop
■ 緊急停止 => ■ Emergency stop
立刻關掉兩位 AI，之後可用 --resume 接著做 => Closes the AIs right away; continue later with --resume
讀規則中 => Reading rules
讀規則 => Read rules
規劃中 => Planning
實作中 => Building
審查中 => Reviewing
進行中 => Running
等你批准 => Waiting for your approval
沒額度，等你選 => Out of quota, waiting for your choice
規格書：PM 在問你 => Spec: the PM is asking you
階段成果，等你結案 => Milestone, waiting for you to close out
已結案 => Closed
輪數用完未通過 => Out of rounds, not passed
沒做完 => Not finished
瀏覽器沒有允許通知，可以在網址列左邊的設定打開 => The browser hasn't allowed alerts; turn them on in the settings left of the address bar
開好了：等你批准或任務結束時，就算切到別的視窗也會通知你 => On: you'll be alerted when your approval is needed or the task ends, even in another window
點一下看逐行差異 => Click to see the line-by-line diff
內容沒有差異（可能只改了換行格式） => No content difference (maybe only line endings changed)
原本第 => was line
行 → 現在第 =>  → now line
差異太長，後面省略了。完整內容請直接打開檔案看。 => The diff is too long; the rest is left out. Open the file to see it all.
整個任務 => Whole task
這份報告沒有附這個檔案的差異。 => This report doesn't include this file's diff.
和程式的連線中斷了（終端機那邊可能已經結束） => Lost the connection to the program (the terminal may have ended)
和程式的連線中斷了 => Lost the connection to the program
棒的工單 =>  ticket
沒有工單 => No ticket
這份報告沒有附這一棒的工單。 => This report doesn't include this turn's ticket.
標題 => Title
網頁截圖 => Page screenshot
這份報告沒有附截圖。 => This report doesn't include the screenshot.
JavaScript 錯誤 => JavaScript errors
主控台錯誤 => Console errors
載入失敗的資源 => Failed resources
沒有發現錯誤。 => No errors found.
只看不動：打開頁面、等它載入、截圖，不點按鈕、不填表單、不登入。 => Look only: open the page, wait for it to load, take a screenshot; no clicks, no forms, no sign-ins.
棒之後的瀏覽器檢查 =>  browser check
✓ 正常 => ✓ OK
⚠ 有問題 => ⚠ Problems
，符合 => , matching
沒有符合的紀錄 => No matching entries
動到了受保護的檔案，等你決定 =>  touched protected files; waiting for your decision
點檔名可以先看改了什麼。還原：改過的放回原本的內容，新加的刪掉，刪掉的放回來。 => Click a file name to see what changed. Revert: changed files go back, new ones are deleted, deleted ones come back.
✔ 沒問題，繼續 => ✔ Fine, continue
↩ 還原這些檔案再繼續 => ↩ Revert these files, then continue
收到，處理中… => Got it, working on it…
收到：還原後繼續 => Got it: revert, then continue
收到：繼續 => Got it: continue
沒有額度了 =>  is out of quota
棒停在這裡。選一個方式繼續：換另一位 AI 接手、換同一個 AI 的其他帳號，或等額度回來再試。之後隨時可以換回來。 =>  stopped here. Choose how to continue: hand over to another AI, use another account of the same AI, or wait for the quota to return. You can switch back any time.
收到，換好就繼續… => Got it, continuing once switched…
收到 => Got it
沒額度，先休息 =>  is out of quota and resting
現在 => Now
規劃/審查 => plan/review
↩ 換回 => ↩ Switch back to
下一棒開始前換回 => Switching back before the next turn:
字元組 => bytes
更新於 => updated
（報告裡沒有存這份文件） => (this report doesn't include this document)
讀不到 => Couldn't read
（讀不到，伺服器可能已經關了） => (couldn't read; the server may have closed)
原文複製好了 => Source copied
切換：排版好的樣子／AI 寫的原文 => Switch between the formatted view and the AI's raw text
沒辦法自動複製，請切到「原文」自己選取 => Couldn't copy automatically; switch to "Source" and select it yourself
規劃・審查 => Plan & review
改由 =>  now handled by
接手 =>
兩個位置都用 => Both seats use
：左邊負責規劃和審查，右邊負責實作，各開各的對話 => : left plans and reviews, right builds, each in its own session
分出 =>  split off
全部共 => total
每一棒實作一定分成 => Every build turn is always split into
份：主代理做一份，子代理做一份 =>  parts: the main agent does one, the sub-agent does the other
份，由子代理同時做 =>  parts, done by sub-agents at the same time
做完合併回來，回到各自的 AI 身上 => merged back when done; they return to their own AI
做完合併回來 => merged back when done
🧬 這一棒分成 => 🧬 This turn is split into
份同時做 =>  parts done at the same time
=本人 => itself
本人也做一份 => itself does one part too
本人負責 => itself does
=分身 => helper
=做中 => working
⏳ 做中 => ⏳ working
✓ 完成 => ✓ done
■ 停止 => ■ stopped
✖ 失敗 => ✖ failed
沒改檔案 => no file changes
=看情況 => as needed
個檔案跟別份衝突 =>  files clashed with another part
個檔案沒放回 =>  files not put back
個改到別的模組沒放回 =>  changed another module's files and weren't put back
合併回正本：放回 => Merged into the main folder: put back
個檔案 =>  files
（本人） =>  (main agent)
（放回 =>  (merged back
個檔案） =>  files)
個衝突（留先交的那份） =>  conflicts (the first one kept)
，沒有衝突 => , no conflicts
份沒做完 =>  parts not finished
規劃拆的 => split by the planner
照任務清單 => from the task list
幫手工作 => helper job
主要實作 => main build
=負責 => Doing
=檔案 => Files
=狀態 => Status
開工中… => Starting…
■ 停止中，正在關掉 AI… => ■ Stopping, closing the AIs…
正在放下手邊的工作… => Putting work down…
主管：規劃＋審查 => Lead: plan + review
工程師：動手實作 => Engineer: builds
✔ 已讀規則 RULES.md => ✔ Read the rules (RULES.md)
○ 還沒讀規則 => ○ Hasn't read the rules yet
· 子代理 => · sub-agents
子代理： => Sub-agents:
等對方交棒 => Waiting for the hand-over
暫停中 => Paused
準備中 => Getting ready
還沒開始 => Not started
上次已完成 => Done last time
沒額度 => Out of quota
PM 改方向，重來 => The PM changed direction; redoing
（沒有回覆） => (no reply)
看這一棒實際交給 AI 的完整內容 => See the full ticket this turn gave the AI
📄 工單 => 📄 Ticket
實作完用瀏覽器打開網站檢查的結果 => Result of opening the site in a browser after building
網站正常 => Site OK
沒檢查成功 => Check failed
個問題 =>  problems
✎ 這一棒收到你的插話： => ✎ This turn got your note:
⚠ 動到受保護的檔案： => ⚠ Touched protected files:
棒已收到 =>  received it
任務總結 => Task summary
改動檔案 => Files changed
時間分配 => Time split
你插話 => your notes
接棒： =>  takes over:
棒改了 =>  changed
個檔案，點檔名可以看差異 =>  files; click a file name for the diff
驗收通過！ => Passed!
驗收通過，任務完成 => Passed; task done
有受保護的檔案被改了，等你決定 => Protected files were changed; waiting for your decision
等你批准：有受保護的檔案被改了 => Approval needed: protected files were changed
有一位 AI 沒額度了，選一個方式繼續 => An AI ran out of quota; choose how to continue
沒額度了：選要換誰 => Out of quota: choose who takes over
任務已停止 => Task stopped
這一棒出錯了，看最上面那張卡片 => This turn hit an error; see the card at the top
任務出錯了 => The task hit an error
輪數用完，還沒通過 => Out of rounds, not passed yet
已暫停，按「繼續」再開始 => Paused; press "Continue" to resume
PM 想先問你幾個問題，寫成規格書 => The PM has a few questions to write the spec
PM 在問你問題（規格書） => The PM is asking you questions (spec)
做到一個段落了，看看 PM 的成果說明 => Milestone reached; see the PM's summary
做到一個段落：看成果、決定要不要結案 => Milestone: see the results and decide whether to close out
即時更新中 => Live
任務已結束（頁面停止更新） => Task ended (page no longer updates)
確定要緊急停止兩位 AI 嗎？目前這一棒做到一半的東西可能不完整。 => Emergency-stop the AIs? The work of the current turn may be incomplete.
送出停止… => Sending stop…
好，兩位 AI 先放下手邊的工作冷卻 => OK, the AIs are putting their work down to cool off
先寫點內容再送出 => Write something before sending
展示版：插話只會出現在畫面上，不會送給 AI => Demo: notes only appear on screen; no AI receives them
送出了，下一棒開始時會收到。 => Sent; the next turn will get it.
插話送出了，下一棒會收到 => Note sent; the next turn will get it
沒送出 => Not sent
（展示版：你按了緊急停止） => (demo: you pressed emergency stop)
↻ 再播一次 => ↻ Play again
▶ 播放 => ▶ Play
重播中（展示版） => Replaying (demo)
展示版：只是停止重播，按「再播一次」可以重來 => Demo: this only stops the replay; press "Play again" to restart
輪審查通過 =>  review passed
，之前被退回 => , sent back before
，一次就過 => , passed first time
審查了 => Reviewed
次，都還沒通過。 =>  times, not passed yet.
總共 => In total
棒，AI 工作 =>  turns, AI working
；規劃 => ; plan
%、實作 => %, build
%、審查 => %, review
最久的是第 => The longest was turn
程式碼一共 + => Code in total +
行，動到 =>  lines, touching
棒失敗 =>  turns failed
被退回好幾次：可以在目標裡寫清楚「做完的標準」（例如要有哪些功能、要通過哪些測試），審查會更快過。 => Sent back several times: write a clear "definition of done" in the goal (which features, which tests must pass) and reviews will pass faster.
被改了 =>  changed
次，可能是需求不夠明確，下次可以把這個檔案的要求寫進目標或規格。 =>  times; the requirement may be unclear. Next time put this file's requirements in the goal or spec.
規劃花了不少時間：目標可以先拆好步驟，或匯入規格表，讓 Claude 不用從頭想。 => Planning took a while: split the goal into steps or import a spec so the planner doesn't start from scratch.
有失敗跟登入有關：先跑 node collab.mjs doctor 看看帳號狀態。 => Some failures relate to sign-in: run node collab.mjs doctor to check the accounts.
輪數用完了：看最後一次審查意見，用 --resume -r 5 多給幾輪。 => Out of rounds: read the last review, then use --resume -r 5 for more rounds.
，失敗 => , failed
每一棒花的時間 => Time per turn
每一棒改了幾行 => Lines changed per turn
每一輪的審查結果 => Review result per round
退回 => Sent back
沒有改到檔案 => No files changed
📊 分析 => 📊 Analysis
審查結果 => Review results
最常被改的檔案 => Most-changed files
程式已經結束，報告用這一頁現有的資料存下來（沒打開過的差異不會在裡面） => The program has ended; the report is saved from this page's data (diffs you never opened aren't included)
PDF 報告下載好了 => PDF report downloaded
下載的是展示用的範例報告 => This is the demo's sample report
存下來的 HTML 報告不能產生 PDF；PDF 在工作資料夾的 .collab/reports/ 裡（任務結束時自動存好） => A saved HTML report can't make a PDF; the PDF is in the workspace's .collab/reports/ (saved automatically when the task ends)
程式已經結束：PDF 在工作資料夾的 .collab/reports/ 裡（任務結束時自動存好） => The program has ended: the PDF is in the workspace's .collab/reports/ (saved automatically when the task ends)
這是報告／展示版。要開新專案：在終端機執行 node collab.mjs ui，或雙擊 start-collab.cmd => This is a report / demo. For a new project, run node collab.mjs ui in a terminal or double-click start-collab.cmd
在終端機執行 node collab.mjs ui 打開啟動頁，就能開新專案（這次的紀錄都還在） => Run node collab.mjs ui in a terminal to open the launcher and start a new project (this run's records stay)
存下來的報告 => Saved report
目標： => Goal:

# ── PM 對話框 ──
PM 對話框 => PM chat
PM 幫你盯進度、轉達要改的地方 => The PM tracks progress and passes on your changes
問現在在做什麼，或說要改什麼（例如：按鈕改藍色、先別做登入） => Ask what's happening, or say what to change (e.g. make the button blue, skip sign-in for now)
現在在做什麼？做到哪了？ => What's happening now? How far along is it?
現在在做什麼？ => What's happening now?
目前完成了哪些功能？還剩什麼？ => Which features are done? What's left?
完成了哪些？ => What's done?
有沒有遇到問題或需要我決定的事？ => Any problems, or anything I need to decide?
需要我決定嗎？ => Need me to decide?
任務清單 => Task list
· 問進度、說要改什麼，它會轉達給正在做事的 AI => · ask about progress or say what to change; it passes it to the working AI
→ 轉給 => → passed to
⚡ 正在做的那一棒先中斷，照新指示重來 => ⚡ The current turn stops and redoes it with the new instructions
還沒有對話。 => No messages yet.
有任何想知道或想改的，直接打字問 PM。 => Type to the PM about anything you want to know or change.
還沒有對話 => No messages yet
PM 正在想 => The PM is thinking
需求案號：跟 PM 說「 => Case ID: tell the PM "
改成…」就能改這一項 =>  change to…" to change this item
規劃那一棒會列出任務，每一項都有案號（A01、A02…）；有規格書的話會照它列。 => The planning turn lists the tasks, each with a case ID (A01, A02…); with a spec, the list follows it.
任務清單全部打勾了！ => Every task is checked off!
報告／展示版不能跟 PM 說話 => You can't talk to the PM in a report or demo
送給 PM 了 => Sent to the PM
📝 規格書 => 📝 Spec
PM 正在整理問題和規格書… => The PM is preparing questions and the spec…
可複選 => multiple choice
其他（自己寫） => Other (write your own)
問題都問完了。右邊是完整的規格書，可以直接改；滿意就按「照規格書開發」。 => All questions answered. The full spec is on the right; edit it directly, and press "Build from spec" when you're happy.
送出回答，再問細一點 => Send answers, ask in more detail
↻ 再問一次 => ↻ Ask again
▶ 照規格書開發 => ▶ Build from spec
照規格書開發 => Build from spec
跳過規格書，直接開工 => Skip the spec, start right away
沒點的題目會用「建議」的選項。 => Unanswered questions use the "Suggested" option.
PM 會邊問邊寫，你也可以直接改 => The PM writes as it asks; you can edit it too
好，照規格書開工！ => OK, building from the spec!
好，直接開工 => OK, starting right away
收到，PM 再想想… => Got it, the PM is thinking again…
規格書確認，開工！ => Spec confirmed, starting!
📦 已結案 => 📦 Closed
🎉 做到一個段落了！PM 的成果說明 => 🎉 Milestone reached! The PM's summary
△ 做到一個段落（還有沒通過的地方） => △ Milestone (some parts haven't passed)
PM 正在用白話整理：做了什麼、有哪些功能、怎麼試用… => The PM is writing a plain summary: what was done, the features, how to try it…
交接文件存在 .collab/HANDOFF.md，正式結案報告（PDF）在 .collab/reports。之後想加功能可以重新打開（--resume 加上新需求）。 => The handoff is in .collab/HANDOFF.md and the formal close-out report (PDF) in .collab/reports. To add features later, reopen it (--resume with the new requirement).
還想加什麼或改什麼？寫在這裡按「繼續做」 => Anything to add or change? Write it here and press "Keep going"
✔ 結案 => ✔ Close out
繼續做 => Keep going
結案會寫一份交接文件（做了什麼、怎麼用、已知限制、下一步），存好報告，然後結束。 => Closing out writes a handoff (what was done, how to use it, known limits, next steps), saves the report, then ends.
結案中… => Closing out…
切換深色、淺色或跟系統 => Switch between dark, light or the system setting
主題：跟系統 => Theme: auto
主題：淺色 => Theme: light
主題：深色 => Theme: dark
⏸ 等待中 => ⏸ Waiting
等 #1 => Waits for #1
子代理排程 => Sub-agent scheduling
預設照原本一批一批做（一批全部做完才開下一批）。流水線：誰等的那份做完就馬上開工、每份做完馬上合併，規劃也會少標依賴；同一個 AI 同時最多 3 份。這個選擇會記住 => By default parts run in waves (a wave starts only when the whole previous wave is done). Pipeline: a part starts as soon as the parts it waits for are done, each part is merged as soon as it finishes, and the plan marks fewer dependencies; one AI runs at most 3 parts at once. This choice is remembered
一批一批（預設） => In waves (default)
⚡ 流水線：做完就接著開工，少等 => ⚡ Pipeline: start as soon as possible, less waiting
流水線：等的那幾份做完、合併回正本就開始，不用等整批 => Pipeline: starts as soon as the parts it waits for are done and merged back, without waiting for the whole wave
📦 正在結案 => 📦 Closing out
正在寫交接文件、產生 PDF 報告，好了會自動下載。這一頁先不要關。 => Writing the handoff document and making the PDF report. The PDF downloads by itself when it's ready. Keep this page open.
送出結案… => Sending close-out…
送出結案 => Send close-out
寫交接文件 => Write the handoff document
收掉分身 => Clean up worker copies
存 HTML 報告 => Save the HTML report
產生 PDF 報告 => Make the PDF report
=完成 => Done
這一步已經超過 => step has taken more than
秒。請看終端機最後幾行（每一步都會印出來）。真的卡住的話，在終端機按 Ctrl+C 結束；交接文件在 .collab/HANDOFF.md。 => seconds. Check the last lines in the terminal (every step is printed there). If it's really stuck, press Ctrl+C in the terminal; the handoff document is in .collab/HANDOFF.md.
和程式的連線斷了，沒辦法確認結案有沒有做完。請看終端機最後幾行；做好的報告會在工作資料夾的 .collab/reports/。 => The connection to the program dropped, so I can't tell whether closing out finished. Check the last lines in the terminal; finished reports are in .collab/reports/ in the working folder.
📦 結案 => 📦 Close-out
✔ PDF 報告做好了： => ✔ PDF report ready: 
（已經幫你下載） =>  (downloaded for you)
PDF 沒有做成： => The PDF wasn't made: 
在瀏覽器打開 PDF => Open the PDF in the browser
報告／展示版不能結案或繼續做 => You can't close out or continue in a report or demo
結案中，好了會自動下載 PDF => Closing out; the PDF downloads by itself when it's ready
結案了，但 PDF 沒有做成： => Closed, but the PDF wasn't made: 
沒送出：和程式的連線中斷了（看一下終端機是不是已經結束） => Not sent: the connection to the program dropped (check whether the terminal has already ended)
程式沒說原因 => the program gave no reason
收到，接著做 => Got it, continuing
結案！ => Closed out!
收到新需求，接著做 => New requirement received, continuing
先寫一下接下來要做什麼 => Write what to do next first
（太長了，後面沒有顯示） => (too long; the rest isn't shown)
流程圖的原始文字 => Flowchart source
（這種圖還畫不出來，先顯示原始文字） => (this kind of diagram can't be drawn yet; showing the source)
PM 這次沒回答成功 => The PM couldn't answer this time
PM 改由 => PM is now
規格書確認好了，存在工作資料夾的 SPEC.md。接下來大家照它開發，驗收也照它來。 => The spec is confirmed and saved as SPEC.md in the workspace. Everyone builds and reviews against it from now on.
收到，我把這個新需求交給大家接著做。 => Got it, I've passed the new requirement on to the team.

# ── 帳號、提示、資料夾、文件 ──
Google 帳號 => Google account
用 API 金鑰 => Using an API key
看不出來 => Can't tell
方式 => Method
找不到 => Not found:
指令 => command
終端機（Terminal） => Terminal
終端機 => terminal
整個關掉再開，再試一次 => completely and reopen it, then try again
安裝 => Install
npm 出現 EACCES 權限錯誤時，改用括號裡的裝法 => If npm shows an EACCES permission error, use the command in brackets
完整路徑 => full path
如果你確定已經裝了 => If you're sure it's installed
找到它的位置，再用 => to find it, then use
告訴這個程式 => to tell this program
你的 Claude Code 版本太舊，先更新 => Your Claude Code is too old; update it first
版本太舊，先更新 => is too old; update it first
執行 claude，輸入 /login 登入你的 Claude 帳號，看到對話畫面後輸入 /exit => run claude, type /login to sign in to your Claude account, then type /exit when you see the chat screen
執行 gemini，選 Sign in with Google 登入，看到對話畫面後輸入 /quit => run gemini, choose Sign in with Google, then type /quit when you see the chat screen
執行 codex login，選 Sign in with ChatGPT => run codex login and choose Sign in with ChatGPT
請給帳號一個名字，例如：工作、個人 => Give the account a name, e.g. work, personal
名字只能用中英文、數字、- 和 _，最多 32 個字 => Names can use letters, Chinese characters, digits, - and _, 32 characters max
帳號，先用 account add 新增 =>  account; add it first with account add
default 是平常的登入，不用新增 => default is the usual sign-in; no need to add it
default 是平常的登入，不能刪；要登出請用 account logout => default is the usual sign-in and can't be deleted; use account logout to sign out
路徑不對，不刪 => Wrong path, not deleting
版本太舊 => too old
選 AI 要工作的資料夾 => Choose the folder for the AI to work in
不支援這種壓縮方式 => This compression method isn't supported
這種格式讀不了：請另存成 .docx 或 PDF，或直接複製文字貼上 => This format can't be read: save it as .docx or PDF, or copy and paste the text
這個壓縮檔不是 Word（.docx）或 PowerPoint（.pptx），讀不了 => This archive isn't Word (.docx) or PowerPoint (.pptx), so it can't be read
檔案裡找不到文字 => No text found in the file
讀不了這個檔案 => Couldn't read this file
這個 PDF 有加密或限制複製，讀不到字。請用 PDF 閱讀器打開，全選複製文字貼上 => This PDF is encrypted or copy-protected. Open it in a PDF reader, select all, then copy and paste the text
這個 PDF 裡沒有可以讀的文字（可能是掃描檔或圖片）。請用 PDF 閱讀器複製文字貼上，或把重點打在下面 => This PDF has no readable text (maybe a scan or images). Copy the text from a PDF reader, or type the key points below
有些字讀不出來（字型沒有對照表），請檢查一下內容，必要時複製文字貼上 => Some characters couldn't be read (the font has no mapping); check the content and paste the text if needed
內容太長，只留前 => Too long, kept the first

# ── 健檢 ──
SoCollab：健檢 => SoCollab: check-up
需要 20 版以上 => version 20 or later is needed
到 https://nodejs.org 下載 LTS 版，或執行 winget install OpenJS.NodeJS.LTS，裝完重開 PowerShell => Download the LTS version from https://nodejs.org or run winget install OpenJS.NodeJS.LTS, then reopen PowerShell
到 https://nodejs.org 下載 LTS 版（Mac 也可以 brew install node）， => Download the LTS version from https://nodejs.org (on a Mac you can also brew install node),
PowerShell 指令碼執行原則是 => The PowerShell script execution policy is
直接打 npm、claude、codex 可能會被擋 => typing npm, claude or codex directly may be blocked
在 PowerShell 裡改打 npm.cmd、claude.cmd、codex.cmd 就能繞過（這個程式本身不受影響） => In PowerShell type npm.cmd, claude.cmd, codex.cmd instead (this program isn't affected)
PowerShell 指令碼執行原則 => PowerShell script execution policy
找不到 Claude Code（claude） => Claude Code (claude) not found
已登入，但方式是 => Signed in, but via
這樣會按用量計費 => this is billed by usage
執行 claude，輸入 /login，改用 Claude 帳號（Pro/Max）登入 => run claude, type /login and sign in with a Claude account (Pro/Max) instead
執行 claude，照畫面在瀏覽器登入，看到對話畫面後輸入 /exit => run claude, sign in in the browser as shown, then type /exit when you see the chat screen
Claude Code 版本太舊，沒有登入狀態指令 => Claude Code is too old to report its sign-in status
，再跑一次健檢 => , then run the check-up again
看不出 Claude Code 有沒有登入 => Can't tell whether Claude Code is signed in
找不到 Codex（codex） => Codex (codex) not found
已登入，但用的是 API key => Signed in, but with an API key
執行 codex logout 再 codex login，選 Sign in with ChatGPT => run codex logout, then codex login, and choose Sign in with ChatGPT
Codex 版本太舊，沒有登入狀態指令 => Codex is too old to report its sign-in status
沒有安裝 Gemini CLI（選用） => Gemini CLI isn't installed (optional)
想讓 Gemini 一起工作 => To have Gemini join in
用 Google 帳號 => with a Google account
只有 API 金鑰 => Only an API key
協作程式預設不帶金鑰進去（要用金鑰請設 COLLAB_GEMINI_KEEP_KEYS=1） => SoCollab doesn't pass keys in by default (set COLLAB_GEMINI_KEEP_KEYS=1 to use the key)
有設定 => Set:
協作程式會自動不帶進去，仍用你的方案額度 => SoCollab leaves them out automatically and still uses your plan's quota
如果你自己直接打 claude / codex / gemini，它們可能會改用這把 key 計費 => If you type claude / codex / gemini yourself, they may bill this key instead
沒有設定 API key 環境變數 => No API key environment variables set
會用你的方案額度 => your plan's quota will be used
沒有安裝 Git（選用） => Git isn't installed (optional)
想要能還原 AI 的改動，可以裝 Git => To be able to undo the AI's changes, install Git
儀表板連接埠 => Dashboard port
可以用 => available
連接埠 => Port
被占用 => is in use
跑的時候會自動換一個 => another one is picked automatically when running
或用 --port 7799 指定別的 => or choose one with --port 7799
Codex 的 Windows 沙盒沒辦法在這裡自動檢查 => Codex's Windows sandbox can't be checked automatically here
如果實作時 Codex 說 sandbox 出錯：先用 --swap 讓 Codex 只做唯讀的規劃/審查，或改在 WSL 裡跑 => If Codex reports a sandbox error while building: use --swap so Codex only does read-only planning/review, or run it in WSL
個問題要先處理（照上面 → 的說明做），處理完再跑一次 node collab.mjs doctor。 =>  problems to fix first (follow the → notes above), then run node collab.mjs doctor again.
可以開始了。有 => Ready to start. There are
個提醒，看一下就好。 =>  reminders worth a look.
全部正常，可以開始了！ => All good, ready to start!
（PATH 裡沒有，在 =>  (not in PATH, found at
直接用 node 啟動（不經 cmd.exe） => started directly with node (not via cmd.exe)
透過 cmd.exe 啟動 => started via cmd.exe
，但執行失敗 => , but it failed to run
你指定的 => The one you set,
不存在 => doesn't exist
PATH 和常見位置都沒有（找過 PATH、 => Not in PATH or the usual places (searched PATH,
試試在 => Try running
直接執行 =>  directly in
看錯誤訊息；或重新安裝 => to see the error; or reinstall
工作資料夾不能是 => The workspace folder can't be
為了安全，不能讓 AI 在整個家目錄或磁碟根目錄工作 => For safety, the AI can't work in your whole home folder or a drive root
改用專用的子資料夾 => Use a dedicated subfolder
工作資料夾可以寫入 => The workspace folder is writable
（還不存在，開始時會自動建立） =>  (doesn't exist yet; it'll be created at start)
工作資料夾沒辦法寫入 => The workspace folder isn't writable
換一個資料夾，例如放在 文件 底下 => Pick another folder, e.g. under Documents
工作資料夾在雲端同步資料夾裡 => The workspace folder is inside a cloud-sync folder
同步軟體有時會鎖住檔案，AI 改檔可能失敗。建議改放在 => Sync software sometimes locks files, so AI edits may fail. Put it somewhere like
這類不同步的地方 =>  that doesn't sync
這個資料夾有 Git => This folder uses Git
改壞了可以用 git 還原 => mistakes can be undone with git
這個資料夾不是 Git 專案 => This folder isn't a Git project
裡面已經有 => It already has
個檔案或資料夾 =>  files or folders
建議先 git init 並 commit 一次，AI 改壞了才好還原（這個程式自己也會記錄小檔案的舊版本） => Run git init and commit once first so AI mistakes are easy to undo (SoCollab also keeps old versions of small files)
工作資料夾的路徑很長 => The workspace folder path is long
個字元 =>  characters
Windows 路徑超過 260 字元會出錯，專案裡的檔案再多幾層就可能超過。建議放在短一點的地方，例如 => Windows paths over 260 characters fail, and a few more levels in the project could cross that. Use a shorter place, e.g.
磁碟剩下 => Disk space left:
空間不太夠，先清一點再跑 => Not much space; free some up first

# ── 模型清單 ──
（最新版，最強，最難的長任務） =>  (latest, strongest, hardest long tasks)
（固定版本） =>  (pinned version)
（最新版，推薦：規劃、審查、複雜的工作） =>  (latest, recommended: planning, review, complex work)
（規劃用 Opus，動手用 Sonnet） =>  (Opus to plan, Sonnet to build)
（100 萬 token 上下文） =>  (1M-token context)
（舊版） =>  (older)
（最新版，快，日常寫程式） =>  (latest, fast, everyday coding)
（最新版，最快、最省） =>  (latest, fastest, cheapest)
（推薦，最強） =>  (recommended, strongest)
（推薦，快，日常寫程式） =>  (recommended, fast, everyday coding)
（快、省，需要 Codex CLI 0.159.0 以上） =>  (fast, cheap, needs Codex CLI 0.159.0+)
（最快、最省） =>  (fastest, cheapest)
（讓 Gemini CLI 自己挑） =>  (let Gemini CLI choose)
（最新旗艦，最強） =>  (latest flagship, strongest)
（CLI 別名，目前的 Pro 模型） =>  (CLI alias, current Pro model)
（預覽版） =>  (preview)
（CLI 別名，快，日常寫程式） =>  (CLI alias, fast, everyday coding)
（推薦，快又穩） =>  (recommended, fast and steady)
（CLI 別名，最快、最省） =>  (CLI alias, fastest, cheapest)

# ── PDF 報告 ──
確認規則 => Rule check
額度用完 => Out of quota
改方向 => Redirected
未通過驗收 => Not passed
異常結束 => Ended abnormally
待結案 => Awaiting close-out
需求釐清中 => Clarifying requirements
等待批准 => Awaiting approval
等待換手 => Awaiting hand-over
【完成】 => [Done]
【待辦】 => [To do]
內容較長，這裡只收錄前 => Long content; only the first
個字；完整內容在工作資料夾的原始檔。 =>  characters are included here; the full text is in the original file in the workspace.
專案結案報告 => Project close-out report
（未填目標） => (no goal given)
文件編號 => Document no.
版本 1.0 => Version 1.0
內部文件．由 SoCollab 在本機產生 => Internal document · generated locally by SoCollab
CLI 預設 => CLI default
（子代理： =>  (sub-agents:
同主代理 => same as main
已結案（驗收通過） => Closed (passed)
不分身 => No helpers
1.0（自動產生，待審核） => 1.0 (generated, pending review)
發行日期 => Issue date
專案狀態 => Project status
規劃／審查 => Plan / review
子代理配置 => Sub-agent setup
任務編號 => Task ID
文件資訊 => Document information
本文件由 SoCollab 依照這次任務的紀錄在本機自動產生，沒有上傳任何資料。內容中 AI 的說明屬於 AI 的陳述，正式結案前請由負責人核對並簽核。 => This document was generated locally by SoCollab from this task's records; no data was uploaded. Explanations by the AI are the AI's own statements; the owner should check and sign off before formal close-out.
機密等級：內部使用 => Classification: internal use
文件控制 => Document control
版本紀錄 => Revision history
撰寫 => Author
SoCollab（自動產生） => SoCollab (generated)
初版：依任務紀錄產生結案報告 => First version: close-out report generated from task records
審核與核准 => Review and approval
專案負責人 => Project owner
技術審查 => Technical review
驗收人 => Acceptance
發送對象 => Distribution
執行摘要 => Executive summary
本專案已通過 => This project has passed
的驗收 => 's acceptance
。共進行 => . In total
輪、 =>  rounds,
棒，變更 =>  turns, changing
個檔案（新增 =>  files (added
行、刪除 =>  lines, deleted
行）。 =>  lines).
本專案目前狀態為「 => This project's current status is "
」，尚未通過驗收。共進行 => ", not passed yet. In total
棒，未結事項見第 8 章。 =>  turns; open items are in section 8.
結論：驗收通過 => Conclusion: passed
結論：尚未通過驗收 => Conclusion: not passed yet
專案目標 => Project goal
需求完成度 => Requirements done
沒有拆出需求清單 => No requirement list was made
AI 實際工作時間 => AI working time
變更檔案 => Files changed
個（新增 =>  (added
、修改 => , modified
、刪除 => , deleted
受保護檔案事件 => Protected-file events
（見第 7 章） =>  (see section 7)
成果說明 => Results
主要功能 => Main features
專案範圍與目標 => Scope and goals
依據文件 => Source documents
PRD（產品需求文件） => PRD (product requirements)
規格書（SPEC.md） => Spec (SPEC.md)
專案指示 => Project instructions
匯入的資料（流程圖等） => Imported material (flowcharts etc.)
協作規則（RULES.md） => Collaboration rules (RULES.md)
交接文件 => Handoff
最後更新 => Last updated
這次任務沒有另外提供 PRD 或規格書，以專案目標為依據。 => No PRD or spec was provided for this task; the project goal is the basis.
範圍內 => In scope
範圍外 => Out of scope
工作條件與限制 => Working conditions and limits
負責規劃與審查， =>  plans and reviews,
負責實作 =>  builds
（同一種 AI 兩個分身） =>  (two instances of the same AI)
，各自用比主代理低一階的模型 => , each one model tier below the main agent
全開（不會停下來問；保護機制照常） => Full (doesn't stop to ask; protections stay on)
限工作資料夾 => Workspace only
只能改檔案 => Edit files only
最多輪數 => Max rounds
網站檢查 => Website check
需求追溯表 => Requirements traceability
每項需求有固定的案號（例如 A01），規劃、分工、實作回報、審查都用案號對應。下表列出每項需求在哪幾棒被處理、如何驗證、目前狀態。 => Each requirement has a fixed case ID (e.g. A01) used in planning, assignment, build reports and review. The table shows which turns handled each requirement, how it was verified and its status.
審查驗收 # => Review acceptance #
（提及 =>  (mentioned
審查清單勾選 => Checked in review
未驗證 => Unverified
未完成 => Not done
實作（棒次） => Build (turns)
這次任務沒有拆出需求清單，以整體目標作為單一需求追溯。 => No requirement list was made; the whole goal is traced as one requirement.
開發過程與時程 => Development process and timeline
每一棒的紀錄 => Turn log
通過驗收 => Passed
分成 => split into
工作量分布 => Workload
各 AI 的工作棒數 => Turns per AI
子代理分工 => Sub-agent assignments
AI／模型 => AI / model
子任務 => Subtask
過程中的重要事件 => Key events
交付內容與變更 => Deliverables and changes
檔案清單 => File list
+行 => +lines
−行 => −lines
（另有 =>  (plus
個檔案，完整清單見 HTML 報告） =>  more files; see the HTML report for the full list)
這次任務沒有改動工作資料夾裡的檔案。 => This task changed no files in the workspace.
設計與規劃摘要 => Design and planning summary
以下摘自第 => The following is from turn
的規劃（AI 的陳述）： => 's plan (the AI's statement):
使用方式 => How to use
測試與驗證結果 => Testing and verification
審查紀錄 => Review log
審查意見（節錄） => Review comments (excerpt)
要修正 => Needs fixes
沒有審查紀錄。 => No review records.
網站／頁面檢查 => Website / page check
狀態碼 => Status code
JS 錯誤 => JS errors
載入失敗 => Failed loads
棒之後的畫面截圖： =>  screenshot:
這次沒有設定網站檢查（可以用 --check-url 在每次實作後自動打開頁面檢查）。 => No website check was set for this task (use --check-url to open and check the page after each build).
驗收結論 => Acceptance conclusion
於第 => At turn
棒確認符合驗收標準。 => , confirmed to meet the acceptance criteria.
尚未取得審查者的驗收通過。 => The reviewer hasn't passed it yet.
資訊安全 => Information security
所有工作都在本機的工作資料夾進行；報告在本機產生，沒有上傳。 => All work happened in the local workspace; the report was generated locally and not uploaded.
內建金鑰保護：.env、私鑰、憑證等金鑰類檔案被改動時會先停下來；檔案內容裡像金鑰的字串會被掃描。 => Built-in key protection: changes to .env, private keys, certificates and similar files pause for approval; key-like strings in file contents are scanned.
交給 AI 的工單、AI 的回覆、文件和報告裡像金鑰的內容都會遮蔽（只留頭尾幾個字）。 => Key-like content in tickets, AI replies, documents and reports is masked (only a few characters at each end remain).
登入資訊由各 AI 自己的 CLI 保管，本工具不讀取也不保存密碼或金鑰。 => Sign-ins are kept by each AI's own CLI; this tool never reads or stores passwords or keys.
受保護檔案與金鑰掃描 => Protected files and key scan
這次任務沒有動到受保護的檔案，也沒有在變更的檔案裡掃到像金鑰的內容。 => This task touched no protected files, and no key-like content was found in changed files.
風險與未結事項 => Risks and open items
需求未完成： => Requirement not done:
排入下一輪，或與需求方確認是否延後 => Schedule for the next round, or confirm a delay with the requester
額度恢復後重跑，或換另一位 AI => Rerun once quota returns, or switch to another AI
已由後續棒次處理，請確認 => Handled by later turns; please confirm
子代理修改同一檔案： => Sub-agents changed the same file:
（採用 =>  (kept #
號，未採用 => , not kept #
號） => )
請檢查該檔案是否遺漏未採用的修改 => Check whether the file misses the changes that weren't kept
頁面仍有錯誤：JS => Page still has errors: JS
、主控台 => , console
請修正或確認可接受 => Fix, or confirm it's acceptable
已知限制： => Known limit:
列入後續規劃 => Add to future plans
尚未通過驗收 => Not passed yet
完成修正並重新審查後再結案 => Close out after fixing and re-reviewing
處理建議 => Recommended action
沒有未結事項。 => No open items.
資源使用 => Resource use
棒數 => Turns
工作時間 => Working time
子代理次數 => Sub-agent runs
用量和費用由各 AI 帳號自己計算，本工具拿不到，請到各家的帳號頁面查看。 => Usage and cost are tracked by each AI account; this tool can't see them. Check each provider's account page.
後續建議 => Recommendations
目前沒有待辦。之後要加功能，可以在同一個資料夾用「繼續做」接著開發，需求會沿用並新增案號。 => Nothing pending. To add features later, use "Keep going" in the same folder; requirements carry over with new case IDs.
結案與簽核 => Close-out and sign-off
本專案已完成規劃、實作與審查，並通過驗收。請負責人核對本報告後勾選結案意見並簽核。 => This project completed planning, building and review, and passed. The owner should check this report, tick a close-out decision and sign.
本專案尚未通過驗收。若要在此階段結案，請在下方註明原因與後續處理方式。 => This project hasn't passed yet. To close out at this stage, note the reason and follow-up below.
同意結案 => Approve close-out
有條件結案（條件：＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿） => Close out with conditions (conditions: _____________________)
不同意結案，需要修正 => Don't close out; fixes needed
附錄 A　規格書 => Appendix A  Spec
名詞說明 => Glossary
一位 AI 做完一段工作（規劃、實作或審查）就是一棒。 => One piece of work by one AI (plan, build or review) is a turn.
一次「實作 → 審查」算一輪。 => One "build → review" is a round.
每項需求固定的編號（例如 A01），新增的往後編，不會重新編號。 => Each requirement's fixed ID (e.g. A01); new ones are numbered after, never renumbered.
實作時把工作拆給幾個小分身同時做，各自在資料夾副本裡做完再合併；模型比主代理低一階。 => During building the work is split among small helpers working at once, each in a copy of the folder, then merged; their model is one tier lower.
審查者確認成果符合驗收標準，回覆 APPROVED。 => The reviewer confirms the result meets the acceptance criteria and replies APPROVED.
受保護檔案 => Protected files
金鑰、設定等重要檔案；AI 動到時會先停下來請你決定。 => Keys, settings and other important files; if the AI touches them it stops for your decision.
找不到可以嵌入 PDF 的中文字型 => No font that can be embedded in the PDF was found

# ── 終端機 ──
（測試用假 AI） =>  (test mock AIs)
（不想記指令？輸入 node collab.mjs ui 會打開啟動頁） => (Don't want to remember commands? Run node collab.mjs ui to open the launcher)
可以用的模型 =>  models you can use
清單在 models.json，也可以直接打完整名稱 => list in models.json; you can also type the full name
子代理預設 => sub-agent default
問 codex 本身得到的 => from codex itself
codex 沒回答，用 models.json 的 => codex didn't answer; from models.json
清單在 models.json；auto、pro、flash、flash-lite 是 Gemini CLI 的別名 => list in models.json; auto, pro, flash, flash-lite are Gemini CLI aliases
用法 => Usage
⚠ 還沒裝瀏覽器檢查工具（Playwright），這次先不檢查網站。要裝的話：node collab.mjs browser install => ⚠ The browser check tool (Playwright) isn't installed, so the site isn't checked this time. To install: node collab.mjs browser install
每次實作完打開 => after each build, open
（公開網站：只看不動） =>  (public site: look only)
⚡ 權限全開：兩位 AI 不會停下來問，可以改檔案、跑指令。受保護的檔案、一次刪很多檔案、緊急停止仍然有效。要保守一點：--perm workspace 或 --perm edits => ⚡ Full permissions: the AIs won't stop to ask and can edit files and run commands. Protected files, bulk-delete checks and the emergency stop still work. For more caution: --perm workspace or --perm edits
（清掉了上次留下的 STOP 檔） => (removed the STOP file left from last time)
（.collab 裡有 PAUSE 檔：會先暫停，刪掉它就開始） => (.collab has a PAUSE file: it pauses first; delete it to start)
上次的任務已經 => The last task was already
想接著加功能 => To add more features
新的需求 => new requirement
（--resume 會沿用上次的目標，這次輸入的目標先不用） => (--resume keeps the last goal; the goal you typed isn't used this time)
已完成 => Done
還沒有完成任何一棒 => no turns finished yet
停在 => Stopped at
這一棒開始後，工作資料夾到現在的變化 => Workspace changes since this turn started
（做到一半的改動會留著，接手的人會先看現況再繼續；想還原請用 git 或自己的備份） => (half-done changes stay; whoever picks up checks the current state first. To undo, use git or your own backup)
上次結束原因 => Last end reason
✎ 收到插話 => ✎ Note received
🧊 收到暫停（冷卻）：兩位 AI 先放下手邊的工作 => 🧊 Pause (cool-down) received: the AIs are putting their work down
▶ 收到繼續 => ▶ Continue received
🧊 冷卻中（已暫停）。兩位 AI 在休息；可以趁現在看看資料夾、在儀表板插話。按「繼續」或刪掉 .collab\PAUSE 就接著做。 => 🧊 Cooling down (paused). The AIs are resting; look at the folder or add a note in the dashboard. Press "Continue" or delete .collab\PAUSE to resume.
緊急停止 => Emergency stop
■ 緊急停止 => ■ Emergency stop
正在關掉兩位 AI… => closing the AIs…
NOTE.txt 沒有收 => NOTE.txt wasn't accepted
儀表板開不起來 => The dashboard couldn't open
改用終端機看就好。 =>  Follow along in the terminal instead.
工作資料夾 => Workspace folder
最多 => max
交接簿 => Handoff log
規則 => Rules
手機（同一個 Wi-Fi） => Phone (same Wi-Fi)
注意：--lan 讓同一個網路上的裝置都連得到這個儀表板。網址裡的通行碼就是鑰匙，拿到網址的人能看內容、按緊急停止或暫停、插話給 AI，也能批准或還原受保護的檔案。只在家裡或信任的網路用，用完就關。 => Note: --lan lets any device on the same network reach this dashboard. The pass code in the address is the key: anyone with it can see the content, emergency-stop or pause, send notes to the AIs, and approve or revert protected files. Use it only at home or on a trusted network, and close it afterwards.
另開 terminal 可以看原始紀錄 => Open another terminal to see the raw log
緊急停止：儀表板紅色按鈕、Ctrl+C，或在 .collab 裡建立 STOP 檔 => Emergency stop: the dashboard's red button, Ctrl+C, or create a STOP file in .collab
插話：儀表板的留言框，或存成 .collab\NOTE.txt　暫停：儀表板按鈕，或建立 .collab\PAUSE => Notes: the dashboard's note box, or save .collab\NOTE.txt. Pause: the dashboard button, or create .collab\PAUSE
受保護的檔案（動到會先停下來問你） => Protected files (touching them pauses to ask you)
規則檔 => rules file
（沒有設定） => (none set)
這一棒花了 =>  took
⚠ 這一棒動到受保護的檔案 => ⚠ This turn touched protected files
下次 --resume 會先問你要不要還原。 =>  Next --resume asks whether to revert first.
↪ PM 轉來新方向：這一棒中斷，馬上照新指示重來 => ↪ New direction from the PM: this turn stops and restarts with the new instructions
（逐行差異沒有存成功 => (line diffs weren't saved
（PDF 報告沒有產生 => (the PDF report wasn't made
（PDF 報告沒有存成功 => (the PDF report wasn't saved
（報告沒有存成功 => (the report wasn't saved
↩ 換回 => ↩ Switched back to
--auto-switch：自動選 => --auto-switch: picked automatically
儀表板上選要怎麼做 => Choose what to do in the dashboard
沒開儀表板的話：在 .collab 裡建立 SWITCH 檔，內容寫 => Without the dashboard: create a SWITCH file in .collab containing
；Ctrl+C 是緊急停止 => ; Ctrl+C is the emergency stop
SWITCH 檔的內容 => SWITCH file content
不認得 =>  not recognized
動到了受保護的檔案，先停下來等你決定 =>  touched protected files; paused for your decision
儀表板按「繼續」或「還原這些檔案再繼續」或「緊急停止」 => In the dashboard press "Continue", "Revert these files, then continue" or "Emergency stop"
沒開儀表板的話：在 .collab 裡建立 APPROVE 檔（繼續）或 REVERT 檔（還原再繼續），Ctrl+C 是緊急停止 => Without the dashboard: create an APPROVE file (continue) or REVERT file (revert, then continue) in .collab; Ctrl+C is the emergency stop
↩ 已還原 => ↩ Reverted
還原不了 => Couldn't revert
✔ 你同意了，接著做 => ✔ You approved; continuing
AI 實際工作 => AI working
你插話 => Your notes
資料夾總變化 => Total folder changes
總變化 => total changes
整份報告（可離線打開、可重播） => Full report (opens offline, replayable)
正式結案報告（PDF） => Formal close-out report (PDF)
擔任 =>  takes over
規格書模式要在儀表板上回答問題；這次沒有儀表板，先跳過。 => Spec mode needs the dashboard to answer questions; there's no dashboard this time, so it's skipped.
到儀表板回答 PM 的問題；滿意了按「照規格書開發」，不想寫按「跳過」。 => Answer the PM's questions in the dashboard; press "Build from spec" when happy, or "Skip".
（跳過規格書，直接開工） => (spec skipped, starting right away)
✔ 規格書確認了，存成 SPEC.md，照它開發 => ✔ Spec confirmed, saved as SPEC.md; building from it
儀表板按「結案」，或寫下接下來要做什麼再按「繼續做」。（也可以在 .collab 建立 CLOSE 檔結案） => In the dashboard press "Close out", or write what's next and press "Keep going". (You can also create a CLOSE file in .collab to close out)
上次停下來時，有受保護的檔案還沒決定要不要保留，先處理這件事。 => When it last stopped, protected files were still awaiting a decision; handling that first.
這台電腦沒有可以用的瀏覽器：node collab.mjs browser install 會幫你裝 => No usable browser on this computer: node collab.mjs browser install sets one up
成果在 => Output in
結果 => Result
階段成果 => Milestone
的工單 =>  ticket
已結案 => Closed
參數有誤 => Invalid options

小章魚 => little octopus
小雲朵 => little cloud
小星星 => little star

# ── 帳號指令、健檢補充 ──
● 使用中 => ● in use
新增： => Add:
說明： => Help:
要寫是哪一個：claude、codex 或 gemini => Say which one: claude, codex or gemini
要寫帳號名字，例如： => Give an account name, for example:
已經有了。 =>  already exists.
下一步登入： => Next, sign in:
之後 =>  From now on
都用 =>  uses
刪掉了 => Deleted
和它的登入 =>  and its sign-in
這個帳號還沒登入： => This account isn't signed in:
這個 Claude Code 沒有 claude auth login 指令 => This Claude Code has no claude auth login command
先改用舊方法：等一下 Claude 開起來後，輸入 /login 照畫面登入，登入完輸入 /exit 回來。 => Using the older way: once Claude opens, type /login and follow the screen, then type /exit to come back.
等一下 Gemini 開起來後：選 Sign in with Google，在瀏覽器登入，回到這裡看到對話畫面後輸入 /quit。 => Once Gemini opens: pick Sign in with Google, sign in in the browser, and when the chat screen shows here, type /quit.
會打開瀏覽器，請在瀏覽器裡登入你要用的那個帳號。這個程式不會看到你的密碼。 => A browser will open; sign in there with the account you want. This program never sees your password.
開不起來 => Couldn't open
要讓之後都用它： => To use it from now on:
這個版本沒辦法自動確認有沒有登入成功 => This version can't check automatically whether sign-in worked
結束代碼 =>  exit code
看起來還沒登入成功。 => It doesn't look signed in yet.
可以再試一次： => You can try again:
已登出 =>  signed out
登出時有訊息： => Message while signing out:
的帳號，先用 account add 新增 =>  account; add it first with account add
沒有叫 => There's no
的帳號 =>  account
太舊 =>  is too old
執行 => Run
想要能還原 AI 的改動，可以裝 Git：Mac 執行 xcode-select --install（或 brew install git） => To be able to undo the AI's changes, install Git: on Mac run xcode-select --install (or brew install git)
PATH 裡沒有，在 => not in PATH, found at
找到 => found
Windows 路徑超過 260 字元會出錯，專案裡的檔案再多幾層就可能超過。建議放在短一點的地方，例如 => Windows paths over 260 characters fail, and a few more folder levels in the project could pass that. Use a shorter place, for example
如果你確定已經裝了：在 => If you're sure it's installed: in
打 =>  type
你的 => Your
版本太舊，先更新： =>  version is too old; update first:
第 X 棒已收到 => turn X got it
已收到 =>  received
接手 =>  takes over
最多幾輪 => Max rounds
動手寫 => Builds
已經是上限 8 個 =>  Already at the limit of 8
附錄 => Appendix
（見 =>  (see
見第 7 章 => see chapter 7
未結事項見第 8 章 => open items in chapter 8
找不到可以嵌入 PDF 的中文字型：工具資料夾的 fonts/Huninn-Regular.ttf 不見了，電腦裡也沒有 TrueType 中文字型。 => No Chinese font to embed in the PDF: fonts/Huninn-Regular.ttf is missing from the tool folder and the computer has no TrueType Chinese font.
沒成功 => Failed
儲存失敗 => Save failed

=項目 => Item
=內容 => Details
=指標 => Measure
=結果 => Result
選填：沒寫就用 PRD 的標題當目標（例如：先做會員登入和預約功能） => Optional: if left empty, the PRD's title is the goal (e.g. build member sign-in and booking first)
例如：用 HTML + JS 做一個待辦清單，資料存在 localStorage => e.g. a to-do list in HTML + JS that saves to localStorage
# ── v0.9 補齊（英文模式全英文）──
子代理合計最多 => Sub-agents in total: at most
（你選了 =>  (you picked
的 Claude 帳號 => Claude account
的 Codex 帳號 => Codex account
的 Gemini 帳號 => Gemini account
沒有叫「 => There's no account named "
」的 => " for
。先執行 => . First run
，再 account login => , then account login
為了安全，不能把 => For safety, this can't be the working folder:
當工作資料夾。請用一個專用的子資料夾，例如 => . Use a dedicated subfolder, for example
只能是 full、workspace 或 edits（你給的是 =>  must be full, workspace or edits (you gave
--check-url 看不懂： => --check-url not understood:
（要是 http:// 或 https:// 開頭的網址，或工作資料夾裡的檔名） =>  (use an address starting with http:// or https://, or a file name in the working folder)
找不到任何收據，沒有可以接著做的任務。 => : no receipts found, so there's no task to continue.
沒有收工紀錄（程式可能被關掉或當機） => No end-of-turn record (the program may have been closed or crashed)
接著上次的任務 => Continuing the last task
停在： => Stopped at:
接著上次繼續 => continued from last time
只能是 claude、codex 或 gemini（你給的是 =>  must be claude, codex or gemini (you gave
匯入的資料 => Imported data
沒有這份文件 => No such document
還沒有這份文件 => This document doesn't exist yet
（前面太長，只顯示最後一段） => (Too long; only the last part is shown)
（後面太長，沒有顯示） => (Too long; the rest isn't shown)
內容是空的 => It's empty
任務已經結束了 => The task has already ended
（收到你的插話 => (Got your notes:
，已加進這一棒的工單） => , added to this turn's ticket)
程式錯誤： => Program error:
⚠ 模型 => ⚠ Model
不能用，改用 =>  can't be used; rerunning this turn with
的預設模型重跑這一棒 => 's default model
不能用，已改回預設 =>  can't be used; switched back to the default
使用者透過 PM 改了方向，這一棒先中斷重來 => The user changed direction through the PM, so this turn was stopped to restart
使用者按了暫停（冷卻），這一棒先放下 => The user pressed pause (cool down), so this turn was set aside
金鑰類檔案 => Key file
詳細紀錄： => Full log:
✖ 這一棒失敗了。修好問題（例如登入）後，可以用 --resume 從這一棒重新開始。 => ✖ This turn failed. After fixing the problem (for example signing in), use --resume to restart from this turn.
這一棒改了超過 => This turn changed more than
，後面的不逐行比較 => ; the rest aren't compared line by line
找不到這一棒的差異紀錄 => No diff record for this turn
這一棒沒有改這個檔案 => This turn didn't change this file
找不到這一棒 => Turn not found
這一棒沒有留下工單（可能是舊版跑的） => This turn left no ticket (maybe run by an older version)
工單檔案不見了 => The ticket file is missing
PDF 產生失敗： => PDF failed:
現在沒有要換人的事 => Nothing to switch right now
不認得的選項 => Unknown option
沒有被換下來 =>  wasn't switched out
換回來了 =>  is back
換回 => Switched back to
改用帳號 =>  now uses account
再試一次 => Try again:
現在沒有要批准的事 => Nothing to approve right now
不認得的決定 => Unknown decision
路徑在工作資料夾外面 => The path is outside the working folder
原本的內容沒有存（二進位檔或超過 512 KB） => The original wasn't saved (binary file or over 512 KB)
動到了受保護的檔案，先停下來等你決定： =>  touched protected files; paused for your decision:
受保護的檔案：使用者選擇還原 => Protected files: the user chose to restore
受保護的檔案：使用者同意保留 => Protected files: the user chose to keep
所有 AI 都沒有額度 => All AIs are out of quota
等著交給 => waiting for
還沒送出的指示： => Instructions not yet delivered:
最近一次瀏覽器檢查： => Latest browser check:
正在寫規格書（問使用者問題） => Writing the spec (asking the user questions)
做到一個段落，等使用者看成果、決定結案或繼續 => Reached a milestone; waiting for the user to review and close or continue
正在 =>  is working on
冷卻中（暫停） => Cooling down (paused)
準備下一棒 => Getting the next turn ready
轉給 => passed to
現在不是規格書模式 => Not in spec mode now
PM 還在整理，等一下 => The PM is still working on it; wait a moment
規格書還是空的 => The spec is still empty
📝 規格書：PM 先問清楚再開工 => 📝 Spec: the PM asks first, then work starts
■ 已緊急停止（在寫規格書的時候）。 => ■ Emergency stop (while writing the spec).
PM 沒回答成功： => The PM couldn't answer:
PM 這次的回覆看不懂，可以按「再問一次」 => The PM's reply couldn't be read; press "Ask again"
已存成 SPEC.md，之後照它開發和驗收。 => Saved as SPEC.md; building and review follow it from now on.
現在不是看成果的時候 => There's no milestone to review now
寫一下接下來要做什麼 => Write what to do next
△ 階段成果（還沒全部通過） => △ Milestone (not everything passed yet)
資料夾的變化： => Folder changes:
（PM 這次沒寫成說明： => (The PM didn't write a summary this time:
這次還沒分身 =>  none started yet this time
可以同時開 => Can run up to
的分身，幫 =>  helper, building for
複製資料夾失敗： => Couldn't copy the folder:
已中斷 => Stopped
的分身沒額度了，之後要開的分身 => 's helpers are out of quota; later helpers
先不開 => won't start for now
放回正本 => Put back
沒採用 => dropped
，沒有衝突 => , no conflicts
沒有確認規則（回覆最後一行不是 RULES-ACK），為了安全先停下來。請看交接簿裡它的說明，必要時修改 .collab/RULES.md 再用 --resume。 =>  didn't confirm the rules (the last line wasn't RULES-ACK), so it stopped for safety. Read its explanation in the handoff log, change .collab/RULES.md if needed, then use --resume.
沒有確認規則，為了安全先停下來。 =>  didn't confirm the rules, so it stopped for safety.
🌐 瀏覽器檢查： => 🌐 Browser check:
✓ 頁面打得開，沒有錯誤 => ✓ The page opens with no errors
發現 => Found
錯誤、 =>  errors,
載入失敗 =>  failed loads
已經驗收通過了。成果在： =>  already accepted it. The result is in:
△ 跑完 => △ After
還沒通過。最後的審查意見在交接簿裡。 => , it still hasn't passed. The last review is in the handoff log.
還沒通過。最後的審查意見在 => , it still hasn't passed. The last review is in
。可以用 --resume -r => . Use --resume -r
多給幾輪接著做。 =>  to give it more rounds.
⏳ 等 => ⏳ waiting for
# SoCollab：登入用（每次按「登入」都會重寫，可以刪掉） => # SoCollab: sign-in helper (rewritten each time you press "Sign in"; safe to delete)
登入沒有完成（代碼 => Sign-in didn't finish (code
）。上面是錯誤訊息，啟動頁也看得到。 => ). The error is above, and the launcher shows it too.
▶ 開始： => ▶ Start:
。已經是上限 8 個 => . That's the limit of 8
找不到可以嵌入 PDF 的中文字型：工具資料夾的 fonts/Huninn-Regular.ttf 不見了，電腦裡也沒有 TrueType 中文字型。可以設定環境變數 COLLAB_PDF_FONT 指到一個 .ttf 或 .ttc 字型檔。 => No font to embed in the PDF: fonts/Huninn-Regular.ttf is missing from the tool folder and the computer has no TrueType CJK font. Set COLLAB_PDF_FONT to a .ttf or .ttc font file.
未結事項見第 8 章。 => open items are in section 8.
還沒裝瀏覽器檢查工具（Playwright）。要裝：node collab.mjs browser install => The browser check tool (Playwright) isn't installed. To install: node collab.mjs browser install
✓ 可以開瀏覽器 => ✓ The browser opens
✖ 開不了瀏覽器： => ✖ Can't open the browser:
要裝 Chromium：node collab.mjs browser install => To install Chromium: node collab.mjs browser install
要裝瀏覽器檢查工具（Playwright）和一個給它用的 Chromium： => This installs the browser check tool (Playwright) and a Chromium for it:
放在： => Location:
大小：大約 150–300 MB（會從網路下載） => Size: about 150–300 MB (downloaded from the internet)
用途：每次實作完，自動打開網頁截圖、記下錯誤。只看不動，不會幫你登入或送出表單。 => Purpose: after each build it opens the page, takes a screenshot and notes errors. Look only: it never signs in or submits forms.
要確定才會裝：加上 --yes 再執行一次，例如 node collab.mjs browser install --yes => It installs only when you confirm: run it again with --yes, for example node collab.mjs browser install --yes
確定要裝嗎？(y/N) => Install now? (y/N)
② 下載 Chromium… => ② Downloading Chromium…
⚠ Chromium 沒下載成功。如果電腦上有 Chrome 或 Edge，還是可以直接用它們。 => ⚠ Chromium didn't download. If the computer has Chrome or Edge, those still work.
③ 試開一次… => ③ Test run…
截圖： => Screenshot:
檔案太大（最多 => File too large (at most
壓縮檔壞了（找不到目錄） => The archive is damaged (no directory found)
文件裡的內容太大 => The document's content is too large
壓縮檔壞了 => The archive is damaged
找不到 Word 的內文 => Couldn't find the Word document's text
找不到投影片 => No slides found
投影片 => Slide
工作資料夾裡還沒有 => Not in the working folder yet:
開不了瀏覽器 => Can't open the browser
瀏覽器檢查沒有完成： => The browser check didn't finish:
網址： => Address:
標題： => Title:
另外： => Also:
認不出主代理是哪一族，用一樣的 => main agent's family not recognized; using the same model
比主代理低一階 => one tier below the main agent
主代理已經是最低一階，用一樣的 => the main agent is already the lowest tier; using the same model
常見位置 => common location
符合保護規則 => matches protection rule
一次刪除 => Deleted at once:
（超過 =>  (more than
私鑰（PRIVATE KEY） => private key (PRIVATE KEY)
連線字串裡的密碼 => password in a connection string
寫死的金鑰或密碼 => hard-coded key or password
內容看起來有金鑰： => Content looks like it has a key:
→ 子代理預設： => → sub-agent default:
可以用的模型（清單在 models.json，也可以直接打完整名稱，例如 claude-opus-5-5）： =>  models you can use (listed in models.json; you can also type a full name, for example claude-opus-5-5):
可以用的模型（ =>  models you can use (
可以用的模型（清單在 models.json；auto、pro、flash、flash-lite 是 Gemini CLI 的別名）： =>  models you can use (listed in models.json; auto, pro, flash and flash-lite are Gemini CLI aliases):
用法： => Usage:
；子代理： => ; sub-agents:
# ── v0.9 儀表 ──
即時儀表 => Live gauges
整體進度 => Overall progress
需求完成 => Requirements done
還沒有需求清單 => No requirement list yet
=計數 => Counters
改動行數 => Lines changed
通過的檢查 => Checks passed
AI 用量與活動 => AI usage and activity
=用量 => Usage
=活動 => Activity
子代理工作中 => Sub-agents working
=待命 => Standby
=工作中 => Working
=階段 => Phases
即時活動 => Live activity
=行／分 => lines/min

↓ 新訊息 => ↓ New messages
新訊息 => new messages
# ── v0.10 可愛音效 ──
🔊 音效：開 => 🔊 Sound: on
🔇 音效：關 => 🔇 Sound: off
音效：開 => Sound: on
音效：關 => Sound: off
可愛音效：接棒、傳話時會有傳輸聲 => Cute sounds: a little transmission sound when work or messages pass between the AIs
=音量 => Volume
# ── 常見單字（放最後，長的會先換）──
子代理 => sub-agents
主代理 => main agent
規格書 => spec
任務 => task
工作資料夾 => workspace folder
資料夾 => folder
審查 => review
規劃 => plan
實作 => build
驗收通過 => passed
驗收 => acceptance
已完成 => done
完成 => done
失敗 => failed
進行中 => running
沒有 => no
自動 => auto
預設 => default
帳號 => account
登入 => sign in
儀表板 => dashboard
通知 => alerts
範本 => template
目標 => goal
需求 => requirement
報告 => report
檔案 => file
新增 => add
修改 => edit
刪除 => delete
分出 => split off
任務已結束，AI 都已關閉，不用再按停止 => Task ended. Every AI is closed; no need to stop anything.
# v0.14：架構討論、架構圖、部署預覽、學習模式
🏗 架構討論 => 🏗 Architecture
=架構討論 => Architecture discussion
=架構 => Architecture
這一次只談技術架構：前後端要不要分開、前端和後端用什麼、資料庫、怎麼部署。每題都有建議的選項和理由，不確定就用建議的。 => This round is only about the technical architecture: whether to split front end and back end, what to use for each, the database, and how to deploy. Every question has a suggested option and the reason; if you're not sure, take the suggestion.
PM 正在看你的需求，準備架構的問題… => The PM is reading your requirements and preparing the architecture questions…
=為什麼建議這個 => Why this is suggested
=技術架構 => Technical architecture
=前後端 => Front end / back end
=前端 => Front end
=後端 => Back end
=資料庫 => Database
=部署 => Deployment
=不需要 => Not needed
架構圖（依規格書自動畫出） => Architecture diagram (from the spec)
=架構圖 => Architecture diagram
依上面的技術架構自動畫出來的。 => Drawn automatically from the technical architecture above.
🔗 部署預覽 => 🔗 Deploy preview
=本機預覽 => Local preview
=打開網站 => Open the site
只有這台電腦看得到 => Only this computer can see it
這個專案要先 build：在工作資料夾打 npm run build，好了再按「重新找網站」。 => This project needs a build first: run npm run build in the workspace, then press "Look for the site again".
↻ 重新找網站 => ↻ Look for the site again
找不到網站的 index.html。 => No index.html found for the site.
=預覽網址 => Preview link
正在發佈預覽網址… => Publishing the preview link… 
⬆ 發佈預覽網址 => ⬆ Publish preview link
按了才會上傳，用你自己登入的帳號 => Nothing is uploaded until you press it; it uses your own signed-in account
想發一個網路上的預覽網址：先裝 Vercel CLI（npm i -g vercel），在終端機打 vercel login 登入，再按「重新找網站」。 => To get a public preview link: install the Vercel CLI (npm i -g vercel), run vercel login in a terminal, then press "Look for the site again".
要把網站上傳，產生一個公開的預覽網址嗎？ => Upload the site and create a public preview link?
只會上傳網站資料夾裡的檔案，用你在終端機登入好的帳號；這個程式不會碰你的金鑰。 => Only the files in the site folder are uploaded, using the account you signed in to in your terminal. This program never touches your keys.
發佈工具： => Publishing tool: 
📚 學習模式 => 📚 Learning mode
=學習模式 => Learning mode
開了以後，每一棒做完 PM 會用白話說明改了什麼、為什麼這樣做（會多用一些額度） => When on, the PM explains in plain words after each turn what changed and why (uses some extra quota)
開了以後，每一棒做完 PM 會用白話說明改了什麼、為什麼這樣做；儀表板也能隨時開關 => When on, the PM explains in plain words after each turn what changed and why; you can also switch it on the dashboard at any time
=不用 => Off
📚 開：每一棒都白話解說（會多用一些額度） => 📚 On: explain every turn in plain words (uses some extra quota)
PM 正在寫這一棒的白話解說 => The PM is writing a plain-words explanation of this turn
學習模式開了：每一棒做完 PM 會白話解說 => Learning mode is on: the PM explains each turn in plain words
學習模式關了 => Learning mode is off
沒切換： => Not switched: 
=後端 => Back end
=資料 => Data
=測試 => Tests
=檢查 => Review
=核心 => Core
=名稱 => Name
=其他 => Other
=標籤 => Labels
=份 => Part
=全部 => All
=篩選 => Filter
=模組 => Module
模組  => Module 
=跳過 => Skipped
↷ 跳過 => ↷ Skipped
等前面 => Waiting
⏸ 等前面 => ⏸ Waiting
等待中 => Waiting
全部模組 => All modules
模組總覽 => Module overview
子代理份數 => Sub-agent parts
每項需求 => Each requirement
只看模組 => Only module
只看某個模組 => Only one module
只看某個模組動過的檔案（照子代理的標籤、實作回報裡的案號） => Only the files one module touched (from the sub-agent labels and the case IDs in build reports)
右上角的小圓點：哪個模組動過它 => Dots at the top right: which modules touched it
改這個模組的名稱 => Rename this module
加一個新模組，之後的新需求可以放進去 => Add a new module for upcoming requirements
有依賴，等前面的做完、合併回正本才開始 => Has a dependency: starts once the earlier parts are done and merged back
份（有依賴的排 =>  parts (dependent ones go in
照順序分批合併：放回 => Merged wave by wave, in order: put back
個衝突（留負責那個檔案的那份） =>  conflicts (kept the part that owns the file)
個檔案超出負責範圍 =>  files outside the files their part owns
超出負責範圍 => outside the files it owns
· 等  => · waits for 
，等  => , waits for 
等的 => waited for
沒做成 =>  didn't finish
規劃那一棒會列出任務，依功能分成模組（A 畫面、B 後端…），每一項都有案號（A01、B01…）；有規格書的話會照它列。 => The planning turn lists the tasks, grouped by feature into modules (A screens, B back end …), each with a case ID (A01, B01 …); with a spec, it follows the spec.
每項需求有固定的案號：字母是模組（依功能分，例如 A 畫面、B 後端），數字是模組裡的順序（例如 B03 是 B 模組第 3 項）。規劃、分工、實作回報、審查都用案號對應。下表列出每項需求在哪幾棒被處理、如何驗證、目前狀態。 => Every requirement has a fixed case ID: the letter is its module (grouped by feature, for example A screens, B back end) and the number is its order inside the module (B03 is item 3 of module B). Planning, the split, build reports and reviews all refer to case IDs. The table shows which turns handled each requirement, how it was checked, and where it stands.
每一份都有標籤：模組（字母）、角色（前端、後端、測試…）、負責的案號；有依賴的分批做，等前面的做完、合併回正本才開始。 => Every part has labels: module (letter), role (front end, back end, tests …) and the case IDs it owns. Parts with dependencies run in a later wave, once the earlier parts are done and merged back.
報告／展示版不能改模組 => Modules can't be changed in a report or demo
（模組更新了： => (Modules updated: 
=等誰 => Waits for
🧬 分工計畫 => 🧬 Split plan
=分工計畫 => Split plan
分工計畫的原始文字 => Split plan as written
🕘 版本 => 🕘 Versions
每一棒自動存的版本點：看每一版改了哪些檔案，需要時退回到某一版 => Version points saved after each turn: see which files each version changed, and roll back to one when needed
git 可以用 => git is available
每一棒會自動存版本點，需要時能退回 => A version point is saved after each turn, so you can roll back
找不到 git => git wasn't found
照樣能跑，但不會存版本點，也不能退回到前一版 => It still runs, but no version points are saved and you can't roll back
到 https://git-scm.com 下載，或執行 winget install Git.Git，裝完重開 PowerShell => Download it from https://git-scm.com, or run winget install Git.Git, then reopen PowerShell
每一份的完整回報 => Each part's full report
API key 模式： => API key mode: 
這些 AI 會按用量計費（有用量上限，預設 100 萬 token） => these AIs are billed by usage (with a usage limit, 1 million tokens by default)
改回方案帳號：node collab.mjs account key plan <AI> => back to the plan account: node collab.mjs account key plan <AI>
每位 AI 都用方案帳號 => Every AI uses its plan account
要改用 API key：node collab.mjs account key set <AI> => to use an API key: node collab.mjs account key set <AI>
設定資料夾： => Settings folder: 
帳號、選項、範本都在這裡，更新 SoCollab 不會丟 => accounts, choices and templates live here; updating SoCollab doesn't lose them
任務跑完再改登入方式 => Change the sign-in method after the task finishes
不認得的 AI => Unknown AI
還沒存金鑰 => No key saved yet
看起來不像 API key（英數字和 - _ . :，16 個字以上） => That doesn't look like an API key (letters, digits, - _ . :, 16+ characters)
存不進去： => Couldn't save it: 
選了 API key，但還沒存金鑰 =>  is set to API key, but no key is saved yet
用量上限要是數字（token） => The usage limit must be a number (tokens)
已把舊版存的 => Moved what the old version saved (
（更新不會再丟） => ; updates won't lose them now)
個範本 =>  templates
個模型 =>  models
（上次用的） =>  (used last time)
用 API key（按用量計費） => Use an API key (billed by usage)
登入方式 => Sign-in method
用方案帳號（預設） => Use my plan account (default)
AI 自己挑 skill => AIs pick their own skills
預設關閉，流程和原本一樣。打開後，規劃時每項任務配一份做法說明書；缺的會建議你安裝，你按了才裝。這個選擇會記住 => Off by default, so the flow stays as before. Once on, the planner gives each task a how-to guide; missing ones are suggested and installed only after you press Install. This choice is remembered
關閉（預設） => Off (default)
🧩 打開：讓 AI 挑 skill、建議安裝 => 🧩 On: AIs pick skills and suggest installs
🧪 測試通過 => 🧪 Tests passed
🧪 測試沒過 => 🧪 Tests failed
實作完自動跑的測試 => Tests run automatically after the build
⧉ 重複 => ⧉ Duplicates
疑似重複的程式碼 => Possible duplicate code
⚠ 跨模組修改： => ⚠ Cross-module changes:
品質守門（改 B 不壞 A） => Quality guard (fixing B doesn't break A)
蜂群模式 => Swarm mode
預設關閉，流程和原本一樣。打開後，規劃的 AI 當女王照模組分工，派出工蜂（沒設子代理也會派 2 隻）：每隻只拿自己模組的檔案，改到別的模組不放回；做完跑自己模組的測試，全部做完再跑整套，沒過不能驗收。同時最多 4 隻、同一個 AI 最多 2 隻。這個選擇會記住 => Off by default, so the flow stays as before. Once on, the planning AI acts as the queen and sends workers by module (2 even with no sub-agents set): each gets only its own module's files, and changes to another module aren't put back; when done, its module's tests run, then the full suite, and nothing is signed off until they pass. At most 4 workers at once and 2 per AI. This choice is remembered
🐝 打開：照模組派工蜂 => 🐝 On: send workers by module
資安防護 => Security mode
預設關閉，流程和原本一樣。打開後：危險指令（sudo、git push、發佈套件、ssh、下載後直接執行…）先停下來問你；拿掉指向專案外面的捷徑；送給 AI 前遮掉金鑰；新套件標出來；審查多做資安檢查；儀表板只給這台電腦看。這個選擇會記住 => Off by default, so the flow stays as before. Once on: dangerous commands (sudo, git push, publishing a package, ssh, running a download straight away…) stop and ask you first; links pointing outside the project are removed; keys are hidden before tickets go to an AI; new packages are flagged; the review adds a security check; the dashboard stays on this computer only. This choice is remembered
🛡 打開：危險指令先問我 => 🛡 On: ask me before dangerous commands
預設關閉，流程和原本一樣。打開後，每一棒實作完自動跑專案的測試（沒過不能驗收）、標出改到別的模組的檔案、找重複的程式碼，也要求 AI 寫精簡。這個選擇會記住 => Off by default, so the flow stays as before. Once on, the project's tests run after every build (no sign-off until they pass), changes to another module's files are flagged, duplicate code is found, and the AIs are asked to write lean code. This choice is remembered
🧪 打開：跑測試、檢查模組和重複 => 🧪 On: run tests, check modules and duplicates
`;
