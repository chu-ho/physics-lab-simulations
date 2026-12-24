# 物理互動實驗室 / 3D

沿用深色控制面板、薄荷綠操作色與淺色 3D 場景，涵蓋高中與大一普通物理：187 個共用實驗加 3 個獨立拋體頁，共 190 個入口，範圍包括力學、熱學、波動與光學、電與磁、近代物理及天文。無外部網路依賴，直接以瀏覽器開啟即可使用。

## 開始使用

[物理學習地圖](library.html#learning-map) 有兩種檢視，共用同一列篩選（主線、搜尋、翰林課本章節）：

- **路線圖**：四條主線各一欄，19 個章節是路線上的站點，標示學習層次、實驗數與對應課本章；點站點展開實驗、課本標籤、先備／接著的章節與探究活動。
- **星圖**：以星座呈現四條主線。章節是有名稱的亮星，主題是周圍的小星群，實驗是星點，虛線是跨主線的先備關係。點亮星放大到該章、點星點看實驗詳情並開啟；可拖曳、滾輪或雙指縮放，Esc 逐層返回。

可直接搜尋「腳踏車煞車」「鏡頭遮一半」「司乃耳」。選擇的檢視會記在瀏覽器裡。

開啟 [實驗總覽](library.html)，以主題分類或關鍵字搜尋。每張卡片與實驗側欄標有**翰林版 108 課綱**對應章節（必修、選修Ⅰ–Ⅴ），也可用「翰林課本章節」選單篩選，或直接搜尋節名，例如「司乃耳」。課本未涵蓋的題目標為國中銜接、大一延伸或課外延伸。既有拋體頁面右上方也有「全部實驗」入口。

- 拖曳場景可自由旋轉，滾輪或雙指縮放；也能用方向鍵與加減鍵。
- 播放、暫停、重設、0.05 秒單步與時間拉桿可觀察任一時刻。
- 共用實驗頁（mechanics.html）的實驗都支援完整取景、跟隨物體、速度／合力箭頭、可選觀察量的時間圖表與全程 CSV。圖表預設收起，播放列的「顯示圖表／隱藏圖表」按鈕可在 3D 視窗下方展開或收起圖表，不遮住場景。位置向量不預設顯示。
- 修改參數會重設運動；不自動更動鏡頭，可按「完整取景」重新取景。
- 每個實驗的側欄列出單位、公式與模型假設；「操作與探究」提供操作說明及兩個探究問題。
- 槓桿為靜力學量測，播放不會讓失衡槓桿自行轉動；各模型的停止條件見側欄。

完整文字索引見 [docs/EXPERIMENTS.md](docs/EXPERIMENTS.md)。

## 模型與教學約定

所有物理量採 SI 單位，世界座標 y 軸向上。3D 指可自由觀察的三維場景；有些經典問題的運動仍受平面或直線約束。球體與物塊的視覺大小依模型可能為示意。箭頭以面板列出的比例繪製；速度與力使用不同尺度。

除個別題目的摩擦、阻尼與空氣阻力外，不另加入耗散。碰撞題顯示恢復係數；單擺的大角度與鉛直圓環採剛性約束，避免把鬆繩情況誤認成有效繩擺。軌道採可調 GM 的教學尺度。

解析解用於等加速、碰撞、滑輪、火箭等模型；非線性擺動、軌道與振動採 RK4，基準時間步長 1/240 秒，軌道按時間尺度縮小步長。回放以三次 Hermite 插值降低能量與速度的插值誤差。

## 驗證

執行 `node tests/verify-all.cjs`，不需安裝第三方套件，全套平行執行約 1–2 分鐘（只跑部分：`node tests/verify-all.cjs optical beats`）；最新數字看執行輸出，歷次結果記在 [docs/QA.md](docs/QA.md)：

- 全部共用模型（目前 187 個）的參數組合，包括每個拉桿端點、同時極值與固定種子的混合設定。
- 多數模型另有 `tests/verify-<id>.cjs` 獨立物理驗證；早期核心力學題的物理檢查集中在 `tests/verify-mechanics.cjs`。
- 解析參考值、動量與能量守恆、摩擦臨界條件、F = ma、軌道能量與角動量、阻尼耗散、受迫振動功率及 RK4 收斂。
- 新實驗的繪圖與播放、暫停、回放、參數更新、視角、追蹤、重設、說明與 CSV 操作流程；總覽搜尋、分類與本機連結。
- 原有平面斜拋 360 組、階梯 48 組、斜面斜拋 240 組參數檢查。

`node tools/render-previews.cjs` 可用 @napi-rs/canvas 產生共用場景的離線點陣預覽至 artifacts/（此目錄不納入版控）。這是繪圖程式輸出，不是瀏覽器截圖，也不能代替真實版面檢查。

執行 `npm run test:browser` 可用本機 Chrome 開啟全部實驗，檢查錯誤、畫布、播放與手機寬度。

## 授權

程式碼採 [MIT](LICENSE)，教材內容採 [CC BY 4.0](LICENSE-CONTENT.md)，使用時請標示來源。

## 檔案結構

- library.html、assets/library.js：入口頁與可搜尋的實驗總覽；assets/atlas.*、course-route.js、star-map.js、learning-map.js：學習地圖（見架構文件）。
- mechanics.html：187 個共用實驗的共用操作頁面，以 experiment 查詢參數切換。
- 根目錄的 `<id>.html`：轉址到 `mechanics.html?experiment=<id>` 的短入口，方便本機直接開啟。
- mechanics-models.js：核心力學模型與 `Mechanics.register` 登錄機制；其餘模型在 `models/<id>.js`，共用核心為 `models/*-core.js`。
- assets/scenes-<id>.js：各題的 3D 裝置繪圖；`tests/verify-<id>.cjs`：各題獨立物理驗證。
- tests/：全部 `verify-*.cjs` 驗證腳本；`tests/verify-all.cjs` 自動掃描本資料夾執行（從 repo 根目錄 cwd 執行）。
- tools/：上下文路由、文件檢查、地圖備援產生器、離線預覽與 DOM 測試支架。
- assets/lab.css、assets/mechanics.css：共用設計與響應式介面。
- assets/renderer.js：3D 座標、透視投影與繪圖原件。
- assets/mechanics-app.js、assets/mechanics-scenes.js、assets/mechanics-controls.js：讀值圖表、場景與操作。
- docs/CURRICULUM.md：完整課程清單與共通驗收條件。
- docs/EXPERIMENTS.md：全部實驗的文字索引與加入紀錄。
- docs/QA.md：驗證範圍、證據與限制。
- docs/DECISIONS.md：已定案的取捨與理由。
- docs/HISTORY.md：目標、各階段經過、未定案事項與資料來源。

## 後續開發與上下文入口

先讀 [AGENTS.md](AGENTS.md)，再按任務取得最小相關檔案，無需重翻全部實驗與對話：

```text
node tools/context.cjs --list
node tools/context.cjs bungee
node tools/context.cjs pendulum
node tools/context.cjs --task chart
```

- [架構與執行路由](docs/ARCHITECTURE.md)：檔案責任、script 載入順序與資料流。
- [模型與驗證契約](docs/PHYSICS.md)：物理、事件、狀態及測試的要求。
- [工作與交接流程](docs/WORKFLOWS.md)：新增題目、修正與長時間計畫的續作方式。
- [決策紀錄](docs/DECISIONS.md)：為什麼這樣做、什麼情況才重新考慮。
- [專案歷程](docs/HISTORY.md)：目標怎麼演變、每個階段做了什麼、還有什麼沒定案。
- [長計畫索引](docs/plans/INDEX.md)：只載入目前相關的活動計畫。

路由工具動態尋找行號，不自動讀入整份來源或執行模擬。修改文件、符號或入口後，以 `node tools/check-context.cjs` 檢查文件連結、模型與場景映射及 CLI 路由。
