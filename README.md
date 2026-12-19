<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/socollab-logo-light.png">
    <img src="assets/socollab-logo.png" alt="SoCollab" width="420">
  </picture>
</p>

<p align="center"><b>繁體中文</b> | <a href="README.en.md">English</a></p>

<p align="center"><b>SoCollab：讓 Claude Code、Codex 和 Gemini 一起把事情做完</b><br>
<i>一位規劃審查、一位動手寫，輪流做到驗收通過為止。</i></p>

<p align="center">
  <a href="LICENSE"><img alt="MIT 授權" src="https://img.shields.io/badge/license-MIT-7c6cf2?style=flat-square"></a>
  <img alt="Node.js 20 以上" src="https://img.shields.io/badge/node-%E2%89%A520-3fb68b?style=flat-square">
  <img alt="零相依套件" src="https://img.shields.io/badge/dependencies-0-4b8df8?style=flat-square">
  <img alt="macOS、Windows、Linux" src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-f08a4b?style=flat-square">
  <img alt="介面：繁體中文和英文" src="https://img.shields.io/badge/UI-%E7%B9%81%E4%B8%AD%20%7C%20English-c56cf0?style=flat-square">
</p>

<p align="center"><a href="https://ericchung24.github.io/socollab/">介紹頁</a> ・ <a href="https://ericchung24.github.io/socollab/demo.html">線上展示</a> ・ <a href="#如何使用快速開始">如何使用</a> ・ <a href="#歡迎一起開發">歡迎一起開發</a> ・ <a href="CHANGELOG.md">更新紀錄</a></p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/EricChung24/socollab/output/socollab-octopus-dark.svg">
    <img src="https://raw.githubusercontent.com/EricChung24/socollab/output/socollab-octopus.svg" alt="SoCollab 的像素小章魚在 EricChung24 的 GitHub 提交格子上，一格一格吃掉有提交的方塊" width="100%">
  </picture>
  <br><sub>SoCollab 的小章魚正在吃 EricChung24 最近一年的提交格子，每天自動更新</sub>
</p>

# SoCollab

一個指令，讓 **Claude Code**、**OpenAI Codex**、**Google Gemini CLI** 這幾個終端機 AI 一起完成同一個目標，並且用**瀏覽器儀表板**即時看兩位在做什麼。

**先看畫面：** [介紹頁](https://ericchung24.github.io/socollab/) 一頁看懂它在做什麼；[線上展示](https://ericchung24.github.io/socollab/demo.html) 重播一次示範任務的真實紀錄，不用安裝，手機也能看，右上角可以下載範例 PDF 結案報告。

### 能上場的 AI

| AI | 角色長相 | 要先裝的終端機工具 | 規劃・審查 | 實作 | 子代理 | 當 PM |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| **Claude Code** | 橘色小章魚 | `npm i -g @anthropic-ai/claude-code` | ✓ | ✓ | ✓ | ✓ |
| **OpenAI Codex** | 小雲朵 | `npm i -g @openai/codex` | ✓ | ✓ | ✓ | ✓ |
| **Google Gemini CLI** | 紫色小星星 | `npm i -g @google/gemini-cli` | ✓ | ✓ | ✓ | ✓ |
| **自訂 AI**（OpenCode、Aider…） | 綠色小機器人 | 你自己裝好的終端機 AI，登記一行指令（看[自訂 AI](#自訂-ai)） | ✓ | ✓ | | |

<sub>用你自己已經登入的帳號，SoCollab 不會讀、也不會存任何密碼或金鑰。Gemini CLI 要用付費的 Google AI 方案登入，細節看 [有哪些功能](#有哪些功能)。</sub>

### 畫面一覽

<table>
  <tr>
    <td width="50%"><img src="docs/screens/dashboard-zh.jpg" alt="儀表板：Codex 實作中，分出兩個子代理一起做"></td>
    <td width="50%"><img src="docs/screens/switch-zh.jpg" alt="儀表板：Codex 沒額度，兩個位置都換成 Claude，右邊再分出三個子代理"></td>
  </tr>
  <tr>
    <td><b>儀表板</b>：左邊規劃審查、右邊實作，誰在做事、分出幾個子代理，一眼就看到。</td>
    <td><b>沒額度自動換手</b>：Codex 用完額度，換 Claude 接手，角色轉一圈變身，工作不中斷。</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/split-zh.jpg" alt="分工表：每一份標上模組、角色、案號，寫測試那份排第 2 批"></td>
    <td width="50%"><img src="docs/screens/versions-zh.jpg" alt="版本視窗：每一棒存的版本點和改了哪些檔案"></td>
  </tr>
  <tr>
    <td><b>子代理分工</b>：每一份標上模組（A 畫面、B 測試與文件）、角色和案號，有依賴的排第 2 批，上面可以篩選。</td>
    <td><b>版本點</b>：每一棒有改檔案就存一版，看每一版改了什麼，需要時退回。</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/launcher-zh.jpg" alt="啟動頁：填目標、選誰規劃誰實作、選子代理和模型"></td>
    <td width="50%"><img src="docs/screens/report-zh.jpg" alt="PDF 結案報告：封面、需求追溯表、開發過程圖表"></td>
  </tr>
  <tr>
    <td><b>啟動頁</b>：用滑鼠填目標、選 AI 和子代理，按一下就開始，不用記指令。</td>
    <td><b>PDF 結案報告</b>：每個需求都有案號，附追溯表、時程和圖表，可以直接交出去。</td>
  </tr>
</table>

## 如何使用（快速開始）

先選你的電腦，照著做就能開始。兩邊都**不用 `npm install`**，這個專案沒有任何相依套件。

- [Mac：第一次安裝](#mac-快速開始)
- [Windows：第一次安裝](#windows-快速開始)
- 下載和之後怎麼更新：看 [用 git 下載和更新](#git-下載和更新)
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

每一項會打 ✔、⚠ 或 ✖，✖ 下面會寫「→ 怎麼修」。沒有 ✖ 就可以往下走（⚠ 是提醒，例如沒裝 Gemini 或 git，照樣能用）。健檢不會呼叫 AI，不花額度。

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

想更新到最新版：看 [用 git 下載和更新](#git-下載和更新)。卡住的話看下面的 [Mac 怎麼裝](#mac-怎麼裝) 和 [常見問題](#常見問題)。

<a id="windows-快速開始"></a>
### Windows：第一次安裝（6 步）

> 打開「開始」→ 搜尋 **PowerShell** → 開啟。每一步更詳細的說明在下面的 [第一次安裝（Windows PowerShell）](#windows-詳細安裝)。

1. **裝 Node.js 20 版以上和 git**：`winget install OpenJS.NodeJS.LTS`（或到 https://nodejs.org 下載），再打 `winget install Git.Git`（每一棒的版本點要用，之後更新也方便）。裝好後關掉 PowerShell 再重開。
2. **裝 AI 工具**：
   ```powershell
   npm i -g @anthropic-ai/claude-code
   npm i -g @openai/codex
   npm i -g @google/gemini-cli   # 想用 Gemini 才要裝
   ```
   出現「已停用指令碼執行」就把 `npm` 換成 `npm.cmd`。
3. **登入**：打 `claude`（登入後輸入 `/exit`），再打 `codex login`。
4. **下載 SoCollab**：在 [GitHub 頁面](https://github.com/EricChung24/socollab) 按 **Code → Download ZIP** 並解壓縮，或用 git 下載（見下面 [用 git 下載和更新](#git-下載和更新)），然後 `cd` 進資料夾。
5. **健檢**：`node collab.mjs doctor`，沒有 ✖ 就好（⚠ 是提醒，可以先不管）。
6. **開始用**：雙擊資料夾裡的 **`start-collab.cmd`**，或打 `node collab.mjs ui`。

<a id="git-下載和更新"></a>
### 用 git 下載和更新

**第一次下載（git clone）**

Mac（終端機）：

```bash
cd ~
git clone https://github.com/EricChung24/socollab.git
cd socollab
```

Windows（PowerShell）：

```powershell
cd $HOME
git clone https://github.com/EricChung24/socollab.git
cd socollab
```

這樣會在你的使用者資料夾裡多一個 `socollab` 資料夾（Mac 是 `~/socollab`，Windows 是 `C:\Users\你的名字\socollab`）。

> Windows 打 `git` 說找不到指令：先打 `winget install Git.Git`，裝好後把 PowerShell 關掉再重開。Mac 跳出「需要安裝命令列開發者工具」就按 **安裝**。

**之後更新到最新版（git pull）**

1. SoCollab 開著的話，先到跑它的那個終端機按 **Ctrl+C** 關掉。
2. 進到資料夾，拉最新版：

   Mac：

   ```bash
   cd ~/socollab
   git pull
   ```

   Windows：

   ```powershell
   cd $HOME\socollab
   git pull
   ```

3. 重新打開：`node collab.mjs ui`（Windows 也可以雙擊 `start-collab.cmd`）。瀏覽器裡舊的啟動頁或儀表板分頁關掉，用新打開的那一頁。

更新不會動到你的東西：帳號、登入方式、啟動頁上次的選項、選的模型、你存的範本，都存在家目錄的 `.claude-codex-collab`（Windows 是 `C:\Users\你\.claude-codex-collab`），不在 `socollab` 資料夾裡；工作資料夾（`workspace`、`workspace-2`…）和每個專案的紀錄（`.collab`）也不在 git 的管理範圍裡。打 `node collab.mjs where` 可以看到每一樣存在哪。詳細看下面的「[更新後，帳號和設定還在嗎](#更新後帳號和設定還在嗎)」和「[更新 SoCollab 後，紀錄還在嗎](#更新-socollab-後紀錄還在嗎)」。想看現在是哪一版，打 `git log -1 --oneline`，或看 [CHANGELOG.md](CHANGELOG.md)。

**從 v0.22.0 以前的舊版更新**

舊版會把你存的範本寫進 `socollab` 資料夾裡的 `templates.json`，所以 `git pull` 可能卡住。照這幾步做一次就好，之後的版本不會再這樣：

```powershell
cd $HOME\socollab
git stash            # 先把舊版寫進 templates.json、models.json 的東西收起來
git pull
git stash pop        # 放回來
node collab.mjs ui   # 打開一次：會看到「已把舊版存的…搬到 …\.claude-codex-collab」
```

打開後，上次的選項、選的模型、帳號都會在。之後想把 `socollab` 資料夾整理乾淨，可以再打 `git checkout -- templates.json models.json`（範本已經搬到設定資料夾，不會不見）。換過電腦或用別的資料夾裝過，打 `node collab.mjs account import <舊的資料夾>` 把舊設定匯入，已經有的不會被蓋掉。

**更新時出現錯誤**

- **`Your local changes to the following files would be overwritten by merge`**：你改過 SoCollab 自己的檔案（例如舊版存範本時寫進的 `templates.json`）。最簡單照上面「從 v0.22.0 以前的舊版更新」做；或自己選：
  - 想留著你的修改：依序打 `git stash`、`git pull`、`git stash pop`。如果最後一步說有衝突（conflict），打開它列出的檔案，留下你要的那段，刪掉 `<<<<<<<`、`=======`、`>>>>>>>` 這幾行。
  - 不要你的修改了：打 `git reset --hard origin/main`，再打 `git pull`。這只會丟掉你在 SoCollab 檔案裡的修改，工作資料夾不受影響。
- **`fatal: not a git repository`**：你當初是下載 ZIP，不能用 `git pull`。二選一：
  - 改用 git（建議，之後更新只要 `git pull`）：照上面「第一次下載」clone 一份新的，再把舊資料夾裡的 `workspace` 資料夾搬過去。
  - 繼續用 ZIP：重新下載 ZIP、解壓縮成一個新資料夾，一樣把舊的 `workspace` 搬過去。
- **其他看不懂的錯誤**：把 `socollab` 資料夾改名當備份（例如 `socollab-old`），重新 clone 一份，再把 `workspace` 搬過去。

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

## 有哪些功能

- **AI 輪流做到通過**：一位規劃、審查，一位動手寫，做到驗收通過為止。Claude Code、Codex、Gemini CLI 都能擔任任一個位置。
- **子代理分工**：設了子代理，每一棒實作一定分成那麼多份，做完合併回正本。每一份都有標籤（模組、角色、負責的案號），有依賴的分批做（寫測試等做功能），兩份改到同一個檔案時留負責那個檔案的那份。不想互相等可以改用流水線（`--pipeline`），分工表會寫出每一份等了多久。畫面上會看到小分身彈出去、做完飛回身體裡。
- **PM 對話框**：隨時問 PM 現在在做什麼，或請它轉告正在工作的 AI 改方向。PM 只能看，不能改檔案。
- **規格書和 PRD**：PM 先細問、寫出規格書，或直接餵 PRD（Markdown、Word、PDF、PowerPoint、網頁），你確認後才開工。規格書存成工作資料夾的 `SPEC.md`，PRD 存成 `.collab/PRD.md`，每一棒都會看。每項需求有固定案號，依功能分模組：A01、A02 是 A 模組（例如畫面），B01 是 B 模組（例如後端）。
- **架構討論和架構圖**：規格書模式會多一次專門談技術架構：前後端要不要分開、前端和後端用什麼、資料庫、怎麼部署。每題都有建議的選項和一句理由，不確定就用建議的。你選的寫進 `SPEC.md` 的「技術架構」一節，之後每一棒都照著做；系統會自動畫一張架構圖（Mermaid），放進規格書和 PDF 結案報告。
- **部署預覽**：網頁專案做到一個段落時，成果區有「打開網站」，在你的電腦上看做好的網站（只有這台電腦看得到）。想要網路上的預覽網址，要你自己按「⬆ 發佈預覽網址」，才會用你登入好的 Vercel CLI 上傳；預設不會自動發佈，程式也不碰你的金鑰。
- **學習模式**：在啟動頁或 PM 對話框打開 📚 學習模式，每一棒做完 PM 會用白話說明改了什麼、為什麼這樣做，再教一個觀念。會多用一些額度，隨時可以關。
- **瀏覽器儀表板**：即時看誰在做、做到哪、要不要你處理。每一棒的輸出、改了哪幾行、分工表都看得到。
- **版本控管**：每一棒有改檔案就自動存一個版本點，按「🕘 版本」看每一版改了什麼，需要時退回到某一版（退回前會先存一版，可以再退回來）。存在專案自己的 `.collab`，不碰你的 git、不推送。
- **分支圖**：按「🌿 分支圖」，像 VS Code 那樣一列一個提交，左邊彩色線是分支和合併，分支名、tag、HEAD 標成小名牌；點一列看改了哪些檔案和逐行差異。可以切換看專案自己的 git 或 SoCollab 版本點。只讀，不切分支、不提交、不推送。
- **品質守門（預設關閉，要用再打開）**：每一棒實作完跑測試（沒過不能驗收）、標出改到別的模組的檔案、找重複的程式碼，要求 AI 寫精簡。
- **蜂群模式（預設關閉）**：女王照模組派工蜂，每隻只拿自己模組的檔案、改到別的模組不放回，做完跑模組測試和整套回歸。
- **資安防護（預設關閉）**：危險指令先停下來問你、拿掉指向專案外面的捷徑、送出前遮金鑰、標出新套件、審查加資安檢查。限制寫在「資安防護」一節。
- **AI 自己挑 skill（預設關閉，要用再打開）**：規劃時看專案和你電腦上有哪些 skill（做法說明書），每項任務配一份，動手的 AI 拿到內容；缺的時候只從可信來源找，先掃描風險和授權，你在儀表板按了才裝。
- **更新後不用重新設定**：帳號、啟動頁的選項、選的模型、存的範本、啟動頁通行碼都放在家目錄的 `.claude-codex-collab`，`git pull` 或換 ZIP 都不會丟；舊版存在程式資料夾的範本和模型第一次打開會自動搬過去。`node collab.mjs where` 看存在哪。
- **API key 模式（選用）**：沒有方案、只有 API key 時，可以讓某位 AI 改用 key。金鑰放在電腦自己的保險箱，畫面只顯示末四碼，有用量上限，到了就停。
- **更新後紀錄照樣在**：每個專案的對話、案號、分工紀錄、報告、版本點都在它自己的 `.collab`，`git pull` 更新 SoCollab 不會動到；舊專案用新版打開會先備份再轉成新格式。
- **停止、冷卻、插話**：紅色按鈕立刻停；冷卻讓 AI 先放下工作等你；跑到一半可以補一句指示。
- **差異上直接留意見**：打開某個檔案改了哪幾行，點任何一行寫意見，攢好幾則一起送給下一棒，AI 會知道是哪個檔案、第幾行。
- **插話附檔案和截圖**：按 📎、把檔案拖進插話區，或貼上截圖，下一棒的 AI 會打開來看（存在 `.collab/attachments/`，子代理也看得到）。
- **未讀標記**：切到別的視窗時，分頁標題顯示做完幾棒、分頁圖示多一個紅點；回來後新做完的那幾棒有小圓點。
- **自訂 AI**：填一行「名字=指令」，就能讓別的終端機 AI（OpenCode、Aider、Qwen Code…）擔任規劃審查或實作，角色是綠色小機器人。
- **檔案架構節點圖**：按「🕸 檔案架構」，工作資料夾變成一張節點圖：資料夾和檔案是節點，虛線是誰引用誰，這次新增、修改、刪除的檔案標顏色。可以拖、縮放、點節點看細節。
- **沒額度自動換**：某位 AI 沒額度時，換同一個 AI 的其他帳號，或換另一個 AI 接手。
- **選模型、換帳號**：每位 AI 都能選模型（子代理自動低一階），也能存好幾個帳號切換。
- **線上網站測試**：填網址，每次實作完用真的瀏覽器打開、截圖、記下錯誤，只看不動。
- **結案和開新專案**：按「✔ 結案」會寫交接文件、存一份實務格式的 PDF 結案報告（在你的電腦上產生，不上傳）。結案後按「＋ 開新專案」回到啟動頁，換一個新的工作資料夾（`workspace-2`、`workspace-3`…）。
- **操作順滑**：分頁、面板、換字、輪數環、展開區塊和切換語言都用平順的過場，數字不會一下子跳過去。系統設定「減少動態效果」或按「動態：關」時就不動。
- **中英文介面**：🌐 一鍵切換並記住（存在 `~/.claude-codex-collab/settings.json`），英文模式全部是英文。
- **深色、淺色、跟系統**：重新設計的配色，主色是商標的靛紫，按鈕只有主要、次要、幽靈三種，標籤和模組用同一組顏色，文字對比都過 WCAG AA。右上角切換，選了會記住。
- **金鑰保護和安全網**：只在工作資料夾裡動、受保護檔案先問你、改過的檔案會掃描像金鑰的字串。

> **Gemini 要注意的地方：** Gemini CLI 要用付費的 Google AI 方案（例如 Google AI Pro／Ultra 或公司的 Gemini Code Assist）登入才能用。Google 從 2026 年 6 月 18 日起，把免費版和 Google One 的使用者改到 Antigravity CLI，這兩種帳號在 Gemini CLI 可能用不了。`node collab.mjs doctor` 會提醒你。

每一版改了什麼，看 [CHANGELOG.md](CHANGELOG.md)。

幾個重要的設計：

- **儀表板**：瀏覽器裡一頁看全部。左右兩張卡片是 Claude 和 Codex，正在做事的那張會亮起來，中間的箭頭指向輪到誰、顯示第幾輪；下面是每一棒的時間軸，點開可以看那一棒的完整輸出和改了哪些檔案（綠色＝新增、黃色＝修改、紅色＝刪除）。卡片只放身分和現在在做什麼；有分工的那一棒先看分工表，每一份的完整回報收在下面，點開才看。手機上上方的按鈕排成一列，放不下就左右滑。
- **緊急停止**：儀表板底部的紅色大按鈕，按下去兩位 AI 立刻被關掉。
- **插話和暫停**：跑到一半想補一句（「標題改藍色」），在儀表板打字送出，下一棒就會收到；想先看看再繼續，按「暫停」，目前這一棒做完就停下來等你。
- **操作收據**：每一棒開工、收工都記在 `.collab\journal.jsonl`（幾點開始、幾點結束、結束碼、改了哪些檔案）。當機、關視窗、按停止都不會不見，下次用 `--resume` 先告訴你停在哪，再從最後完成的那一棒之後接著做，不會重做已經完成的部分。

用的是你自己的方案額度：Claude 用你登入的 Claude 帳號（Pro/Max），Codex 用你登入的 ChatGPT 帳號，**不需要 API key**。程式會把 `ANTHROPIC_API_KEY`、`OPENAI_API_KEY`、`CODEX_API_KEY` 從子程序裡拿掉，避免不小心改成按用量計費；真的要用 API key，看「[API key 模式](#api-key-模式選用按用量計費)」。請只用在你自己的工作上。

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

它會一項一項檢查：Node 版本、`claude` 和 `codex` 有沒有裝、有沒有登入、是不是用方案登入（不是 API key）、儀表板的連接埠能不能用、工作資料夾能不能寫（放在 OneDrive 裡、路徑太長、磁碟快滿都會提醒），還有 git 能不能用（存版本點要用，沒有也能跑）。每一項會打 ✔、⚠ 或 ✖，有問題的下面會寫「→ 怎麼修」。沒有 ✖ 就可以開始了。健檢不會呼叫 AI，不花額度。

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
4. 先按 **健檢**，沒有 ✖ 再按 **開始**。頁面會自動跳到這次任務的儀表板。

如果那個資料夾有上次沒做完的任務，啟動頁會多一個「接著上次做」的按鈕。常用的目標可以按「存成範本」，存在 `templates.json`，用記事本也能改。

啟動頁和儀表板一樣只開在 `127.0.0.1`，網址帶通行碼，同一時間只跑一個任務。那個黑色視窗要開著；按 Ctrl+C 就關掉（正在跑的任務也會緊急停止）。

### 自訂 AI

除了 Claude Code、Codex、Gemini CLI，任何「把工單丟給它、它在終端機印出結果」的 AI 都能上場，例如 OpenCode、Aider、Qwen Code。先在你的電腦裝好它、確認在終端機打得出來，再登記一行「名字=指令」：

```bash
node collab.mjs agent add "OpenCode=opencode run"
node collab.mjs "做一個待辦清單網頁" --lead claude --coder OpenCode
```

- **在啟動頁：** 「怎麼做」卡片裡按「＋ 自訂 AI」，填 `名字=指令` 按加入，上面的「規劃審查」「動手寫」選單就多了這位 AI。
- **工單怎麼交給它：** 預設從 stdin 送進去。它要讀檔案的話，在指令裡寫 `{prompt_file}`，會換成一個存著工單的暫存檔（用完就刪）；寫 `{prompt}` 會把工單直接當參數（工單很長，Windows 上可能太長）。
- **它要把結果印在終端機上**（stdout），SoCollab 才收得到。指令不經過 shell，`|`、`>`、`&` 不會有作用；需要的話自己寫一個小腳本，再登記那個腳本。
- **只臨時用一次：** 加 `--agent "名字=指令"`，不會存起來。
- 登記的名字和指令存在 `~/.claude-codex-collab/agents.json`（不存任何金鑰），最多 6 位。`node collab.mjs agent` 列出全部，`node collab.mjs agent remove 名字` 拿掉。健檢（`doctor`）會檢查每位自訂 AI 的指令找不找得到。
- 自訂 AI 的角色是**綠色小機器人**。它沒有帳號切換、模型選單和子代理。
- **要注意：** SoCollab 不知道它的權限設定，所以規劃、審查時沒辦法限制它「只能看」。每一棒做完照樣會檢查受保護的檔案、一次刪很多檔案和像金鑰的字串，緊急停止也有效。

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
- 健檢（`doctor`）會檢查「現在選的那個帳號」有沒有登入。用的不是平常那個帳號時，儀表板的卡片上會寫這次用哪個帳號。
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

**附檔案和截圖：** 按框框旁的 **📎 附檔案**，或直接把檔案拖進插話區，或在框框裡按 Ctrl＋V 貼上截圖。檔案存進工作資料夾的 `.collab\attachments\`，框框裡會自動多一行「附上圖片：路徑（請打開來看）」，送出後下一棒的 AI 就會打開來看。一個檔案最多 8 MB，子代理也看得到這些附件。

**在差異上留意見：** 點卡片上的檔名打開差異，點任何一行，寫一句意見按「加入」（或 Ctrl＋Enter）。可以在好幾個檔案、好幾行各寫一則，最後按 **💬 送給下一棒**，系統會整理成一則插話：哪個檔案、第幾行、那一行的內容、你的意見。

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

啟動頁、儀表板和介紹頁用同一套**配色**（v0.27.0 重新設計）：平面卡片、細邊框，主色是商標的靛紫，輪數是一個環狀儀表。有**深色和淺色**兩種，右上角（儀表板在「⋯ 更多」裡）可以切換深色、淺色或跟著電腦設定，選了會記住。按鈕只有三種樣式：主要（靛紫實心）、次要（灰底細框）、幽靈（只有字）；緊急停止是紅色。標籤、模組、分支線用同一組 8 色。所有文字對比都過 WCAG AA，PDF 報告用同一套顏色的印刷版。兩邊各有一個會動的原創**像素風**角色（不是官方 logo，畫在 `lib/pixel.mjs`，每隻 24×24 格），角色的顏色沒有改：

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

### 檔案架構節點圖

按儀表板上面的 **🕸 檔案架構**，工作資料夾會畫成一張節點圖：

- **節點**：每個資料夾和檔案都是一個節點，由左到右照資料夾一層一層排開，實線連到它所在的資料夾。
- **引用線**：虛線箭頭是「這個檔案引用了那個檔案」，看得懂 JavaScript／TypeScript 的 `import`、`require`，網頁的 `<script src>`、`<link href>`，CSS 的 `@import`，Python 的 `import`。
- **這次改了什麼**：綠框是這次任務新增的、橘框是修改的、紅色虛框是刪掉的，最新一棒動到的會一閃一閃。勾「只看改過的」就只留這些。
- **模組**：節點右上角的小圓點表示哪個模組動過它；右上角的選單（或在分工表、任務清單點模組名牌）可以只看某個模組動過的檔案。
- **操作**：拖節點換位置、拖背景移動、滾輪或右上角按鈕縮放（鍵盤 `+`、`-`、`0`），點資料夾的 ▸ 收合。點一個節點，右邊會列出它引用了誰、被誰引用，改過的檔案可以直接打開差異。
- 不畫 `node_modules`、`.git`、`.collab`，也不跟著捷徑跑出資料夾；檔案太多時，一個資料夾最多畫 80 個、整張最多 600 個節點，多的收成「還有 N 個」。
- 下載的報告和展示頁也看得到結束時的檔案架構。

### 案號和模組

每項需求都有固定的案號。**字母是模組、數字是模組裡的順序**：規劃的 AI 會照功能把任務清單分成幾個模組，例如：

```
### A 畫面與前端
- [ ] A01 首頁
- [ ] A02 登入畫面
### B 後端與 API
- [ ] B01 登入 API
### C 資料與儲存
- [ ] C01 會員資料表
```

- **怎麼分**：規劃的 AI 照這次要做的功能決定要幾個模組，小工作只有一種功能就只用 A；有規格書時照規格書的任務清單。之後加的需求沒寫案號，系統照內容猜它屬於哪個模組（畫面、後端、資料、測試、文件、部署），給那個模組的下一個號碼，猜不到就放 A。已經有的案號不會變。
- **改名或加模組**：儀表板的任務清單點模組旁邊的筆改名、按「＋ 模組」加新的；或改工作資料夾的 `.collab/MODULES.md`（一行一個「字母 名稱」，例如 `C 金流`），下一棒就會用；也可以跟 PM 說「B 模組改叫會員系統」。你取的名字 AI 不會改掉。
- **看得到的地方**：任務清單照模組分組、各有顏色和進度，可以只看某個模組；跟 PM 說「B03 改成…」也行；PDF 結案報告有「模組總覽」，需求追溯表也照模組分組。
- 只有 A01、A02 的舊專案照樣能用，只有一個模組時畫面跟以前一樣。

### 子代理的標籤和分工

設了子代理時，每一棒實作會分成好幾份，每一份都有清楚的標籤：

- **模組**（有顏色，例如 `A 畫面與前端`）、**角色**（前端、後端、資料、測試、文件、部署、檢查，各有小圖示）、**負責的案號**（例如 `A01 A02`）、**第幾批**。
- **依賴和分批**：規劃的 AI 會寫哪一份要等哪一份（例如「寫測試」等「做功能」）。沒依賴的同時做；有依賴的等第 1 批做完、合併回正本後才開始（第 2 批），直接接著前一批的成果做。等的那一份失敗了，只有它跳過，其他照做。
- **負責的檔案**：每一份說好負責哪些檔案。兩份改到同一個檔案時，留負責那個檔案的那份；改了不歸它管的檔案會標「超出負責範圍」，審查會特別看。
- 規劃的 AI 沒拆時，系統照模組把還沒做的案號分給每一份，同一個模組的盡量交給同一份。
- **子代理排程：流水線（預設關閉）**：原本是一批一批做，第 2 批要等第 1 批「全部」做完，就算它只等其中一份，所以常常大家在互相等。啟動頁「子代理排程」選「流水線」，或加 `--pipeline`：
  - 每一份只等它自己要的那幾份，那幾份一做完、合併回正本，就馬上開工。
  - 每一份做完馬上合併，不等別份。
  - 規劃的 AI 會少標依賴：只要知道介面（函式名稱、資料長什麼樣子）的，把介面寫清楚，兩邊同時做；例如測試照需求同時寫，不用等功能做好。
  - 同一個 AI 同時最多 3 份（`--max-per-ai` 可以改），多的排隊，免得同一個帳號被限速。
  - 審查還是等全部做完、合併好才看一次。
- **子代理划不划算**：分工表每一份寫出「等了幾秒、為什麼等」（等哪一份、等整批、排隊），下面一行寫這一棒實際花幾秒、每份加起來做了幾秒、等待佔多少。用假 AI 量（2 號分身特別慢、3 號原本要等 1 號）：一批一批 4.4 秒、等待佔 40%；流水線 3.6 秒、等待佔 16%；規劃少標依賴以後等待 0%（`node scripts/bench-workers.mjs`）。
- **在哪裡看**：每一棒的分工表（上面可以點標籤篩選）、檔案架構圖（可以只看某個模組動過的檔案）、PM 對話框（問「現在誰在做什麼」）、PDF 結案報告。每一棒怎麼分的也寫進 `.collab/SUBTASKS.md`。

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

### 版本點：每一棒自動存一版，需要時退回

AI 每做完一棒、有改到檔案，SoCollab 就把工作資料夾存成一個版本點；第一次開始前也會先存一個「AI 動手前」的起點。像玩遊戲的存檔點：做壞了可以回到某一關重來。

- **看版本**：儀表板上方按「🕘 版本」，列出每一版（第幾棒、誰做的、幾點存的、改了哪些檔案）。點檔名看那一棒改了哪幾行。
- **退回**：任務還在跑時，先按「🧊 冷卻」讓 AI 停下來，再按某一版的「↩ 退回到這一版」。檔案會變回那一版的樣子，之後才新增的檔案會刪掉。退回前會先把現在的樣子存一版，所以退錯了可以再退回來。下一棒的 AI 會收到通知，先看現在的檔案再接著做。
- **任務結束後**：用終端機看和退回：

  ```powershell
  node collab.mjs history -w .\todo-app
  node collab.mjs history restore 3 -w .\todo-app
  ```

  `3` 是清單上的編號（也可以填版本的短碼）。退回後再用 `--resume` 接著做，AI 一樣會收到通知。

版本點存在那個專案自己的 `.collab\history.git`，**不會碰你自己的 git**：不改你的分支、不加遠端、不推送到網路上。只存工作資料夾裡的檔案，`.collab`、`.git`、`node_modules` 不算。需要電腦裝了 git（`node collab.mjs doctor` 會檢查）；沒有 git 照樣能跑，只是不存版本點。不想存可以加 `--no-versions`。

### 分支圖：像 VS Code 那樣看提交和分支

按上方的「🌿 分支圖」。一列一個提交，新的在上面：

- 左邊的彩色線是分支，圓點是提交；分岔和合併用線連起來，空心圓是合併的提交。
- 訊息前面的小名牌：子彈形（右邊尖）是分支名、膠囊形是 tag，實心的 `HEAD` 是你現在所在的地方。
- 點一列展開：完整訊息、作者、時間、改了哪些檔案；再點檔名看逐行差異（合併的提交跟第一個上一版比）。
- 最上面的「還沒提交的改動」是工作資料夾裡還沒 commit 的檔案數。
- 上方可以切換「專案的 git」或「SoCollab 版本點」。資料夾還不是 git 專案時會說一聲，改看版本點就好。

分支圖**只讀**：只跑 `git log`、`git show` 這類看的指令，不切分支、不提交、不推送，也不會更新 git 的索引檔。最多列最新的 300 個提交。

### 更新 SoCollab 後，紀錄還在嗎

在。每個專案的紀錄都放在那個工作資料夾的 `.collab` 裡：對話和每一棒的收據（`journal.jsonl`）、任務清單和案號、模組（`MODULES.md`）、子代理的分工紀錄（`SUBTASKS.md`）、工單、交接文件、PDF 結案報告、版本點（`history.git`）。帳號和設定在 `~/.claude-codex-collab`。這些都不在 SoCollab 的 git 管理範圍裡，所以 `git pull` 不會動到。

- 用新版打開舊專案（例如 `--resume`）時，SoCollab 會先把舊的收據備份到 `.collab\backups\`，再寫上新的格式（`.collab\FORMAT.json` 記著格式和是哪一版 SoCollab）。舊紀錄一行都不改，新的只往後加。
- 以前的專案沒有模組，接著做時會照案號的字母（A01、B01…）補上。

會把紀錄弄丟的做法，請避開：

- **整個 `socollab` 資料夾刪掉、換成新下載的 ZIP**：預設的工作資料夾（`workspace`、`workspace-2`…）就在 `socollab` 裡面，會一起不見。換之前先把它們搬出來，或乾脆用 `-w` 把工作資料夾放在 `socollab` 外面（例如 `-w $HOME\projects\todo-app`）。
- **在 `socollab` 裡打 `git clean -fdx`**：這個指令會刪掉所有不歸 git 管的東西，包含工作資料夾。更新只要 `git pull` 就好。
- **手動刪掉某個專案的 `.collab` 資料夾**：那個專案的紀錄和版本點就沒了。

### Skill：AI 自己挑做法說明書

Skill 是某類工作的做法說明書（一個資料夾，裡面有 `SKILL.md`），例如「怎麼做 PDF」「日期要用什麼格式」。

**預設關閉**，流程和原本一樣。要用的話，在啟動頁「AI 自己挑 skill」選「打開」，或指令加 `--skills`（選擇會記住，更新也不會掉）。打開以後，SoCollab 讓每位 AI 做事前先找適合的：

1. **規劃那一棒**看這個專案的 `.claude/skills`、你的 `~/.claude/skills`、`~/.codex/skills` 有哪些，在適合的任務後面標「（skill：名字）」。
2. **動手的 AI**（Claude、Codex、Gemini 都一樣）會拿到那幾份的內容，照它的做法做。任務清單上會看到 🧩 小膠囊。
3. **手邊沒有、但會很有幫助時**，規劃者寫下要找什麼，SoCollab 只去可信的來源找，找到的放到儀表板「🧩 Skill」等你決定：

   - 每個建議寫出來源、說明、**授權**、檔案數，並掃描有沒有附腳本、連網、刪檔、提到金鑰或 `.env`、執行其他程式。綠色是看起來安全，黃色要留意，紅色有風險（要再確認一次才會裝）。
   - 按「安裝到這個專案」才會裝，裝在 `.claude/skills/名字`，記在 `.collab/skills.json`，同一個視窗可以移除。你自己放的 skill 不會被移除。

可信來源預設只有 GitHub 上官方的 [anthropics/skills](https://github.com/anthropics/skills)。想加自己信任的，在 `~/.claude-codex-collab/skill-sources.json` 寫：

```json
["https://github.com/你的帳號/你的-skills"]
```

只收 `https://github.com/擁有者/倉庫` 這種網址。SoCollab 用 git 把來源下載到 `~/.claude-codex-collab/skill-cache` 來讀，不會執行裡面的任何東西。

```powershell
node collab.mjs skill -w .\my-app                  # 看有哪些 skill
node collab.mjs skill search pdf                    # 在可信來源找（只找、只掃描）
node collab.mjs skill install pdf -w .\my-app       # 先給你看掃描結果，你打 y 才裝
node collab.mjs skill remove pdf -w .\my-app        # 移除 SoCollab 幫你裝的
```

要知道的事：skill 的內容交給 AI 時會包起來並註明「照它的做法完成目標；要連網、讀秘密、跑附的腳本時先停下來回報」，每份最多 4000 字。授權每個 skill 不一樣，用之前請看一下（例如能不能商用）。

### 品質守門：改 B 不壞 A（選用）

**預設關閉**，流程和原本一樣。要用的話，在啟動頁「品質守門」選「打開」，或指令加 `--guard`（選擇會記住）。

打開以後，每一棒實作完 SoCollab 會自動做三件事，結果交給審查的 AI，儀表板每一棒的卡片上也看得到：

1. **跑測試**：先跑這一棒動到的模組自己的測試，再跑整套。沒寫的話會自己找：`package.json` 的 `test`、pytest、`go test`、`cargo test`。**測試沒過，審查寫了 APPROVED 也不算通過**，實作者會拿到沒過的輸出去修；修不好也可以按「版本」退回。
2. **標出跨模組修改**：這一棒做 A 模組，卻改到 B 模組的檔案，就標出來，請審查確認 B 還正常、介面沒被改掉。
3. **找重複的程式碼**：同樣的好幾行出現在兩個地方，交給審查判斷要不要抽成共用的。

另外，實作者會拿到「精簡守則」：先重用、只做要求的、改動要小、不亂加套件。

每個模組負責哪些檔案、介面、測試指令，寫在 `.collab/MODULES.md`，規劃的 AI 會先寫好，你也可以自己改：

```text
全部測試: npm test
A 畫面與前端
  檔案: src/ui/**, index.html
  介面: renderPage(data)
  測試: npm run test:ui
B 後端與 API
  檔案: src/api/**
```

要知道的事：測試在你的工作資料夾裡跑，金鑰、密碼類的環境變數會先拿掉；每個測試最多 5 分鐘（`--test-timeout 300` 可以改）。只想要檢查、不想自動跑測試，加 `--no-tests`。這些檢查會讓每一棒多花一點時間（多久看你的測試），但不會讓 AI 變快幾倍，是讓它少改壞東西。

### 蜂群模式：照模組派工蜂（選用）

**預設關閉**，流程和原本一樣。要用的話，在啟動頁「蜂群模式」選「打開」，或指令加 `--swarm`（選擇會記住）。

打開以後，規劃的 AI 當「女王」，照模組分工、派出「工蜂」（子代理）：

1. **每隻只拿自己模組的檔案**：工蜂的資料夾只放它那個模組的檔案和不屬於任何模組的共用檔（像 `README.md`），別的模組的檔案不給。要用別的模組，照 `.collab/MODULES.md` 寫的「介面：」來。
2. **改到別的模組不放回**：工蜂改了別的模組的檔案，合併時會被擋下來，分工表寫「沒放回」。這樣做 B 的工蜂不會順手改壞 A。
3. **做完就驗**：每隻合併回正本後，馬上跑它那個模組的測試（「測試：」那一行）；全部做完再跑整套回歸測試，**沒過的話審查寫了 APPROVED 也不算**。
4. **數量保守**：沒設子代理也會派 2 隻；同時最多 4 隻、同一個 AI 最多 2 隻，用流水線排程（等的那份做完就開工）。

模組沒寫「檔案：」的話沒辦法隔離，那隻工蜂會拿到整份資料夾，分工表會寫出來。規劃的 AI 會被要求先寫好每個模組的檔案、介面和測試，你也可以自己改 `.collab/MODULES.md`。

要知道的事：工蜂越多越耗額度；隔離是「不給檔案、不放回」，不是作業系統層級的沙盒，工蜂還是能在自己的資料夾裡跑指令。

### 資安防護（選用）

**預設關閉**，流程和原本一樣。要用的話，在啟動頁「資安防護」選「打開」，或指令加 `--secure`（選擇會記住）。

打開以後會做這些事：

| 保護 | 怎麼做 |
|---|---|
| 危險指令先問你 | AI 跑了清單上的指令（sudo、git push、發佈套件、ssh、下載後直接執行、讀 `~/.ssh` 這類金鑰檔…），這一棒做完就先停下來，儀表板寫「需要你」；看過沒問題按「▶ 繼續」，不放心就按緊急停止，再用「版本」退回。沒開儀表板時，刪掉 `.collab/PAUSE` 就繼續。 |
| 你的清單 | `.collab/SECURITY.md` 的「另外要先問我的指令」底下，一行一個（例如 `` `docker push` ``）。 |
| Claude 直接擋 | Claude Code 拿到一份拒絕清單，清單上的指令根本跑不了。 |
| Codex 沙盒 | Codex 實作改用 `workspace-write`：只能寫工作資料夾，預設不能連網路（所以要裝套件時可能會失敗，回報裡會寫）。 |
| 路徑不准跑出專案 | AI 做出指向專案外面的捷徑（symlink）會被拿掉；分身合併時本來就不放回捷徑。 |
| 送出前遮金鑰 | 工單、插話、附件裡像金鑰的字串，在送給 AI 之前先遮掉。改過的檔案本來就會掃金鑰（不管有沒有開）。 |
| 新套件標出來 | `package.json`、`requirements.txt`、`pyproject.toml`、`go.mod`、`Cargo.toml`、`Gemfile`、`composer.json` 多了哪些套件，終端機、儀表板、審查都看得到。 |
| 審查加資安檢查 | 審查的 AI 會拿到一份資安檢查清單和這一棒找到的東西，不安全就不能通過。 |
| 儀表板只給這台電腦 | 一律只聽 127.0.0.1、網址有通行碼；`--lan` 不用。 |

**限制（請一定看）**：

- Codex、Gemini 跑的指令只能「事後」對清單：會停下來問你，但那個指令已經跑了。真正事前擋住的只有 Claude（拒絕清單）和 Codex 的資料夾沙盒。
- Gemini CLI 沒有資料夾沙盒（要 Docker），資安防護擋不住它寫資料夾外面的檔案。
- 指令清單是比對文字，換個寫法（例如包在腳本裡）就可能對不到。
- 新套件只標出來，不會判斷是不是惡意套件；名字長得很像的假套件要靠審查和你自己看。
- 這些是降低風險，不是保證。重要的專案請用版本點、git，並在你信任的電腦上跑。

### 更新後，帳號和設定還在嗎

在。SoCollab 把你的東西放在家目錄的 `.claude-codex-collab`，不放在 `socollab` 程式資料夾裡，所以 `git pull`、換新的 ZIP、整個 `socollab` 資料夾重新下載，都不會讓你重新設定：

| 東西 | 存在哪（`~` 是你的使用者資料夾） |
| --- | --- |
| 帳號（每個帳號自己的登入）、現在用哪個 | `~/.claude-codex-collab/accounts/` |
| 啟動頁上次的選項（主代理、輪數、子代理、權限、登入方式…） | `~/.claude-codex-collab/launcher-prefs.json` |
| 每個工作資料夾選的模型 | `~/.claude-codex-collab/workspace-prefs.json` |
| 你自己加的模型 | `~/.claude-codex-collab/models.json`（格式和 SoCollab 資料夾裡的 `models.json` 一樣，只寫你要加的） |
| 你存的範本 | `~/.claude-codex-collab/templates.json` |
| 啟動頁的通行碼 | `~/.claude-codex-collab/launcher-token.json`（重開後舊的分頁還能用；要換一組：`node collab.mjs ui --new-token`） |
| API key | 不在這裡：放在電腦自己的保險箱，這裡只記末四碼（見下面「API key 模式」） |

`node collab.mjs where` 會列出這張表在你電腦上的實際位置，打勾的是已經有的。Claude、Codex、Gemini 平常的登入由它們自己保管（`~/.claude`、`~/.codex`、`~/.gemini`），也不在 `socollab` 資料夾裡。

- 上次選的模型如果新版的清單裡沒有，選單會多一項「（上次用的）」，照樣選好，不會變成要自己打字。
- 換電腦或從備份搬：`node collab.mjs account import <資料夾>`。資料夾可以是舊的 `.claude-codex-collab`、它的 `accounts`，或舊的 `socollab` 資料夾。只補還沒有的，已經有的帳號和檔案不會被蓋掉。Mac 上從別台電腦搬來的帳號可能要再登入一次（Mac 把登入放在鑰匙圈）。
- 不要把 `.claude-codex-collab` 放進 git 專案或傳給別人；`.gitignore` 也會擋住它和金鑰檔。

### API key 模式（選用，按用量計費）

預設每位 AI 都用你登入的方案帳號（Claude Pro/Max、ChatGPT、Google AI），SoCollab 會把電腦裡的 `ANTHROPIC_API_KEY`、`OPENAI_API_KEY` 這類金鑰拿掉，免得不小心改成按用量計費。沒有方案、只有 API key 的人，可以自己打開 API key 模式：

- **在啟動頁**：「帳號」區每位 AI 多一個「登入方式」，選「用 API key」，貼上金鑰按「存」。輸入框不會顯示你打的字，存好後畫面只看得到末四碼。
- **用指令**：

  ```powershell
  node collab.mjs account key set claude      # 貼上金鑰（不會顯示），存進電腦的保險箱
  node collab.mjs account key                 # 看每位 AI 用方案還是 key
  node collab.mjs account key plan claude     # 改回方案帳號（金鑰留著）
  node collab.mjs account key remove claude   # 刪掉金鑰
  node collab.mjs --api-key claude --budget-tokens 300000 "目標"   # 只有這一次用 key，上限 30 萬 token
  ```

金鑰存在哪：Windows 用 Windows 自己的加密（DPAPI，和「認證管理員」同一套保護，只有你的 Windows 帳號解得開），Mac 用鑰匙圈，Linux 有 `secret-tool` 就用系統金鑰圈，沒有就存成本機加密檔（只有你的帳號讀得到）。金鑰只會放進「啟動那位 AI 的程式」的環境變數，不會寫進專案、`.collab`、日誌、報告或 PDF，也不會放進給 AI 的工單；萬一 AI 的輸出印出金鑰，畫面和日誌會換成「[API key …末四碼]」。

用 API key 時：開工前終端機會寫「這輪按用量計費」；預設用量上限 100 萬 token（啟動頁或 `--budget-tokens` 可以改，0 = 不設），到了就停下來。儀表板上方會顯示用了多少 token，滑鼠移上去看每位 AI 的用量（Claude 也會附上它回報的金額）。

要知道的事：Windows 和 Mac 的保險箱是用系統內建的工具做的，在 Linux 上用假的金鑰測過，還沒在真的 Windows、Mac 上測過。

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
| `--learn` | 學習模式：每一棒做完，PM 用白話解說改了什麼、為什麼這樣做（儀表板也能開關） |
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
| `--no-versions` | 不存版本點（預設每一棒有改檔案就存一版） |
| `--lan` | 讓同一個 Wi-Fi 的手機也能看儀表板（請先看下面的風險） |
| `doctor` | 健檢，不跑任務：`node collab.mjs doctor`（加 `-w 資料夾` 會一起檢查那個資料夾） |
| `history` | 看版本點、退回：`node collab.mjs history -w 資料夾`、`node collab.mjs history restore 3 -w 資料夾` |
| `ui` | 打開啟動頁：`node collab.mjs ui`（`--port 8000` 指定連接埠） |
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
├─ lib\workers.mjs         子代理：拆工作、依賴分批、複製資料夾、照負責的檔案合併回來、分工紀錄
├─ lib\modules.mjs         案號的模組（A 畫面、B 後端…）、猜模組和角色、子代理的標籤
├─ lib\labels.mjs          儀表板的標籤（模組顏色、角色圖示、案號）和篩選、改模組名稱
├─ lib\versions.mjs        版本點：存在專案自己的 .collab\history.git，存版本、看差異、退回（不碰你的 .git）
├─ lib\versions-ui.mjs     儀表板的「🕘 版本」視窗
├─ lib\history-cli.mjs     node collab.mjs history 指令（看版本、退回）
├─ lib\secrets.mjs         內建金鑰規則、掃描、遮住金鑰
├─ lib\models.mjs          模型清單、子代理「低一階」怎麼選
├─ models.json             Claude 模型的名稱和高低順序（可以自己改）
├─ lib\quota.mjs           判斷「沒額度」的訊息、大約幾點恢復
├─ lib\sitecheck.mjs       用瀏覽器檢查網站（Playwright，只看不動）
├─ lib\browser-cli.mjs     node collab.mjs browser 指令
├─ lib\folders.mjs         啟動頁選資料夾
├─ lib\report-pdf.mjs     PDF 結案報告的內容（章節、需求追溯表、圖表、架構圖、簽核欄）
├─ lib\archdiagram.mjs    從規格書的技術架構畫架構圖（Mermaid，PDF 裡也畫得出來）
├─ lib\preview.mjs        部署預覽：本機預覽的小伺服器（只讀、只在 127.0.0.1），按了才用你的 Vercel CLI 發佈
├─ lib\pdf.mjs            自己寫的 PDF 產生器（嵌入字型、表格、圖表、目錄、頁首頁尾），不用外部套件
├─ lib\ttf.mjs            讀 TrueType 字型、只留用到的字（PDF 和展示頁用）
├─ lib\fontserve.mjs      把粉圓體提供給啟動頁和儀表板
├─ lib\brand.mjs          SoCollab 的 logo 和分頁圖示
├─ lib\smooth.mjs         平滑效果：分頁底色滑動、面板淡入、換字淡入淡出、輪數環慢慢轉、展開區塊、切語言交叉淡入
├─ lib\landing.mjs        GitHub Pages 介紹頁（首屏嵌著儀表板展示）
├─ lib\attach.mjs         插話附件：存進 .collab\attachments\，清檔名、限大小
├─ lib\annotate.mjs       儀表板的差異逐行留言、插話附檔案、未讀標記
├─ lib\custom-agents.mjs  自訂 AI：讀「名字=指令」、存 agents.json、把工單交給它
├─ lib\agent-cli.mjs      node collab.mjs agent（登記、列出、拿掉自訂 AI）
├─ lib\custom-ui.mjs      啟動頁的「＋ 自訂 AI」面板
├─ lib\filemap.mjs        檔案架構節點圖：掃資料夾、找引用、畫圖
├─ lib\icons.mjs          介面小圖示（Lucide，ISC 授權，可商用），網頁會把按鈕上的 emoji 換成這套圖示
├─ third_party\lucide\LICENSE  Lucide 圖示的授權全文
├─ fonts\Huninn-Regular.ttf  jf open 粉圓（SIL OFL 1.1），fonts\OFL.txt 是它的授權
├─ fonts\SpaceGrotesk-*.ttf、JetBrainsMono-*.ttf  英文和數字用的字型（SIL OFL 1.1），授權在 fonts\OFL-*.txt
├─ assets\                SoCollab 的 logo（品牌素材，不在 MIT 授權範圍內）
├─ dashboard-preview.html  儀表板展示（打開就自動重播一次示範任務）
├─ docs\index.html         GitHub Pages 介紹頁（en.html 是英文版）
├─ docs\demo.html          同一個展示，給 GitHub Pages 用（demo-en.html 英文；docs\report.pdf 是範例 PDF 報告）
├─ scripts\build-pages.mjs 重新產生 docs\（跑一次示範任務，拿它的報告和 PDF）
├─ scripts\test-stop.mjs   測試「停止」真的會關掉整串程式
├─ scripts\contrib-octopus.mjs  畫 README 最上面的小章魚動畫（.github\workflows\octopus.yml 每天跑一次）
├─ CHANGELOG.md            每一版改了什麼（中文）
├─ CHANGELOG.en.md         每一版改了什麼（英文版，和中文版同步更新）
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
- **啟動頁沒有範本、模型只能自己打字、帳號一直顯示「讀取中」**：v0.18.0 到 v0.23.0 的啟動頁一打開就有程式錯誤，後面的東西都沒載入。更新到 v0.23.1 以後就好（`git pull`，再 `node collab.mjs ui`）；你的設定都還在。
- **插話沒有被收到**：插話只會在「下一棒開始時」送出。如果任務已經結束，插話會被拒收（儀表板會顯示原因）。
- **一開始就顯示「已暫停」**：上次留下了 `.collab\PAUSE` 檔，刪掉就會開始。
- **「看起來 Claude Code 還沒登入」**：執行 `claude`，照畫面登入後 `/exit`，再用 `--resume` 接著做。
- **「看起來 Codex 還沒登入」**：執行 `codex login`，再用 `--resume` 接著做。
- **用了別的帳號，卻說還沒登入**：每個帳號要各自登入一次：`node collab.mjs account login claude 帳號名字`。
- **「找不到 claude / codex 指令」**：回到第 2 步安裝，裝完把 PowerShell（Mac 是終端機）整個關掉再開。確定裝了還是找不到，就用 `COLLAB_CLAUDE_BIN` 指定完整路徑（見「Mac 怎麼裝」）。
- **Mac 上按「登入」出錯**：看啟動頁「帳號」區顯示的錯誤訊息；或自己在終端機執行頁面上那一行 `node … account login …`，看完整訊息。
- **按「結案」卡住、沒有任何提示**：v0.25.1 以前，資料夾裡一次多出很多檔案（例如虛擬環境）時，做報告會讓整個程式卡住。`git pull` 更新到 v0.25.1 以後就好；結案面板會顯示每一步，終端機也會印 `[結案 1/4]`…。還是停在同一步超過 45 秒的話，把面板和終端機最後幾行截圖回報。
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
- 按鈕、狀態和功能旁邊的小圖示來自 **[Lucide](https://lucide.dev)**（lucide-static 1.93.0）：Copyright (c) 2026 Lucide Icons and Contributors，以 ISC 授權，可以免費商用；其中幾個圖示來自 Feather（Copyright (c) 2013-present Cole Bemis，MIT 授權）。授權全文在 [third_party/lucide/LICENSE](third_party/lucide/LICENSE)，網頁的 CSS 裡也附一份。這些圖示只是一般介面圖示，SoCollab 的名稱、logo 和像素角色都沒有換，也不是 Lucide 的。
