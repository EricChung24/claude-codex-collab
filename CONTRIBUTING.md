# 一起開發 SoCollab

<p><b>繁體中文</b> | <a href="CONTRIBUTING.en.md">English</a></p>

謝謝你願意一起來做！這份文件說明怎麼在自己的電腦把 SoCollab 跑起來、怎麼測試、怎麼送 PR。看不懂或卡住了，直接開一個 [Issue](https://github.com/EricChung24/socollab/issues) 問就好。

參與這個專案，請一起遵守[社群守則](CODE_OF_CONDUCT.md)。

## 可以幫忙的地方

- **回報問題**：用「回報問題」範本開 Issue，附上作業系統（Windows / Mac / Linux）、`node --version`、`node collab.mjs doctor` 的結果。
- **提想法**：用「新功能建議」範本開 Issue。
- **改文件**：README 的錯字、說不清楚的地方，都歡迎直接送 PR。改了一種語言的 README，請一起改另一種（`README.md` 中文、`README.en.md` 英文）；不會的話在 PR 裡說一聲，會有人幫忙。
- **寫程式**：看 Issues 裡標了 `good first issue` 或 `help wanted` 的，或先開 Issue 說你想做什麼。

特別歡迎：在真的 Windows、Mac 上試用的回報（我們目前大多在 Linux 上用假的 AI 測）。

## 在自己的電腦跑起來

需要 **Node.js 20 以上**。這個專案**沒有任何相依套件**，不用 `npm install`。

```bash
git clone https://github.com/EricChung24/socollab.git
cd socollab
node collab.mjs doctor      # 健檢
node collab.mjs ui          # 打開啟動頁
```

開發和測試**不需要登入 Claude Code 或 Codex、也不花額度**：測試用的是內建的假 AI（`--mock`，只給開發和自動測試用，畫面上沒有這個選項）。

```bash
node collab.mjs --mock --auto-close --claude-workers 1 --codex-workers 2 -w /tmp/try "做一個 hello 網頁"
```

想從啟動頁按「開始」也跑假 AI：啟動前設定環境變數 `COLLAB_TEST_MOCK=1`，再送 `mock: true`（自動測試在用的做法）。

## 測試

送 PR 前請至少跑這兩個：

```bash
npm test                      # 等於下面四行
node scripts/test-server.mjs  # 儀表板伺服器：通行碼、只收本機、出錯不會整個關掉
node scripts/test-sfx.mjs     # 音效：點過畫面才出聲、開關和音量、重播閘門、每種聲音都能合成
node scripts/test-smoke.mjs   # 需求案號、子代理、驗收、PDF 報告
node scripts/test-stop.mjs    # 緊急停止和冷卻真的會關掉整串程式
node scripts/test-close.mjs   # 結案：每一步看得到、PDF 打得開、幾千個檔案也不會卡住
node scripts/check-timeouts.mjs  # 每一個等待都有時間上限
npm run test:browser          # 真的開瀏覽器把每個按鈕按一次（要先 npm i --no-save playwright && npx playwright install chromium）
npm run test:english          # 英文模式：整個跑一次，終端機、檔案、PDF、畫面不能有任何中文（畫面部分要 jsdom）
```

另外：

- 改了畫面（儀表板、啟動頁、翻譯表）：跑選用的畫面測試，它會找英文模式下漏翻的中文，也會檢查重播的時間軸：`npm i --no-save jsdom && node scripts/test-ui.mjs`（先 `node scripts/build-pages.mjs` 重新產生展示頁）。程式組出來的句子要附英文時，用 `data-en="English"`（屬性用 `data-en-placeholder`、`data-en-title`）。
- 改了版面：在展示頁網址後面加 `#overlap`（重播頁用 `#overlap=33`），電腦和手機寬度、中英文都看一次左下角的結果，要是 `covered=0 clipped=0`。加 `#align`（或 `#overlap-align=8`）會再找出只差幾 px 沒對齊的區塊。
- 改了儀表板的更新方式：`npm run bench` 量 AI 輸出到畫面上的延遲。
- 改了 README 最上面的小章魚動畫：`node scripts/contrib-octopus.mjs --demo --out /tmp/octo` 用假資料畫一次（不連網），用瀏覽器打開 `/tmp/octo/socollab-octopus.svg` 看。
- 改了 `.mjs` 檔，先跑 `node --check 檔名` 確定沒有語法錯誤。
- 改了啟動頁或儀表板：用 `node collab.mjs ui` 實際點一次；動態效果請也在「動態：關」和系統「減少動態效果」下看一次。
- 改了 PDF 報告：打開 `.collab/reports/` 裡的 PDF，看每一頁的排版、中文字有沒有變成方框。
- **升版時一定要看一次介紹頁**（`lib/landing.mjs`，網站首頁）：新功能有沒有寫進功能卡和步驟、安裝和操作說明還對不對，README 的「有哪些功能」和截圖也一起看。核對完把 `LANDING_CHECKED` 改成新版號；新的大功能加進 `LANDING_FEATURES`。`npm test` 會擋下沒改的。
- 改了展示頁會用到的東西：`node scripts/build-pages.mjs` 重新產生 `docs/`，再把 `docs/demo.html` 複製成 `dashboard-preview.html`。

## 分支和 PR 的流程

1. Fork 這個專案（或有權限的話直接開分支），從最新的 `main` 開一個分支，名字寫清楚要做什麼，例如 `fix/windows-stop`、`feat/pdf-cover`。
2. 一個 PR 做一件事，改動小一點比較好審。
3. PR 說明照範本寫：**改之前**、**改之後**、怎麼做的、怎麼測的。
4. 有對應的 Issue 就寫 `Closes #12`。
5. 有人審過、測試都過了才合併。

## 發版前的檢查清單（每一版都要照做）

這份清單是為了擋住「我們這邊測過、你的電腦上卻壞掉」的錯誤。合併前一項一項打勾，有一項沒做到就不合併。

1. **自動測試全過**：GitHub 上的 `test` 檢查在 **Windows、macOS、Linux** 都是綠色的（`.github/workflows/test.yml`）。它會用假 AI 跑完整流程（含結案和 PDF），再開真的瀏覽器把啟動頁、儀表板、PM 面板、結案後的**每一個按鈕都按一次**，按下去沒反應、頁面有程式錯誤都算失敗。
2. **本機也跑過**：`npm test`、`npm run test:english`；有裝 Playwright 的話再跑 `npm run test:browser`。
3. **沒有無聲的等待**：`node scripts/check-timeouts.mjs` 通過。新寫的「等別人」（執行外部程式、git、測試、網路請求）一定要有時間上限，到時要說清楚原因；真的要等你操作的（例如互動登入），在前一行寫 `// no-timeout: 原因`。
4. **按鈕一定有回應**：新加的按鈕，按下去要馬上看得到東西（進度、訊息或結果）；做不到的時候要說為什麼，不能什麼都沒發生。要花時間的動作要顯示每一步，終端機也要印出來。
5. **新功能的開關**：會改變流程的大功能預設關閉，啟動頁和指令都能打開。
6. **文件**：`CHANGELOG.md` 和 `CHANGELOG.en.md` 條數一樣、英文版沒有中文；README 中英文一起改；看過介紹頁，改 `LANDING_CHECKED`。
7. **部署**：合併後等 GitHub Pages 部署成功，打開網站確認新版本。

## 需求案號（A01、A02…）

SoCollab 的每一項需求都有固定的案號，AI 和人都靠它對齊：

- 格式：一個大寫英文字母加兩位數字，例如 `A01`、`A02`、`B01`。**字母是模組**（依功能分，例如 A 畫面與前端、B 後端與 API），數字是模組裡的順序，每個模組從 01 開始。模組的名稱在工作資料夾的 `.collab/MODULES.md`。
- **已經有的號碼不改、不重排**，新的需求接在同一個模組的最後（B03、B04…）。刪掉的號碼也不要再拿來用。
- 規格書、任務清單、子代理分工、審查意見、PM 的說明、PDF 的需求追溯表都用同一個號碼。
- 寫 Issue、PR、commit 訊息時，跟需求有關的也請帶上案號，例如 `A03：改成藍色主題`。

## 英文翻譯

介面的英文是用 `lib/i18n-en.mjs` 的對照表翻的，一行一句：`中文 => English`。

- 開頭是 `=` 的只有整句一模一樣才換（適合很短的字，例如 `=完成 => Done`）。
- 其他的會在句子裡找到就換，長的先換。
- 數字、時間這類有規則的（例如「第 3 棒」「2 分 5 秒」）寫在 `lib/i18n.mjs` 的 `PAT`。
- 看到英文畫面還有中文，就把那句加進對照表。AI 自己寫的內容（計畫、審查意見）不用翻，那是 AI 照語言設定自己寫的。
- AI 的內容放在 `translate="no"` 裡；裡面有系統自己加的字（例如排好的表頭），在那個元素加 `translate="yes"`，它就會照樣翻。

## 程式風格

- **不加相依套件**。要用的功能請用 Node 內建的模組自己寫（這是 SoCollab 可以「解壓縮就能用」的原因）。
- ES modules（`.mjs`），兩個空格縮排，字串用雙引號，敘述結尾加分號。
- 給使用者看的文字用**繁體中文、白話**，不要用術語；程式碼註解也盡量用中文寫「為什麼」。
- 啟動頁和儀表板的頁面寫在 `String.raw` 樣板裡：頁面裡的 JavaScript 不要用反引號和 `${`（除非你是故意要把伺服器端的值放進去）。
- 動態效果只動 `transform` 和 `opacity`，並且在 `body.still`（動態關掉）和 `prefers-reduced-motion` 時要停。
- 啟動頁和儀表板只開在 `127.0.0.1`，網址要帶通行碼；新加的 API 也要檢查通行碼（字型這種公開檔案除外）。
- 角色（小章魚、小雲朵）是原創的像素圖，請不要放進任何公司的官方 logo 或吉祥物。

## 安全：不要放任何祕密

- **不要把金鑰、密碼、token、登入憑證放進程式、測試、Issue、PR 或截圖。** SoCollab 本身也不碰密碼，登入交給 `claude`、`codex` 自己。
- `.env`、私鑰、雲端帳號設定都不要 commit。
- 發現安全問題，請不要開公開的 Issue：開一個只寫「有安全問題需要私下聯絡」的 Issue（不寫細節），我們會跟你約私下的聯絡方式。

## 授權

送出的貢獻會以 [MIT 授權](LICENSE) 釋出。SoCollab 的名稱和 logo（`assets/`）是專案擁有者的品牌，不在 MIT 授權範圍內；粉圓體字型是 SIL OFL 1.1（見 `fonts/OFL.txt`）；介面小圖示是 Lucide（ISC，見 `third_party/lucide/LICENSE`）。要加新的小圖示，請從 Lucide 挑，加進 `lib/icons.mjs`，不要用授權不清楚的圖。
