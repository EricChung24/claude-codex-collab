<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/socollab-logo-light.png">
    <img src="assets/socollab-logo.png" alt="SoCollab" width="420">
  </picture>
</p>

<p align="center"><b>繁體中文</b> | <a href="README.en.md">English</a></p>

<p align="center"><b>SoCollab：讓 Claude Code、Codex 和 Gemini 一起把事情做完</b><br>
一個終端機 AI 協作工具：一位規劃審查、一位動手寫，做到驗收通過為止。介面有繁體中文和英文。<br>
<a href="#如何使用快速開始">如何使用</a> ・ <a href="https://ericchung24.github.io/socollab/">線上展示</a> ・ <a href="#歡迎一起開發">歡迎一起開發</a> ・ <a href="LICENSE">MIT 授權</a></p>

# SoCollab

一個指令，讓 **Claude Code**、**OpenAI Codex**、**Google Gemini CLI** 這幾個終端機 AI 一起完成同一個目標，並且用**瀏覽器儀表板**即時看兩位在做什麼。

**先看畫面：** [線上展示](https://ericchung24.github.io/socollab/)（重播一次示範任務的真實紀錄，不用安裝，手機也能看；右上角可以下載範例 PDF 結案報告）

## 如何使用（快速開始）

先選你的電腦，照著做就能開始。兩邊都**不用 `npm install`**，這個專案沒有任何相依套件。

- [Mac：第一次安裝](#mac-快速開始)
- [Windows：第一次安裝](#windows-快速開始)
- 裝好之後怎麼用：看 [開始用](#開始用)

<a id="mac-快速開始"></a>
### Mac：第一次安裝（7 步）

> 全部在「終端機」App 裡做：按 ⌘ 空白鍵，搜尋 **Terminal**，按 Enter 打開。**不要用 sudo 跑任何一步。**

**1. 裝 Node.js（20 版以上）**

到 https://nodejs.org 下載 **LTS** 版（`.pkg` 檔），雙擊照畫面安裝。裝好後在終端機打：

```bash
node --version
```

看到 `v20` 或更大的數字就對了。

**2. 裝 AI 的終端機工具**

```bash
npm i -g @anthropic-ai/claude-code
npm i -g @openai/codex
npm i -g @google/gemini-cli   # 想用 Gemini 才要裝
```

如果出現 `EACCES` 權限錯誤，改用官方的裝法（第二行需要先有 [Homebrew](https://brew.sh)）：

```bash
curl -fsSL https://claude.ai/install.sh | bash
brew install --cask codex
```

**3. 把終端機整個關掉再打開**

按 **⌘Q**（不是只關視窗），再重新打開終端機，這樣才抓得到剛裝好的工具。

**4. 下載 SoCollab**

```bash
cd ~
git clone https://github.com/EricChung24/socollab.git
cd socollab
```

> 第一次打 `git` 時，Mac 可能會跳出「需要安裝命令列開發者工具」，按 **安裝**，裝完再打一次上面的指令。
>
> 不想用 git 也可以：在 [GitHub 頁面](https://github.com/EricChung24/socollab) 按綠色的 **Code → Download ZIP**，到「下載」雙擊解壓縮，然後打 `cd ~/Downloads/socollab-main`。

**5. 健檢**

```bash
node collab.mjs doctor
```

每一項會打 ✔、⚠ 或 ✖，✖ 下面會寫「→ 怎麼修」。全部 ✔ 就可以往下走。健檢不會呼叫 AI，不花額度。

**6. 登入 AI 帳號（各做一次就好）**

```bash
claude
```

照畫面在瀏覽器登入 Claude，看到對話畫面後輸入 `/exit` 離開。

```bash
codex login
```

選 **Sign in with ChatGPT**，在瀏覽器登入。想用 Gemini 就打 `gemini`，選 **Sign in with Google**，登入後輸入 `/quit`。

> 也可以跳過這一步，等一下在啟動頁的「帳號」區按「登入」，它會幫你開一個終端機視窗。

**7. 打開啟動頁，開始用**

```bash
node collab.mjs ui
```

瀏覽器會自動打開啟動頁。寫下你要做什麼、選好 AI 和子代理，按「開始」就好。

**之後每次要用**，打開終端機打這兩行：

```bash
cd ~/socollab
node collab.mjs ui
```

想更新到最新版：在 `socollab` 資料夾裡打 `git pull`。卡住的話看下面的 [Mac 怎麼裝](#mac-怎麼裝) 和 [常見問題](#常見問題)。

<a id="windows-快速開始"></a>
### Windows：第一次安裝（6 步）

> 打開「開始」→ 搜尋 **PowerShell** → 開啟。每一步更詳細的說明在下面的 [第一次安裝（Windows PowerShell）](#windows-詳細安裝)。

1. **裝 Node.js 20 版以上**：`winget install OpenJS.NodeJS.LTS`（或到 https://nodejs.org 下載），裝好後關掉 PowerShell 再重開。
2. **裝 AI 工具**：
   ```powershell
   npm i -g @anthropic-ai/claude-code
   npm i -g @openai/codex
   npm i -g @google/gemini-cli   # 想用 Gemini 才要裝
   ```
   出現「已停用指令碼執行」就把 `npm` 換成 `npm.cmd`。
3. **登入**：打 `claude`（登入後輸入 `/exit`），再打 `codex login`。
4. **下載 SoCollab**：在 [GitHub 頁面](https://github.com/EricChung24/socollab) 按 **Code → Download ZIP** 並解壓縮，或 `git clone https://github.com/EricChung24/socollab.git`，然後 `cd` 進資料夾。
5. **健檢**：`node collab.mjs doctor`，全部 ✔ 就好。
6. **開始用**：雙擊資料夾裡的 **`start-collab.cmd`**，或打 `node collab.mjs ui`。

---

## 它怎麼運作（比喻）

想像兩位同事共用**一張辦公桌**和**一本交接簿**：

- 辦公桌 = 工作資料夾（預設 `.\workspace`），兩人都在這裡看檔案、改檔案。
- 交接簿 = `工作資料夾\.collab\LOG.md`，每一棒誰說了什麼都寫在裡面。
- **公司規定** = `.collab\RULES.md`：兩人上工前都要先讀，並簽名（回覆 `RULES-ACK`）。沒簽就不開工。
- **Claude 當主管**：先寫計畫，之後負責驗收。
- **Codex 當工程師**：照計畫動手做，被退件就修。

```
讀規則 ─▶ Claude 規劃 ─▶ Codex 實作 ─▶ Claude 審查 ─┐
                          ▲                         │ 沒過：列出要修的地方
                          └─────────────────────────┘
                     通過：Claude 最後一行寫 APPROVED → 結束
```

最多跑 3 輪「實作→審查」（可用 `--rounds` 調整）。想反過來（Codex 當主管、Claude 寫程式）就加 `--swap`；也可以兩個位置都用同一個 AI（`--lead claude --coder claude`）。

**角色長相跟著 AI 走，不跟著職位走**：哪個位置用 Claude，那裡就是**橘色小章魚**；用 Codex 就是**小雲朵**，用 Gemini 就是**紫色小星星**（都是自己畫的原創角色）。所以有時會出現兩隻小章魚或兩朵小雲，畫面上會標 1號、2號，左邊永遠是「規劃・審查」，右邊永遠是「實作」。某一位沒額度、換另一個 AI 接手時，那個位置的角色會轉一圈「噗」地變身。

## 這一版多了什麼（v0.13）

- **儀表板不再擠**：主畫面只留「現在誰在做、做到哪、要不要你處理、主要按鈕」。PM 對話、儀表、每一棒、紀錄、報告收進下方分頁，有新東西時分頁上會亮一個小點。
- **「跟 PM 說」**：現況那一行旁邊有按鈕，一按就跳到 PM 對話框，直接打字就能改方向。
- **少用的開關收進「⋯ 更多」**：動態、音效、音量、HTML 重播版都在裡面，頂端只剩主要按鈕。
- **更有質感的字**：英文用 Space Grotesk，數字和程式碼用 JetBrains Mono（數字等寬，跳動時不會晃），中文維持粉圓。三套都是 OFL 開源字型，授權檔一起附上，PDF 報告也用同一套。
- **整體重新整理外觀**：顏色收斂、圓角和陰影統一、區塊之間留白加大、星空背景更深更安靜。
- **自動對齊檢查**：網址加 `#align`（或 `#overlap-align=8`）會找出只差幾 px 沒對齊的區塊。
- 修正：重播一開始時間顯示成負數。
- v0.12.1 修正：像素角色背後原本有幾塊半透明的方形光暈，在深色背景上看起來像一圈暗色方框、腳中間還多一塊黑格（啟動頁左上角的小章魚最明顯，像破圖）。已拿掉，改成角色本身的柔光。
- v0.13.0：設了子代理就一定分工——每一棒實作都會拆成剛好那麼多份同時做（只設 1 個子代理時，主代理自己也做一份，所以一定分成 2 份）；AI 沒寫分工的話，系統照任務清單自動分，不夠的份數補上自我檢查、測試清單、使用說明、邊界情況。每一棒卡片多了「分工表」：每一份是誰做、負責哪一塊、改了哪些檔案、做到哪、花多久，最後合併回正本放回幾個檔案、有沒有衝突。
- v0.12.2：每一棒卡片裡的 AI 回覆改成排版好的 Markdown（粗體、標題、表格、程式碼都看得出來），右上角「原文」可以切回 AI 寫的原始文字；AI 寫的電腦檔案連結（像 `C:/…/style.css:15`）顯示成「style.css:15」小標籤，滑鼠移上去看完整路徑。

## v0.11.1 修正

| 改了什麼 | 白話說明 |
|---|---|
| **子代理分裂動畫** | 主代理要分工時，身體會像細胞分裂一樣「啵」地彈出一隻縮小版的自己，飛到下面的位置落地；版面會快速滑開讓出空間（不是一下子跳過去），整段節奏很快、有音效。子代理做完，小分身會飛回主代理身體裡，版面再收回來。動畫進行時你正在看的位置不會被推走；一捲動或按鍵，畫面就交還給你。 |
| **結案改成蓋章** | 結案時不再放彩帶，而是一顆印章壓下來，留下紅色「結案 / CASE CLOSED」和日期，墨水會稍微暈開，畫面輕輕一震，配一聲「咚」。印章留在右上角，之後打開也看得到；PDF 報告的封面也蓋了同樣的章。全部是程式畫的，沒有用圖片。 |
| **底部停止列不再被切到** | 視窗比較矮（例如 600～760 像素高）時，底部的停止列會變薄、按鈕變小，整條都看得到。任務結束後，原本那顆看起來像「已選取」的灰色「已結束」按鈕拿掉，改成一行說明：「任務已結束，AI 都已關閉，不用再按停止」。 |

## v0.11 加的功能

| 改了什麼 | 白話說明 |
|---|---|
| **畫面更有質感** | 配色收斂成少數幾個顏色，卡片改成柔和的陰影和半透明毛玻璃，間距和動畫速度重新調過，少了閃來閃去的雜訊。像素小章魚、小雲朵、小星星都保留。 |
| **外框更精緻** | 所有框都改成同一種細邊框（帶一點漸層亮邊）和同樣的圓角。每位 AI 的卡片帶有自己的淡淡顏色，**只有正在工作的那位會發光**，一眼就知道現在是誰。 |
| **星空銀河背景** | 啟動頁、儀表板和展示頁的背景換成一片星空，有一條斜過去的銀河、淡淡的星雲、會閃的星星和偶爾劃過的流星。全部是程式當場畫的（原創，沒有圖片檔），字一樣清楚、不會擋到任何東西。關掉「動態」或系統設定「減少動態效果」時只畫一張靜止的星空；切到別的分頁時就停下來不耗電。 |
| **儀表板即時更新、不延遲** | 以前儀表板每秒去問一次「有沒有新東西」，所以 AI 輸出的字平均要等約 0.5 秒、最慢約 1 秒才出現。現在改成程式一有新輸出就**馬上推送**到畫面：平均約 **0.03 秒**、95% 在 **0.06 秒**內。另外：寫紀錄檔改成整批寫、檢查子程序改成共用一次掃描、儀表板只重畫有變的那一棒、分頁在背景時每秒最多更新一次。AI 自己思考的時間沒辦法省掉，省的是 SoCollab 自己的等待。可以用 `npm run bench` 自己量。 |
| **更直覺** | 啟動頁：輪數、權限、模型、沒額度時怎麼辦、要測的網址，都收進「**進階設定**」，收起來時一行字告訴你目前的設定，不改也能直接開始。底部有一條固定的**開始列**，列出還缺什麼（還沒寫目標、哪位 AI 還沒登入），點一下就帶你過去；健檢和存成範本變成小按鈕，滑過去有說明。儀表板：上方多一行「**現在在做什麼**」，例如「Codex 正在實作（第 2 輪，共 3 輪）。你不用做什麼」；需要你的時候會變成「需要你：…」並有「去處理」按鈕。 |

| 量測（同一台機器、假的 AI 每秒輸出 60 行、跑 10 秒） | 改版前 | 改版後 |
|---|---|---|
| AI 輸出到畫面上的平均延遲 | 約 0.51 秒 | 約 0.03 秒 |
| 95% 的延遲在 | 約 0.96 秒內 | 約 0.06 秒內 |
| 最慢一次 | 約 1.07 秒 | 約 0.09 秒 |
| 程式本身卡頓（事件迴圈 p99） | 約 6 毫秒 | 約 6 毫秒 |

## v0.10 加的功能

| 新功能 | 白話說明 |
|---|---|
| **可愛音效＋傳輸聲** | 工作或訊息在 AI 之間傳過去時（接棒、PM 轉達、你插話、分派子代理），會有一段「嗶嗶叮咚」的**傳輸聲**。子代理分出去是「噗噗」、回到身體是「咕嚕」，任務打勾「叮」，PM 回話「嗶啵」，驗收通過有小號角，暫停、停止、沒額度也各有自己的聲音。聲音都是瀏覽器當場合成的（Web Audio），沒有音效檔，也是原創的。右上角有 **🔊 音效** 開關和音量條，會和語言一樣存起來。瀏覽器規定要先點過畫面才會出聲；展示頁自己開始重播時不出聲，按了播放或「從頭」才有聲音；切到別的分頁時只播重要的聲音（通過、等你、停止、出錯）。 |
| **字體整齊** | 全部畫面用同一套字級和行高，標題粗細一致；計數、時間、百分比用**等寬數字**，跳動時不會左右晃。儀表板上方整理成兩排：左邊是動作按鈕，右邊是語言、動態、音效。中英文、電腦和手機都檢查過，不會有字擠在一起、被切一半或換行換得很怪。 |
| **不要有遮擋** | 跳出來的小提示改放在**底部停止列裡**，不再蓋住內容；頁面底下會自動留出停止列的高度，捲到最底也看得到全部。英文模式下圓形儀表的字縮小放進圈內，不壓到外圈；結案的大印章改成透明、出現時間更短。啟動頁的下拉選單字不會被切掉。 |
| **遮擋檢查（開發用）** | 網址後面加 `#overlap`（例如 `…/en.html#overlap`，要等重播跑完可以寫 `#overlap=33`），頁面會自己從上捲到下，找出被別的東西蓋住的字、按鈕和輸入框，還有被切掉的字（包含下拉選單），結果顯示在左下角。平常不會跑，也不會送出任何資料。 |

## v0.9 加的功能

| 新功能 | 白話說明 |
|---|---|
| **英文模式整個都是英文** | 切到英文後，畫面、終端機訊息、錯誤、健檢、PDF 報告、PM 對話、內建規則（`RULES.md`）、保護清單（`PROTECT.txt`）、交接文件、給 AI 的指示都是**原本就寫好的英文**，不是翻譯出來的半中半英。範本也有英文版。只有你自己打的內容（目標、PRD、專案指示）維持你寫的語言。有一個自動檢查（`npm run test:english`）會用英文跑一整次，掃過終端機、檔案、PDF 和畫面，只要出現一個中文字就算失敗。 |
| **規則跟著換語言** | 換成英文時，`RULES.md` 和 `PROTECT.txt` 如果還是內建的中文版，會自動換成英文版；**你改過的不會被蓋掉**，終端機會提醒你「這份有你的修改，所以沒換」，想用英文內建版就把它刪掉再開始。 |
| **儀表板動態儀表** | 新增一排會動的儀表：整體進度環（內圈是輪數）、每個需求案號（A01…）的小圓環、每位 AI 的用量和即時活動條（子代理是小方塊）、棒數／輪數／工作時間／改動檔案／改動行數／通過的檢查（數字會往上跳）、即時活動曲線、階段時間軸（讀規則→規劃→實作→審查→驗收，有一顆會移動的光點）。動畫只用 transform／opacity，關掉「動態」或系統設定「減少動態效果」時就不動。 |
| **排版整理** | 表頭、角色卡、PM 對話和任務清單、通知、底部按鈕列都重新排過：間距一致、不互相蓋住；手機上角色卡變小、按鈕列可以左右滑、通知不會擋住內容。 |
| **畫面不會跳** | 新的一棒、提示條、清單出現時，你正在看的那一塊會留在原位，不會被推上推下。AI 的輸出和 PM 對話只有在你停在最底下時才自動跟著捲；往上看舊內容時就不動，改成出現「↓ 新訊息」按鈕。儀表的大小固定，數字更新不會推動下面的內容。 |
| **展示頁分中英兩份** | [中文展示](https://ericchung24.github.io/socollab/)、[英文展示](https://ericchung24.github.io/socollab/en.html)（英文版是整個用英文跑一次錄下來的），按 🌐 會直接換到另一份。另外多了[啟動頁預覽](https://ericchung24.github.io/socollab/launcher.html)，可以先看看啟動頁長怎樣（按開始不會真的執行）。 |

## v0.8.1 修正

| 修了什麼 | 白話說明 |
|---|---|
| **重播照時間走** | 以前重播一開始，任務清單就已經全部打勾、PM 的結案說明和「沒額度先休息」也已經出現。現在它們會在當時發生的時間點才出現：規劃那一棒交出清單才看到清單，審查打勾才變成打勾。 |
| **英文介面補齊** | 英文模式下還留著的中文補翻了：中間圓形的「第 2 輪」、分析的句子、圖表的說明、輸入框裡的提示字、插話狀態。 |
| **按鈕出錯不會整個關掉** | 以前儀表板或啟動頁某個按鈕的處理程式出錯，整個協作程式會跟著關掉（正在工作的 AI 也一起停）。現在只會回一個錯誤訊息，任務照常進行。儀表板也只接受用 127.0.0.1 或 localhost 打開（用了 `--lan` 例外）。 |
| **啟動頁可以指定 port** | `node collab.mjs ui --port 8000`（被占用時一樣會自動換一個）。 |

## 這一版多了什麼（v0.8）

| 功能 | 白話說明 |
|---|---|
| **加入 Gemini** | 除了 Claude Code 和 Codex，現在也能用 Google 的 **Gemini CLI**。三位 AI 都能當「規劃・審查」或「實作」，也都能分出子代理；某一位沒額度時，會換成另外兩位裡還有額度的那位接手（PM 也一樣）。Gemini 的角色是自己畫的**紫色小星星**（不是 Google 的標誌）。安裝檢查、登入、多個帳號、模型選擇、停止和冷卻都跟另外兩位一樣。指令：`--lead gemini`、`--coder gemini`、`--gemini-workers 2`、`--gemini-model`、`--gemini-account`。 |
| **英文版介面** | 啟動頁和儀表板右上角有 **🌐 English／🌐 繁中** 切換鈕，選了會存起來（存在 `~/.claude-codex-collab/settings.json`），下次打開就是你上次選的語言。切成英文後，終端機訊息、健檢、PDF 結案報告也是英文，並且會請 AI 和 PM 用英文回覆。指令：`--lang en` 或 `--lang zh`。（v0.9 起英文模式全部是英文，見上面。） |
| **更多模型** | 模型清單加入更多主流型號（Claude 14 個、Codex 7 個、Gemini 14 個），也可以直接打完整的型號名稱。子代理一樣自動用比主代理低一階的模型。`node collab.mjs models` 可以看清單。 |
| **拿掉舊字樣** | 左上角、PDF、說明文件裡剩下的「Claude × Codex 協作」字樣都拿掉了，統一叫 SoCollab。 |

> **Gemini 要注意的地方：** Gemini CLI 要用付費的 Google AI 方案（例如 Google AI Pro／Ultra 或公司的 Gemini Code Assist）登入才能用。Google 從 2026 年 6 月 18 日起，把免費版和 Google One 的使用者改到 Antigravity CLI，這兩種帳號在 Gemini CLI 可能用不了。`node collab.mjs doctor` 會提醒你。

## v0.7 加了什麼

| 功能 | 白話說明 |
|---|---|
| **改名 SoCollab** | 啟動頁、儀表板左上角、分頁圖示、PDF 封面都換成 SoCollab 的 logo（深色畫面用白字版）。GitHub 專案也改名成 `socollab`，展示頁網址變成 `ericchung24.github.io/socollab`。 |
| **選主代理，再各自分身** | 啟動頁「主代理」選誰規劃審查、誰動手寫（Claude＋Codex、互換、兩個 Claude、兩個 Codex）。「子代理」區每位主代理各有一個 ＋／− 計數器：Claude 分幾隻小章魚、Codex 分幾朵小雲，各 0～6 個，合計最多 8 個。分身用比自己主代理低一階的模型，畫面上從自己的 AI 身上彈出來，做完飛回自己的 AI 身上。指令：`--claude-workers 2 --codex-workers 1`。 |
| **選項不同，按鈕也不同** | 只用 Claude 時，就只出現 Claude 的模型、子代理、帳號；兩個都用才兩個都出現。分了身才出現子代理模型。選「規格書」才把 PRD 區整個打開。填了要測的網址才出現瀏覽器檢查的說明。出現、消失都有淡入、滑動的動畫。 |
| **拿掉模擬模式** | 畫面和說明都不再有「模擬」選項，按「開始」就是真的跑。展示頁用的是一次示範任務的紀錄。 |
| **正式的 PDF 結案報告** | 「⬇ 下載報告（PDF）」產生一份實務格式的結案報告：封面、文件控制（版本紀錄、審核核准、發送對象）、目錄、執行摘要、範圍與目標、**需求追溯表**、開發過程與時程（圖表）、交付內容與變更、測試與驗證、資訊安全、風險與未結事項、資源使用、後續建議、結案簽核欄，附錄放規格書、PRD、名詞說明。繁體中文，字型嵌在 PDF 裡，有頁首頁尾和「第 X 頁／共 Y 頁」。**完全在你的電腦上產生，不上傳**。任務結束時也會自動存一份到 `.collab/reports/`。原本的 HTML 重播版還在（「HTML 重播版」按鈕）。 |
| **需求案號 A01、A02…** | 每一項需求都有固定的案號：規格書、PRD 整理、任務清單、子代理分工、審查意見、PM 的說明、PDF 的追溯表都用同一個號碼。案號不會重排，新需求接在後面（A07、A08…）。跟 PM 說「A03 改成用藍色」，它就知道是哪一項。儀表板的任務清單會顯示案號，打勾時有動畫。 |
| **結案後開新專案** | 結案後，儀表板會出現「＋ 開新專案」：從啟動頁開的任務，按了就回到啟動頁，表單清空，還幫你換一個新的工作資料夾（`workspace-2`、`workspace-3`…）。上一個專案的紀錄、報告都還在原本的資料夾。 |
| **更多動態效果** | 啟動頁：控制項跟著選項滑進滑出、子代理計數器數字滾動、加一個就彈出一隻迷你分身、主代理選誰角色就換成誰、讀取中的骨架、按鈕的水波紋。儀表板：任務清單一項一項滑進來、打勾時跳一下、卡片跟著滑鼠的反光、冷卻時畫面四周結霜、停止時一圈紅光、結案時彩帶加一個「結案」印章。都只動 transform 和 opacity（順、不卡）。系統設定了「減少動態效果」會自動關，右上角也能隨時關。 |
| **粉圓體** | 介面字型改成 jf open 粉圓（Huninn），檔案就放在 `fonts/`，不用連網路；程式碼和紀錄還是等寬字。PDF 也用粉圓體，粉圓沒有的字會自動改用電腦裡的中文字型。 |

動態效果的參考（只參考想法、節奏和曲線，程式碼和動畫都是自己寫的 CSS / JavaScript，沒有用任何人的素材，也沒有加 Lottie 或 Rive 的播放程式）：

| 參考 | 用在哪裡 |
|---|---|
| [60fps.design](https://60fps.design) | 小地方的回饋：計數器數字往上／往下滾、按下去縮一下、hover 浮起 |
| [Ripplix](https://ripplix.com) | 按鈕水波紋、讀取中的骨架閃光、提示框滑入滑出 |
| [Design Spells](https://designspells.com) | 會讓人笑的小細節：加一個子代理就彈出一隻迷你分身、主代理換人時角色跳一下、結案印章、卡片跟著滑鼠反光 |
| [Motion Reference（takayustudio）](https://motion-reference.takayustudio.jp) | 一個接一個出現的節奏（每項錯開 40～90 毫秒）、出現比消失慢 |
| [Zajno Motion](https://motion.zajno.com) | 曲線：出現用稍微超過再回來的彈性曲線，消失用乾脆的加速曲線 |
| [LottieFiles](https://lottiefiles.com)、[Rive](https://rive.app/marketplace) | 沒有用：不拿別人的動畫檔、也不加它們的播放程式（授權要一個一個確認，檔案也大） |

這次看的是這些網站的分類頁和原則說明（例如 Zajno 講的緩動、錯開時間、跟隨動作），沒有照抄任何一個作品。

## v0.6 加了什麼

| 功能 | 白話說明 |
|---|---|
| **餵 PRD** | 啟動頁有一格「📄 PRD」：貼上內容、選檔案或直接拖進來（Markdown、文字檔、Word `.docx`、PDF、PowerPoint `.pptx`、網頁）。檔案只在你的電腦上轉成文字，不會上傳到別的地方。放了 PRD 會自動用規格書模式：PM 先讀完，整理成規格書和任務清單，只問 PRD 沒寫清楚或前後矛盾的地方，你確認後按「▶ 照規格書開發」才開工。PRD 存成 `.collab/PRD.md`，之後每一棒都看得到（跟規格書不一樣時照規格書）。指令：`node collab.mjs --prd 需求.docx`，沒寫目標就用 PRD 的標題。 |
| **看 Markdown 排好版** | 儀表板右上角「📄 文件」：PRD、規格書、專案指示、匯入的資料、協作規則、交接文件、交接簿，都用排好版的樣子看（標題、清單、打勾清單、表格、程式碼、引言、Mermaid 流程圖），一鍵切換看原文、複製原文。PM 的回答、規格書預覽、階段成果也用同一套排版。文件裡的程式碼不會被執行，連結只接受 http、https、mailto。 |
| **像素風角色** | 橘色小章魚和小雲朵重畫成原創的點陣圖（不是官方 logo）：一格一格的方塊、少少幾個顏色，腳會划、雲會呼吸、會眨眼，冷卻時閉眼睡覺。分身、變身、飛回身體、粒子特效也都改成一格一格跳的像素動畫。 |
| **停止和冷卻真的會停** | 按停止或冷卻時，AI 自己另外開的程式（例如 codex.exe、它在跑的指令）也會一起關掉，畫面不會卡在「進行中」。 |

## v0.5 加了什麼

| 功能 | 白話說明 |
|---|---|
| **PM 對話框** | 儀表板右邊有一位 PM。隨時問它「現在在幹嘛」，它用白話回答；說「標題改藍色」，它會轉告正在工作的 AI；說「馬上停、改方向」，它會打斷目前這一棒重來。PM 只能看、不能改檔案。PM 那位 AI 沒額度時，自動換另一位當 PM。 |
| **規格書模式** | 開發方式選「📝 規格書」：PM 先分幾輪細問（每題有選項、預設值，也能自己打），右邊即時長出一份規格書草稿，可以直接改。滿意了按 **▶ 照規格書開發**，存成工作資料夾的 `SPEC.md`，之後每一棒都照它做；下次同一個資料夾會沿用。 |
| **任務清單** | 規劃時會列出 `- [ ]` 任務清單，審查時打勾；儀表板有進度條。 |
| **階段成果和結案** | 每次審查通過，PM 會用白話說明：做了什麼、有哪些功能、怎麼試用、已知限制、下一步建議。滿意按 **✔ 結案**（寫一份交接文件 `.collab/HANDOFF.md`、存報告、收掉子代理）；還想加功能就在框框裡打字按「繼續做」。結案後想再加：`node collab.mjs --resume -w 資料夾 "新的需求"`。 |
| **子代理（分身）** | 「子代理」選 2～4：主管會把這一輪的工作拆成互不相干的幾份，工程師分裂成幾個迷你分身，各自拿一份資料夾副本同時做，做完把改的檔案放回正本（兩個分身改到同一個檔案時，留先交的，記下來給審查看）。分身用比主代理**低一階**的模型。畫面上分身會從角色身上彈出來，做完再飛回身體裡。 |
| **選模型** | Claude、Codex 各有主代理和子代理的模型下拉選單；子代理預設低一階。每個工作資料夾會記住你的選擇。`node collab.mjs models` 看有哪些。 |
| **沒額度自動換** | 某一位沒額度：跳出提示讓你選「換同一個 AI 的其他帳號」「換另一個 AI 接手」或「等它恢復」；勾「自動換」就不問。恢復後可以一鍵換回來。 |
| **線上網站測試** | 填「要測的網址」（或 `index.html`），每次實作完用真的瀏覽器打開：截圖、記下錯誤，交給審查。只看不動，不填表單、不登入。第一次要 `node collab.mjs browser install`（會先問你）。 |
| **報告的圖表** | 報告和儀表板有每一棒花的時間、改了幾行、誰做了多少的圖表。 |
| **選工作資料夾** | 啟動頁可以瀏覽、選資料夾。 |
| **專案指示、匯入規格或流程圖** | 啟動頁「專案指示」存成 `.collab/PROJECT.md`，每一棒都會看；也可以貼上或選擇 Markdown、Mermaid 流程圖檔，Word、PDF、PowerPoint 也能直接選。 |
| **範本 12 個** | 開發新專案、小工具、學習筆記整理、形象網站、API、修 bug、重構、補測試、寫 README、資料整理、網站測試、練習用小網頁。 |
| **內建協作規則** | RULES.md 預設就是目前常見的好做法：先寫計畫和驗收標準、小步修改、每步自己驗證、審查只退具體問題、不偷改測試、不擴大範圍。 |
| **內建金鑰保護** | 規則裡寫好「金鑰不寫死、用環境變數、`.env` 不提交」等；`.env`、私鑰、雲端帳號設定一律算受保護檔案；每一棒改過的檔案會掃描像金鑰的字串，抓到就停下來問你；畫面、交接簿、報告裡出現的金鑰都會遮住。 |
| **權限預設全開** | 兩位 AI 預設不會停下來問（可以改檔案、跑指令）。可以在下拉選單改成比較保守的。安全網一直都在：只能在工作資料夾、受保護檔案、一次刪很多檔、緊急停止。 |
| **冷卻（暫停）** | 按「🧊 冷卻」：兩位 AI 馬上放下手上的工作，等你按「繼續」；剛剛那一棒會從頭重做。 |
| **畫面** | 全息玻璃風格的儀表板，粒子特效會跟著階段變（見下面「畫面和動態效果」）。 |

另外還有三個安全設計：

- **儀表板**：瀏覽器裡一頁看全部。左右兩張卡片是 Claude 和 Codex，正在做事的那張會亮起來，中間的箭頭指向輪到誰、顯示第幾輪；下面是每一棒的時間軸，點開可以看那一棒的完整輸出和改了哪些檔案（綠色＝新增、黃色＝修改、紅色＝刪除）。
- **緊急停止**：儀表板底部的紅色大按鈕，按下去兩位 AI 立刻被關掉。
- **插話和暫停**：跑到一半想補一句（「標題改藍色」），在儀表板打字送出，下一棒就會收到；想先看看再繼續，按「暫停」，目前這一棒做完就停下來等你。
- **操作收據**：每一棒開工、收工都記在 `.collab\journal.jsonl`（幾點開始、幾點結束、結束碼、改了哪些檔案）。當機、關視窗、按停止都不會不見，下次用 `--resume` 先告訴你停在哪，再從最後完成的那一棒之後接著做，不會重做已經完成的部分。

用的是你自己的方案額度：Claude 用你登入的 Claude 帳號（Pro/Max），Codex 用你登入的 ChatGPT 帳號，**不需要 API key**。程式會把 `ANTHROPIC_API_KEY`、`OPENAI_API_KEY`、`CODEX_API_KEY` 從子程序裡拿掉，避免不小心改成按用量計費。請只用在你自己的工作上。

想先看儀表板長怎樣：用瀏覽器打開這個資料夾裡的 `dashboard-preview.html`，那是一次示範任務的紀錄（第 2 輪，Codex 正在實作，有一則插話已送到、一則在排隊，下面有這個資料夾以前跑過的任務）。快照裡的按鈕按了不會有反應。

---

<a id="windows-詳細安裝"></a>

## 第一次安裝（Windows PowerShell）

> 打開「開始」→ 搜尋 **PowerShell** → 開啟。提示字元前面有 `PS` 就對了。

**1. 安裝 Node.js（20 版以上）**

到 https://nodejs.org 下載 LTS 版安裝，或在 PowerShell 執行：

```powershell
winget install OpenJS.NodeJS.LTS
```

裝好後**關掉 PowerShell 再重開**，確認：

```powershell
node --version
```

**2. 安裝 AI 的終端機工具**

```powershell
npm i -g @anthropic-ai/claude-code
npm i -g @openai/codex
npm i -g @google/gemini-cli   # 想用 Gemini 才要裝
```

> 如果出現「因為這個系統上已停用指令碼執行」：把 `npm` 換成 `npm.cmd` 再跑一次，例如 `npm.cmd i -g @openai/codex`。之後的 `claude`、`codex` 也一樣可以換成 `claude.cmd`、`codex.cmd`。

**3. 分別登入（各做一次就好）**

```powershell
claude
```

照畫面在瀏覽器登入你的 Claude 帳號，看到對話畫面後輸入 `/exit` 離開。

```powershell
codex login
```

選 **Sign in with ChatGPT**，在瀏覽器登入。

想用 Gemini 的話：

```powershell
gemini
```

選 **Sign in with Google**，在瀏覽器登入你付費方案的 Google 帳號，看到對話畫面後輸入 `/quit` 離開。也可以在啟動頁的「帳號」區按「登入」。

**4. 解壓縮這個專案**

假設 `socollab.zip` 在「下載」資料夾：

```powershell
Expand-Archive -Path "$HOME\Downloads\socollab.zip" -DestinationPath "$HOME\socollab" -Force
cd "$HOME\socollab"
dir
```

`dir` 應該要看到 `collab.mjs`、`start-collab.cmd`、`README.md`、`lib`。看到了就代表位置對了。

> 用檔案總管「解壓縮全部」也可以，它會解到 `下載\socollab`，那就改成 `cd "$HOME\Downloads\socollab"`。zip 裡面沒有再包一層資料夾。
>
> 從 GitHub 下載的話：按綠色的 **Code** → **Download ZIP**。GitHub 的 zip 裡面會多包一層 `socollab-main` 資料夾。也可以用 git：`git clone https://github.com/EricChung24/socollab.git`，`cd` 進那一層就對了。

這個專案**不用 `npm install`**，只用 Node 內建的功能，沒有任何相依套件。

**5. 健檢（建議）**

```powershell
node collab.mjs doctor
```

它會一項一項檢查：Node 版本、`claude` 和 `codex` 有沒有裝、有沒有登入、是不是用方案登入（不是 API key）、儀表板的連接埠能不能用、工作資料夾能不能寫（放在 OneDrive 裡、路徑太長、磁碟快滿都會提醒）。每一項會打 ✔、⚠ 或 ✖，有問題的下面會寫「→ 怎麼修」。全部 ✔ 就可以開始了。健檢不會呼叫 AI，不花額度。

健檢也會寫出 `claude`、`codex` 是在哪裡找到的。找不到時會列出找過哪些地方，並給你安裝指令。

在 Windows 上，健檢也會告訴你兩個 AI 會怎麼啟動。用 npm 裝的 `claude.cmd`、`codex.cmd` 其實只是捷徑，程式會找出背後真正的檔案，直接用 node 啟動，不經過 cmd.exe。這樣中文、引號不會被弄亂，按 Ctrl+C 也不會跳出「終止批次工作 (Y/N)?」。

### Mac 怎麼裝

> 打開「終端機」（Terminal，在「應用程式 → 工具程式」裡，或按 ⌘ 空白鍵搜尋 Terminal）。

完整的第一次安裝步驟在最上面的 [Mac：第一次安裝](#mac-快速開始)。這裡是卡住時的補充。

只要 `claude`、`codex` 有裝好，就算它們不在 PATH 裡（例如用 nvm、fnm、Volta、Homebrew、官方安裝程式裝的），這個程式也會自己去這些常見位置找：`/opt/homebrew/bin`、`/usr/local/bin`、`~/.local/bin`、`~/.claude/local`、npm 的全域資料夾、`~/.nvm`、`~/.volta/bin`、fnm 的資料夾，還有正在用的那個 Node 旁邊。都找不到的話，可以直接告訴它完整路徑：

```bash
which claude            # 看它在哪裡
export COLLAB_CLAUDE_BIN="/完整/路徑/claude"
export COLLAB_CODEX_BIN="/完整/路徑/codex"
node collab.mjs ui
```

（也可以用 `CLAUDE_BIN`、`CODEX_BIN`。）

---

## 開始用

### 最簡單：啟動頁

在檔案總管裡**雙擊 `start-collab.cmd`**，或在 PowerShell 輸入：

```powershell
node collab.mjs ui
```

瀏覽器會打開「啟動頁」：

1. 「範本」下拉選單選一個（開發新專案、小工具、學習筆記、修 bug、補測試、寫 README…），或自己寫目標，也可以放一份 PRD。
2. 「主代理」選誰規劃審查、誰動手寫；「子代理」用 ＋／− 決定每位主代理要分幾個分身；「最多幾輪」「模型」都是下拉選單。只用到一種 AI 時，另一種 AI 的選項會自動收起來。
3. 「帳號」區塊選 Claude 和 Codex 各要用哪個帳號（見下面「換帳號」）。
4. 先按 **健檢**，全部 ✔ 再按 **開始**。頁面會自動跳到這次任務的儀表板。

如果那個資料夾有上次沒做完的任務，啟動頁會多一個「接著上次做」的按鈕。常用的目標可以按「存成範本」，存在 `templates.json`，用記事本也能改。

啟動頁和儀表板一樣只開在 `127.0.0.1`，網址帶通行碼，同一時間只跑一個任務。那個黑色視窗要開著；按 Ctrl+C 就關掉（正在跑的任務也會緊急停止）。

### 換帳號

同一台電腦可以放好幾個 Claude 帳號和 Codex 帳號（例如「工作」和「個人」），要用哪個就切過去，不用每次登出再登入。

**在啟動頁：** 「帳號」區塊的下拉選單選帳號，選了就會一直用它。選「＋ 新增帳號…」取個名字，按「登入」會開一個新視窗，照畫面在瀏覽器登入你要的那個帳號；登入好了，頁面上的燈會變綠。「平常的登入」就是你直接打 `claude`、`codex` 時用的那一個。

**用指令：**

```powershell
node collab.mjs account                        # 看有哪些帳號、各自登入了誰
node collab.mjs account add claude 工作         # 新增
node collab.mjs account login claude 工作       # 登入（會開瀏覽器）
node collab.mjs account use claude 工作         # 之後都用它（改回來：use claude default）
node collab.mjs account logout codex 個人       # 登出
node collab.mjs account remove codex 個人       # 刪掉這個帳號和它的登入
node collab.mjs -w .\my-app --codex-account 個人 "目標"   # 只有這一次用別的帳號
```

怎麼做到的：每個帳號是一個獨立的資料夾（`C:\Users\你\.claude-codex-collab\accounts\claude\工作\`），跑的時候用 `CLAUDE_CONFIG_DIR`、`CODEX_HOME` 告訴 claude / codex 用哪個資料夾，這兩個是工具本身提供的設定。登入和登出都交給 claude / codex 自己，**這個程式不會看到、也不會存你的密碼或登入憑證**，只記帳號名字和「現在用哪個」。

要知道的事：

- 新帳號是全新的設定：你在平常的 Claude Code 裡設過的東西（設定檔、記憶、MCP 伺服器）不會跟過去。
- 刪除帳號會連同它的登入一起刪掉，之後要用要重新登入。
- 健檢（`doctor`）會檢查「現在選的那個帳號」有沒有登入。儀表板的兩張卡片上也會寫這次用哪個帳號。
- 登入視窗裡如果出錯，錯誤訊息會同時出現在啟動頁的「帳號」區，下面附上可以重試的指令。沒裝 `claude` 或 `codex` 時，帳號區會直接顯示安裝指令。
- 舊版的 Claude Code 沒有 `claude auth login`：這時登入視窗會改開 Claude 本身，請在裡面輸入 `/login`，登入完輸入 `/exit`。建議先更新：`claude update`。
- Mac 上的登入視窗是用「終端機」開一個 `.command` 檔（放在 `~/.claude-codex-collab/accounts/`）。開不起來時，頁面會顯示一行指令，貼到終端機執行就好。
- 換帳號功能在 Linux 上用假的 claude / codex 測過，也模擬過 Mac 的情況（工具只裝在 nvm、Volta 這類地方、PATH 很短）；還沒在真的 Windows 和 Mac 上測過。

### 用指令

**跑一個小任務試試**（建議每個任務用一個新資料夾）：

```powershell
node collab.mjs -w .\hello "做一個顯示今天日期的 hello 網頁"
```

程式會自動用瀏覽器打開儀表板。終端機也會印出網址，像這樣：

```text
儀表板：http://127.0.0.1:7788/?t=8fe71a94af415bf6df205c1a
```

網址最後的 `t=...` 是這次的通行碼，每次都不一樣，沒有它就打不開。

**比較大的任務、加上子代理**：

```powershell
node collab.mjs -w .\todo-app --claude-workers 1 --codex-workers 2 "用 HTML 和 JavaScript 做一個待辦清單網頁，資料存在 localStorage"
```

跑完後成果在 `.\todo-app`，對話紀錄在 `.\todo-app\.collab\LOG.md`，PDF 結案報告在 `.\todo-app\.collab\reports\`。

### 緊急停止

四種方法都可以，效果一樣：

1. 按儀表板底部的紅色 **■ 緊急停止**。
2. 在啟動頁（`node collab.mjs ui`）的「任務進行中」卡片按 **■ 停止這個任務**。
3. 在跑程式的 PowerShell 按 `Ctrl + C`（按兩次會直接強制結束）。
4. 在工作資料夾的 `.collab` 裡建立一個叫 `STOP` 的檔案：

   ```powershell
   New-Item .\todo-app\.collab\STOP
   ```

停止會把兩位 AI **和它們叫出來的所有程式**一起關掉（例如 Codex 底下的 codex.exe、AI 跑的指令、子代理、AI 開的開發伺服器）。程式工作時每隔幾秒會記下「誰是誰叫出來的」，所以就算中間有程式先結束、斷了上下關係，也找得到。Windows 用 `taskkill /T /F`，Mac / Linux 先請它們結束，幾秒後還在就強制關掉。萬一還有程式抓著不放，最多等 6 秒就直接算停止，儀表板會顯示「停止中」再變成「被緊急停止」。

停下來之後，做到一半的檔案會留著，收據會記下「被緊急停止」。

想確認自己的電腦上停止真的有效，可以跑：`node scripts/test-stop.mjs`（用假的 AI 測，不花額度，約 30 秒）。

### 插話：跑到一半補充指示

在儀表板中間的「✎ 插話給下一棒」框框打字，選要給誰（下一棒、只給 Claude、只給 Codex），按 **送出**。

- 正在做的那一棒收不到（它已經開工了），**下一棒開始時**會把你的話加進工單，並標註「使用者補充的指示，優先照做」。
- 框框下面會顯示每則插話的狀態：「⏳ 等下一棒收」或「✔ 第 6 棒已收到」。那一棒的卡片上也會標出它收到了什麼。
- 讀規則那一棒不會收插話，會留給真正做事的那一棒。
- 插話和規則衝突時，以規則為準（AI 會在回覆裡說明）。

不想開瀏覽器也可以：把文字存成工作資料夾裡的 `.collab\NOTE.txt`，程式讀到就會收下並刪掉這個檔案。

```powershell
Set-Content -Path .\todo-app\.collab\NOTE.txt -Value "標題改成深藍色" -Encoding UTF8
```

### 冷卻：讓兩位 AI 先放下手邊的工作

按儀表板底部的 **🧊 冷卻**。正在做的那一棒**馬上被打斷**（AI 和它叫出來的程式都會關掉），狀態變成「冷卻中」。做到一半的改動會留著。這時可以打開資料夾看看、插話，再按 **▶ 繼續**：同一棒會重新開始，而且會帶上剛才做到哪裡、改了哪些檔案，接著做。

也可以用檔案：在 `.collab` 裡建立 `PAUSE` 檔就冷卻，刪掉就繼續。

```powershell
New-Item .\todo-app\.collab\PAUSE        # 冷卻
Remove-Item .\todo-app\.collab\PAUSE     # 繼續
```

冷卻和緊急停止的差別：冷卻是「先放下，原地等你按繼續」；緊急停止是「整個任務結束，之後用 `--resume` 接著做」。冷卻中也可以按緊急停止。

### 跑完的總結和歷史

跑完後終端機會印出總結，儀表板也會多一塊「任務總結」：

```text
總共 7 棒、2 輪，AI 實際工作 6 分 12 秒
  Claude：4 棒，2 分 40 秒
  Codex：3 棒，3 分 32 秒
  你插話：2 則
資料夾總變化：新增 index.html, style.css；修改 README.md
```

「資料夾總變化」是從這個任務第一棒開始前，到結束時的比較（用 `--resume` 接著做的也算在同一個任務裡）。同樣的總結也會寫在交接簿 `LOG.md` 最後面。

同一個工作資料夾跑過兩個以上的任務時，儀表板最下面會列出「這個資料夾跑過的任務」：開始時間、目標、結果、幾輪幾棒、AI 工作時間。

### 畫面和動態效果

啟動頁和儀表板是深色的**全息玻璃風格**：毛玻璃卡片、細細發光的邊、四個角的括號、很淡的掃描線和網格，輪數是一個環狀儀表。兩邊各有一個會動的原創**像素風**角色（不是官方 logo，畫在 `lib/pixel.mjs`，每隻 24×24 格）：

- **Claude：橘色小章魚**，六隻腳一格一格划、會眨眼，工作時划得比較快。
- **Codex：小雲朵**，會呼吸、會眨眼，旁邊有像素小星星閃。
- **中間一道能量光束**：光點從交棒的一方流向正在工作的一方。誰在做事，誰就亮起來；在等的那位會變暗。

**粒子特效跟著階段換**（整頁背景一層，不擋按鈕）：

| 階段 | 特效 |
|---|---|
| 規劃 | 思緒光點順著流場飄，靠近的會連成星座 |
| 實作 | 從工程師身上噴出小方塊（程式碼碎片）；有分身時還有粉紅小光點 |
| 修正（第 2 輪以後的實作） | 琥珀色小火花 |
| 審查 | 一道綠色掃描光從左掃到右，掃過的地方亮起綠點 |
| 冷卻 | 雪花慢慢飄下來 |
| 沒額度 | 角色旁邊冒出 Zzz |
| 規格書 | 問號泡泡往上飄 |
| 階段成果 | 金色亮片 |
| 通過、結案 | 彩帶煙火 |
| 出錯、停止 | 紅色雜訊閃一下 |

（粒子特效的氛圍參考了 3dskill.dev 那種深色背景、即時粒子流場的感覺，程式是自己寫的 2D canvas，沒有用它的程式或素材。）

儀表板還會：

- **接力球**：光束上那顆球會滾到正在工作的那一邊，換人時跳一下。
- **子代理分裂**：分身從角色身上彈出來（像細胞分裂），各自顯示在做哪一份、最新一行；做完依序飛回身體，角色「咕嚕」一下。
- **換人變身**：沒額度換 AI 時，那個位置的角色轉一圈變成另一個角色。
- **計時器和音量條**、**輸出一行一行冒出來**、**右下角小提示**、**最上面的進度條**。

右上角的「動態」按鈕可以整個關掉（啟動頁也有）。系統設定要求「減少動態效果」時，預設也是關的；關掉後粒子完全不畫。

### 工單、報告、重播、通知

- **📄 工單**：每一棒卡片上的按鈕，打開就是那一棒「實際交給 AI 的完整內容」（目標、規則、上一棒的回覆、你的插話）。想知道 AI 為什麼這樣做，先看它收到什麼。工單也存在 `.collab\turns\…-prompt.md`。
- **⬇ 下載報告**：右上角。把整個畫面、每一棒的工單、每個檔案的逐行差異存成**一個 HTML 檔**，不用網路就能打開。裡面有你的目標、程式碼和 AI 的回覆，寄給別人前先看一下有沒有不想給人看的東西。任務結束時也會自動存一份到 `.collab\reports\`。
- **▶ 重播**：打開報告檔，按「重播這次任務」，就會把整個任務當動畫再演一次（每一棒壓成幾秒），可以暫停、拉進度、調 0.5×～4× 速度。重播時按鈕都能按，但不會真的叫 AI 做事。
- **🔔 通知**：右上角打開後，就算你切到別的視窗，「等你批准」和「任務結束」時也會跳出桌面通知，分頁標題也會閃。

### 看每個檔案改了哪幾行

每一棒的卡片下面會列出改了哪些檔案（`+` 新增、`~` 修改、`−` 刪除），旁邊有 `+3 −1` 代表加了 3 行、刪了 1 行。**點檔名**就會跳出逐行差異：綠色是新加的、紅色是刪掉的，兩邊都有行號。任務結束後，總結裡也可以點，看的是整個任務從頭到尾的變化。

二進位檔（圖片、壓縮檔）或超過 512 KB 的檔案只記錄「有改」，不逐行比較。

### 操作紀錄

儀表板下面的「操作紀錄」一行一個動作：誰、在第幾棒、幾點幾分、做了什麼（跑了哪個指令、讀了哪個檔案、改了哪個檔案）。可以只看某一位、只看改檔案，或搜尋例如 `npm`、`index.html`。紀錄也寫在收據裡，`--resume` 之後還在。

### 受保護的檔案：動到會先問你

有些檔案不該被 AI 隨手改，例如 `.env`（放密碼的）、金鑰、`secrets\` 資料夾、GitHub 自動部署設定。只要某一棒**新增、修改或刪除**了這些檔案，或**一次刪掉超過 5 個檔案**，那一棒做完就會停下來，狀態變成「等你批准」：

- **✔ 沒問題，繼續**：保留 AI 的改動，接著做。
- **↩ 還原這些檔案再繼續**：改過的放回原本的內容、新加的刪掉、刪掉的放回來，然後接著做；下一棒會收到「這些檔案被還原了，不要再動」的提醒。
- **■ 緊急停止**：先停下來。下次 `--resume` 會再問你一次。

點檔名可以先看改了什麼再決定。沒開儀表板的話，在 `.collab` 裡建立 `APPROVE` 檔（繼續）或 `REVERT` 檔（還原再繼續）也可以。

清單在 `.collab\PROTECT.txt`，一行一個規則，可以自己加減：

```text
.env            ← 沒有 / ：比對檔名，任何一層資料夾都算
*.pem           ← * 代表任意幾個字
secrets/**      ← 有 / ：從工作資料夾開始比對，** 代表任意幾層資料夾
```

改了這個檔案，下次啟動才生效，避免 AI 跑到一半自己把保護拿掉。

### 中斷了，接著做

```powershell
node collab.mjs --resume -w .\todo-app
```

它會先告訴你：

```text
已完成：Claude規劃 → Codex實作(第1輪) → Claude審查(第1輪)
停在：第 6 棒 Codex（實作），被緊急停止
這一棒開始後，工作資料夾到現在的變化：修改 index.html
```

然後從沒做完的那一棒重新開始，前面做完的不會重做。輪數用完還沒通過，也可以多給幾輪接著做：`--resume -r 5`。

### 規則檔

第一次跑時會在 `.collab\RULES.md` 建立預設規則（只在工作資料夾裡工作、不碰 `.collab`、不連外部服務、不放密碼……）。你可以用記事本改：

```powershell
notepad .\todo-app\.collab\RULES.md
```

改過之後，兩位 AI 下次上場前會重新讀一次並確認。如果有一位回覆說做不到某條規則（沒寫 `RULES-ACK`），程式會為了安全停下來。

### 常用選項

| 選項 | 作用 |
|---|---|
| `-w .\資料夾` | 兩位 AI 共用的工作資料夾（預設 `.\workspace`） |
| `-r 5` | 最多 5 輪「實作→審查」（預設 3） |
| `--resume` | 讀收據，從上次停下的地方接著做 |
| `--swap` | 角色互換：Codex 規劃/審查，Claude 實作 |
| `--lead claude --coder claude` | 兩個位置用同一個 AI（兩隻小章魚；`codex` 就是兩朵小雲） |
| `--claude-workers 2` | 實作時 Claude 分出 2 個子代理（0～6） |
| `--codex-workers 1` | 實作時 Codex 分出 1 個子代理（0～6） |
| `--gemini-workers 1` | 實作時 Gemini 分出 1 個子代理（0～6；三種合計最多 8 個） |
| `--lead gemini` | 讓 Gemini 規劃・審查（`--coder gemini` 讓它實作） |
| `--gemini-model flash` | 指定 Gemini 模型（`node collab.mjs models` 看清單） |
| `--lang en` | 介面、訊息、PDF 報告用英文，也請 AI 用英文回覆（`zh` 換回繁中；會記住） |
| `--workers 3` | 舊寫法：動手寫的那位 AI 分出 3 個子代理 |
| `--perm full` | 權限：`full` 全開（預設）、`workspace`、`edits`（只改檔案，最保守） |
| `--spec` | 規格書模式（PM 先細問，按「照規格書開發」才開工） |
| `--prd <檔案>` | 餵 PRD（md、txt、docx、pdf、pptx、html）：PM 整理成規格書和任務清單，你確認後才開工；沒寫目標就用 PRD 的標題 |
| `--auto-close` | 做到一個段落就自動結案，不等你按 |
| `--check-url index.html` | 每次實作完用真的瀏覽器檢查這個網址或檔案 |
| `--auto-switch` | 沒額度時不問，直接換帳號或換另一個 AI |
| `--claude-model opus` | 指定 Claude 模型（`--claude-sub-model` 指定子代理的） |
| `--codex-model 名稱` | 指定 Codex 模型（`--codex-sub-model` 指定子代理的） |
| `--claude-account 工作` | 這次用哪個 Claude 帳號（預設：`account use` 選的那個） |
| `--codex-account 個人` | 這次用哪個 Codex 帳號 |
| `--timeout 30` | 每一棒最多等 30 分鐘（預設 20） |
| `--port 7788` | 儀表板的連接埠（被占用時會自動換一個） |
| `--no-open` | 不要自動打開瀏覽器 |
| `--no-dashboard` | 完全不開儀表板，只看終端機 |
| `--lan` | 讓同一個 Wi-Fi 的手機也能看儀表板（請先看下面的風險） |
| `doctor` | 健檢，不跑任務：`node collab.mjs doctor`（加 `-w 資料夾` 會一起檢查那個資料夾） |
| `ui` | 打開啟動頁：`node collab.mjs ui` |
| `account` | 管理帳號：`node collab.mjs account`（見上面「換帳號」） |
| `models` | 看有哪些模型可選：`node collab.mjs models` |
| `browser install` | 安裝網站測試要用的瀏覽器（會先問你）：`node collab.mjs browser install` |

### 用手機看（選用，有風險）

```powershell
node collab.mjs --lan -w .\todo-app "..."
```

終端機會多印一行「手機（同一個 Wi-Fi）：http://192.168.x.x:7788/?t=...」，用手機打開那個網址。Windows 可能會跳出防火牆詢問，要允許 Node 在「私人網路」連線才連得到。

**風險：** 平常儀表板只開在 `127.0.0.1`，只有你這台電腦自己連得到。加了 `--lan` 之後，同一個網路上的任何裝置都連得到它，只靠網址裡的通行碼擋住。拿到完整網址的人可以看到兩位 AI 的所有輸出，也可以按緊急停止、暫停，還能**插話**（等於能對兩位 AI 下指示，它們仍受規則檔限制），也能替你**批准或還原受保護的檔案**。啟動頁（`ui`）永遠只開在本機，沒有 `--lan`。所以：只在家裡或你信任的網路用，不要在咖啡店、公司訪客網路用，不要把網址傳給別人，用完就結束程式（通行碼每次重開都會換）。

---

## 安全須知（請先讀）

讓兩個 AI 在同一個資料夾裡改檔案，等於把鑰匙交給兩位新同事。這一版照你的要求**權限預設全開**（不會一直停下來問），所以下面的安全網更重要：

- **只用專用資料夾**：程式會拒絕把你的使用者主資料夾（`C:\Users\你`、`/Users/你`）或磁碟根目錄當工作資料夾。請不要指向放重要資料的資料夾。
- **權限三種**（啟動頁的下拉選單，或 `--perm`）：
  - `full`（預設）：Claude 用 `--permission-mode bypassPermissions`、Codex 用 `--sandbox danger-full-access`，可以改檔案、跑指令、不會停下來問。Claude Code 官方文件提醒這個模式最好用在隔離的環境；在 Mac/Linux 上**不能用 root 或 sudo 執行**。
  - `workspace`：可以改檔案、跑指令，但 Codex 只能寫工作資料夾（`--sandbox workspace-write`），Claude 保留它自己的檢查（`acceptEdits`）。
  - `edits`：只能改檔案，不能跑指令（最保守）。
- **讀規則、PM 一律只能看**：Claude 只給讀檔工具（`dontAsk`）、Codex 用 `--sandbox read-only`。PM 從不改檔案。
- **不管哪一種權限都還在的安全網**：受保護的檔案（`.env`、金鑰、雲端帳號設定、`secrets/`）被動到會停下來問你，還能一鍵還原；一次刪很多檔案也會停；緊急停止隨時可按；每一棒改過的檔案會掃描像金鑰的字串。
- **規則檔是「說好的」，不是「鎖住的」**：RULES.md 靠 AI 自己遵守；真正擋住越界的是上面的權限和安全網。
- **想要能「後悔」**：受保護清單以外的檔案不會自動還原。在工作資料夾先 `git init` 並 commit 一次，AI 改壞了可以用 git 還原。儀表板可以看每一棒逐行改了什麼。
- **子代理**在系統暫存資料夾的副本裡工作，做完只把改過的檔案放回工作資料夾；任務完成或結案時副本會刪掉（緊急停止或出錯時會留著，方便接著做）。
- 每一棒都會用掉你方案的額度；子代理是同時跑好幾個，用得比較快。讀規則每位 AI 每個任務只會讀一次（規則改了才重讀）。

---

## 檔案說明

```
socollab\
├─ start-collab.cmd        Windows 雙擊就打開啟動頁
├─ collab.mjs              主程式：讀參數、輪流呼叫、規則確認、收據、--resume、緊急停止、受保護檔案
├─ templates.json          啟動頁的範本（可以自己改）
├─ lib\agents.mjs          怎麼呼叫 claude / codex、把即時輸出印出來、關掉整串子程序；還有自動測試用的假 AI
├─ lib\launch.mjs          找 claude / codex 在哪裡（PATH 和常見安裝位置），Windows 的 npm 捷徑改用 node 直接跑
├─ lib\hints.mjs           依照 Windows / Mac 給不同的安裝、登入說明
├─ lib\dashboard.mjs       本機儀表板（Node 內建 http，不用任何外部網站或 CDN）
├─ lib\launcher.mjs        啟動頁（node collab.mjs ui）
├─ lib\journal.mjs         操作收據、檔案快照、「改了哪些檔案」的比對
├─ lib\diff.mjs            逐行差異
├─ lib\protect.mjs         受保護的檔案規則
├─ lib\doctor.mjs          健檢（node collab.mjs doctor）
├─ lib\accounts.mjs        換帳號：每個帳號一個資料夾，登入交給 claude / codex 自己
├─ lib\account-cli.mjs     node collab.mjs account 指令
├─ lib\theme.mjs           全息玻璃風格、能量光束、階段粒子特效（啟動頁和儀表板共用）
├─ lib\pixel.mjs           像素風的小章魚和小雲朵（點陣圖和一格一格的動畫）
├─ lib\docread.mjs         把 PRD 檔案轉成文字：docx、pptx、pdf、html、txt（不用外部套件）
├─ lib\mdview.mjs          Markdown 排版（表格、程式碼、打勾清單、Mermaid 流程圖），文字都先跳脫
├─ lib\pm.mjs              PM：規格書的提問、聊天、階段成果說明、任務清單
├─ lib\pmui.mjs            儀表板上的 PM 對話框、規格書、結案畫面、任務清單
├─ lib\workers.mjs         子代理：拆工作、複製資料夾、合併回來
├─ lib\secrets.mjs         內建金鑰規則、掃描、遮住金鑰
├─ lib\models.mjs          模型清單、子代理「低一階」怎麼選
├─ models.json             Claude 模型的名稱和高低順序（可以自己改）
├─ lib\quota.mjs           判斷「沒額度」的訊息、大約幾點恢復
├─ lib\sitecheck.mjs       用瀏覽器檢查網站（Playwright，只看不動）
├─ lib\browser-cli.mjs     node collab.mjs browser 指令
├─ lib\folders.mjs         啟動頁選資料夾
├─ lib\report-pdf.mjs     PDF 結案報告的內容（章節、需求追溯表、圖表、簽核欄）
├─ lib\pdf.mjs            自己寫的 PDF 產生器（嵌入字型、表格、圖表、目錄、頁首頁尾），不用外部套件
├─ lib\ttf.mjs            讀 TrueType 字型、只留用到的字（PDF 和展示頁用）
├─ lib\fontserve.mjs      把粉圓體提供給啟動頁和儀表板
├─ lib\brand.mjs          SoCollab 的 logo 和分頁圖示
├─ fonts\Huninn-Regular.ttf  jf open 粉圓（SIL OFL 1.1），fonts\OFL.txt 是它的授權
├─ fonts\SpaceGrotesk-*.ttf、JetBrainsMono-*.ttf  英文和數字用的字型（SIL OFL 1.1），授權在 fonts\OFL-*.txt
├─ assets\                SoCollab 的 logo（品牌素材，不在 MIT 授權範圍內）
├─ dashboard-preview.html  儀表板展示（打開就自動重播一次示範任務）
├─ docs\index.html         同一個展示，給 GitHub Pages 用（docs\report.pdf 是範例 PDF 報告）
├─ scripts\build-pages.mjs 重新產生 docs\（跑一次示範任務，拿它的報告和 PDF）
├─ scripts\test-stop.mjs   測試「停止」真的會關掉整串程式
├─ CONTRIBUTING.md         怎麼一起開發
├─ CODE_OF_CONDUCT.md      社群守則
├─ LICENSE                 MIT 授權
├─ package.json
├─ README.md               中文說明（就是這份）
└─ README.en.md            英文說明
```

工作資料夾裡會多一個 `.collab\`：

```
.collab\
├─ RULES.md         規則（可以自己改）
├─ PROJECT.md       專案指示（啟動頁填的）
├─ IMPORTED.md      匯入的規格或流程圖
├─ HANDOFF.md       結案時 PM 寫的交接文件
├─ pm.log           PM 的原始輸出
├─ LOG.md           交接簿（給人看的）
├─ journal.jsonl    操作收據（給 --resume 用的，一行一筆）
├─ turns\           每一棒的完整回覆，和交給 AI 的工單（…-prompt.md）
├─ reports\         每次任務結束時自動存的報告：PDF 結案報告，和單一 HTML 檔（可離線打開、可重播）
├─ snapshots\       每一棒開始前的檔案清單（用來算改了什麼）
├─ blobs\           小的文字檔內容（同樣內容只存一份，用來逐行比較和還原）
├─ diffs\           每一棒的逐行差異
├─ PROTECT.txt      受保護的檔案清單（可以自己改）
├─ APPROVE、REVERT （你建立的）批准繼續、還原再繼續
├─ NOTE.txt         （你建立的）插話，程式讀到就收下並刪掉
├─ PAUSE            （你建立的）暫停，刪掉就繼續
├─ STOP             （你建立的）緊急停止
├─ CLOSE            （你建立的）結案（等同按「✔ 結案」）
├─ claude.log       Claude 的原始輸出
└─ codex.log        Codex 的原始輸出
```

實際呼叫的指令（工單內容從 stdin 送進去，不放在命令列，避免中文和引號在 Windows 出問題）：

```text
claude -p --output-format stream-json --verbose --tools Read,... --permission-mode dontAsk|acceptEdits|bypassPermissions [--model 名稱] --no-session-persistence --strict-mcp-config
codex exec --json --skip-git-repo-check --ephemeral --sandbox read-only|workspace-write|danger-full-access [-m 名稱] -
```

進階：可以用環境變數 `COLLAB_CLAUDE_BIN`、`COLLAB_CODEX_BIN`（或 `CLAUDE_BIN`、`CODEX_BIN`）指定兩個工具的完整路徑。

---

## 常見問題

- **不確定哪裡沒裝好**：先跑 `node collab.mjs doctor`，照 ✖ 下面的說明修。
- **插話沒有被收到**：插話只會在「下一棒開始時」送出。如果任務已經結束，插話會被拒收（儀表板會顯示原因）。
- **一開始就顯示「已暫停」**：上次留下了 `.collab\PAUSE` 檔，刪掉就會開始。
- **「看起來 Claude Code 還沒登入」**：執行 `claude`，照畫面登入後 `/exit`，再用 `--resume` 接著做。
- **「看起來 Codex 還沒登入」**：執行 `codex login`，再用 `--resume` 接著做。
- **用了別的帳號，卻說還沒登入**：每個帳號要各自登入一次：`node collab.mjs account login claude 帳號名字`。
- **「找不到 claude / codex 指令」**：回到第 2 步安裝，裝完把 PowerShell（Mac 是終端機）整個關掉再開。確定裝了還是找不到，就用 `COLLAB_CLAUDE_BIN` 指定完整路徑（見「Mac 怎麼裝」）。
- **Mac 上按「登入」出錯**：看啟動頁「帳號」區顯示的錯誤訊息；或自己在終端機執行頁面上那一行 `node … account login …`，看完整訊息。
- **下載 PDF 報告失敗**：程式結束後儀表板就不能再產生 PDF，請到工作資料夾的 `.collab\reports\` 拿（任務結束時自動存好）。PDF 要用中文字型：工具資料夾裡的 `fonts\Huninn-Regular.ttf` 不見了的話，會改用電腦裡的中文字型；都找不到時，可以設定環境變數 `COLLAB_PDF_FONT` 指到一個 `.ttf` 或 `.ttc` 字型檔。
- **儀表板打不開**：確認網址有帶 `?t=...` 通行碼；程式結束後儀表板也會跟著關掉。
- **Codex 說沙盒（sandbox）有問題**：Codex 的 Windows 沙盒需要較新的 Windows 11。可以先加 `--swap` 讓 Codex 只做唯讀的規劃/審查，或改在 WSL 裡跑。
- **狀態停在「等你批准」**：有受保護的檔案被動到了，到儀表板按「繼續」或「還原」。不想被問某種檔案，就從 `.collab\PROTECT.txt` 刪掉那一行。
- **`.collab` 越來越大**：`blobs\` 存了小檔案的舊版本，用來逐行比較和還原。任務都做完、不需要回頭看了，可以整個刪掉 `blobs\` 和 `diffs\`。
- **啟動頁說「已經有一個任務在跑了」**：一次只能跑一個，按頁面上的「打開儀表板」看進度，或等它結束。
- **跑完 3 輪還沒通過**：看 `.collab\LOG.md` 最後的審查意見，用 `--resume -r 5` 多給幾輪接著做。

## 另一種做法

如果你想讓兩邊用「留言板」非同步溝通（例如你已經在用的 crosswalk），Claude Code 和 Codex 都可以把它加成 MCP 工具。這個專案走的是比較直接的路：由一支小程式當「主持人」，輪流叫兩位上台。儀表板、緊急停止、收據、先讀規則、操作紀錄（每個動作一行）、每一棒的工單、可以帶走的報告、敏感操作先問人和桌面通知這幾個設計，參考了 Union MCP 的想法，程式是重新寫的。

---

## 參考資料

這一版的權限、模型、子代理和金鑰規則，是照這些官方文件和常見做法調整的（2026 年 12 月查的）：

- Claude Code 權限模式（`--permission-mode`、bypassPermissions 的提醒）：https://code.claude.com/docs/en/permission-modes
- Claude Code 指令選項（`--model`、`-p`、`--output-format`）：https://code.claude.com/docs/en/cli-reference
- Claude Code 子代理（各自的對話、可以指定比較便宜的模型、可同時跑）：https://code.claude.com/docs/en/sub-agents
- Codex 的沙盒和核准設定（read-only、workspace-write、danger-full-access）：https://developers.openai.com/codex/agent-approvals-security
- 用 gitleaks 防止金鑰外洩（掃描時機、不要用 --no-verify 跳過、外洩時先撤銷金鑰）：https://flaviocopes.com/gitleaks/
- 粒子特效的氛圍參考：https://www.3dskill.dev/#collection（只參考感覺，沒有用它的程式或素材）
- 動態效果的參考：60fps.design、Ripplix、Design Spells、Motion Reference（takayustudio）、Zajno Motion（見上面 v0.7 的表格；只參考想法）

---

## 歡迎一起開發

SoCollab 歡迎大家一起來做！不管是回報問題、提想法、改文件，還是寫程式，都很歡迎。

- **回報問題或提想法**：到 GitHub 的 [Issues](https://github.com/EricChung24/socollab/issues) 開一個，選「回報問題」或「新功能建議」的範本。
- **想改程式**：先看 [CONTRIBUTING.md](CONTRIBUTING.md)（怎麼在自己的電腦跑起來、怎麼測、分支和 PR 的流程、需求案號怎麼寫）。
- **一起遵守**：[社群守則](CODE_OF_CONDUCT.md)。
- 不需要 API key 也能開發：自動測試用的是內建的假 AI，不花額度。

## 授權

- 程式碼：[MIT 授權](LICENSE)，Copyright (c) 2026 EricChung24。可以自由使用、修改、商用，只要保留著作權和授權聲明。
- **SoCollab 的名稱和 logo**（`assets/` 裡的圖檔）是專案擁有者的品牌，**不在 MIT 授權範圍內**。fork 之後如果要發布成你自己的版本，請換成你自己的名字和 logo。
- 介面和 PDF 用的字型 **jf open 粉圓（Huninn）**：Copyright 2025 The Huninn Project Authors (https://github.com/justfont/Huninn)，以 [SIL Open Font License 1.1](fonts/OFL.txt) 授權，一起附在 `fonts/`。展示頁的 `docs/font/huninn.ttf` 是它只留用到的字的版本，授權同上。
- 英文字型 **Space Grotesk**（Copyright 2020 The Space Grotesk Project Authors，https://github.com/floriankarsten/space-grotesk）和數字與程式碼字型 **JetBrains Mono**（Copyright 2020 The JetBrains Mono Project Authors，https://github.com/JetBrains/JetBrainsMono）：都以 SIL Open Font License 1.1 授權，授權檔是 [fonts/OFL-SpaceGrotesk.txt](fonts/OFL-SpaceGrotesk.txt) 和 [fonts/OFL-JetBrainsMono.txt](fonts/OFL-JetBrainsMono.txt)。`docs/font/` 裡的 sg-*.ttf、jbm-*.ttf 是同樣的字型。
- 小章魚和小雲朵是這個專案自己畫的原創角色，不是 Anthropic 或 OpenAI 的官方 logo。
