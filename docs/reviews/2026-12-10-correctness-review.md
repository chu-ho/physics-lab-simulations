# physics-lab-simulations 正確性與可維護性審查

審查範圍：共用程式（assets/*.js、mechanics-models.js）、models/ 抽查、目錄／路由／驗證器一致性、文件連結、明顯安全問題。唯讀，未修改任何 repo 檔案。審查期間 repo 同時在變動（HEAD 由 7979e9d 前進到 fb21ada，verify-*.cjs 搬到 tests/），結論以審查當下的檔案為準。

## 測試與檢查結果

- `npm run check`：通過。catalog 187 個實驗、314 個按需檔、154 個場景檔都可達；靜態地圖 190 個連結有效；check-context 9 份文件、248 個本機連結、187 組模型／場景映射。
- 第一次 `node verify-all.cjs`（根目錄，搬移前）：前段通過，接著在 `verify-mechanics.cjs:134` 失敗：`AssertionError: highlight for missing experiment magnet-field-lines`。原因判斷為 magnet-field-lines 的 PR #29/#31 在測試執行途中合併（highlights.js 先出現、模型尚未載入），屬於競態，不是穩定錯誤。注意當時 `| tail` 吃掉了退出碼，顯示 EXIT=0 不可信；verify-all 本身會正確 `process.exit(status)`。
- 第二次 `node tests/verify-all.cjs`（搬移後）：結果見本檔最後「附錄：重跑結果」。
- 一致性腳本（唯讀 node -e）：
  - 所有根目錄 .html 的 `experiment=` 都指向存在的模型；所有 href/src 本機檔都存在。
  - highlights、param-levels、learning-map 的 id 都存在。textbook-hanlin 的 `inclined-projectile` 是獨立舊版頁，routes.json 有 legacy 記錄，正常。
  - tests/ 下 171 個 verify 檔；verify-all 清單 170 個，唯一未列的 verify-mechanics.cjs 由 verify-projectile.cjs 引入，正常。
  - routes.json modelVerifiers 指向的檔案在 tests/ 下都存在。沒有 modelVerifier 的 28 個核心實驗由 verify-mechanics.cjs 涵蓋。
- 安全：assets/、models/、根目錄 html 都沒有用 innerHTML 插入 URL 參數。唯一的 innerHTML 是 mechanics.html:17 的固定字串錯誤提示。experiment-loader 的 document.write 只寫 catalog 內的檔名，URL 只用來查表，不會注入。

## 發現（依嚴重度排序）

### 1. 【高】網址參數只夾限範圍、不對齊步長，模式類參數帶小數會讓模型崩潰
- 位置：`assets/mechanics-app.js:324-327`（selectExperiment 套用 overrides）
- 問題：`params[p.id] = Math.min(p.max, Math.max(p.min, value))` 只夾限範圍，沒有依 `p.step` 取整。很多模型把模式參數直接當陣列索引，例如：
  - `models/equipotential-mapping.js:55` 的 `CONFIGS[config].electrode`
  - `models/charge-landscape.js:46`
  - `models/nuclear-binding.js:44`
  - `models/gas-laws.js:192`、`models/wheatstone-bridge.js:114`、`models/emf-power.js:61`、`models/optical-instruments.js:143`、`models/vacuum-bell.js:137`
  
  `mechanics.html#experiment=equipotential-mapping&config=1.5` 會讓 `CONFIGS[1.5]` 為 undefined，build 丟出 TypeError，整頁失效。其他模型會顯示 undefined 標題或 NaN。分享連結被手改或被截斷都可能觸發。下拉選單也會對不到選項。
- 修正：套用 overrides 時，沿用 `mechanics-controls.js:206-207` 場景拖曳的取整寫法：`value = +Math.min(p.max, Math.max(p.min, p.min + Math.round((v - p.min)/p.step)*p.step)).toFixed(decimals)`。最好抽成共用函式 `snapParam(p, v)`，讓 URL、拖曳、setOnInput 三處共用。另在 verify-mechanics 加一條斷言：每個 def 用 `step/2` 的非整數值 build 都不會丟例外。

### 2. 【中】按需載入的模型與場景檔沒有版本參數，更新後瀏覽器可能混用新舊檔
- 位置：`assets/experiment-loader.js:33-34, 58`；對照 `mechanics.html:17`
- 問題：mechanics.html 的固定腳本用 `?v=20261206-magnet` 之類手動版本參數破快取，但 ExperimentLoader 注入的 `models/*.js`、`assets/scenes-*.js` 不帶版本參數。catalog.js 更新後，舊的模型或場景檔可能仍從 HTTP 快取載入，介面與模型對不上，例如參數 id 改名或新增 scene 函式時。另外 `mechanics-audio.js`、`mechanics-annotations.js` 連手動版本參數都沒有。
- 修正：在 build-catalog.cjs 依每個檔案內容雜湊（或 mtime）產生 `files: ['models/x.js?v=<hash8>']`，或在 catalog 加一個全域 `MechanicsBuild` 版本，由 loader 統一附加。同時讓固定腳本也由 build 寫入版本，免得每次手動改 mechanics.html。

### 3. 【中】`integrated()` 在 duration = 0 時會讀 `states[-1]` 而崩潰
- 位置：`mechanics-models.js:24-64`
- 問題：duration 為 0 時 `n = 0`，`states.length = 1`，取樣時 `i = Math.min(states.length - 2, …) = -1`，`states[-1].map` 丟出 TypeError。app 端已把 `duration === 0` 當合法狀態處理（`mechanics-app.js:779,782` 停用播放），但用 `integrated` 的模型只要參數讓觀察時間變 0 就會整頁失效。
- 修正：在 sample 開頭加 `if (states.length < 2) return map(states[0].slice(), t);`，或令 `n = Math.max(1, Math.ceil(duration/dt))`。

### 4. 【中】moon-earth 的圖表橫軸缺 key，刻度顯示「—」
- 位置：`models/moon-earth.js:89`；使用端 `assets/mechanics-app.js:928-931`
- 問題：`plotAxis: { label, unit }` 沒有 `key`。drawPlot 用 `format(plotSamples[0][axis.key])`，等於 `format(undefined)`，左右刻度顯示「—」與「— s」。
- 修正：改成 `plotAxis: { key: 'time', label: '動畫時間（1秒代表1日）', unit: 's' }`。collectPlotSamples 每個樣本都有 `time`。也可在 drawPlot 加防呆：`axis.key` 不存在時退回時間。

### 5. 【中】drawPlot 的縱軸範圍沒有過濾非有限值
- 位置：`assets/mechanics-app.js:888-891`
- 問題：`Math.min(0, ...values)` 只要有一個樣本是 undefined 或 NaN（某段時間不存在的量，或選到 plotMetrics 中只在部分狀態出現的 key），low/high 就變 NaN，整條曲線與目前點都畫不出來，畫面也沒有提示。
- 修正：`const finite = values.filter(Number.isFinite)`，用它算 low/high。繪線時遇到非有限值就 `moveTo` 斷線，不要 `lineTo(NaN)`。

### 6. 【中】drawPlot 有 plotAxis 時橫軸仍按時間線性對應，刻度只標首尾
- 位置：`assets/mechanics-app.js:899, 928-934`
- 問題：`px` 永遠用 `s.time` 對應橫軸，`plotAxis` 只換首尾標籤。只要 axis 量和時間不是線性關係，例如 `ticker-tape.js:141` 的 tPhys、`melde-string.js:121` 的 massGram、`sun-earth.js:113` 的 elapsedDays（若用了非線性時間尺度），曲線形狀就與標示的橫軸不一致。目前各模型大多是線性掃描，所以屬於潛在錯誤。
- 修正：有 `axis.key` 時以 `s[axis.key]` 的 min/max 建立 px 映射；或在 verify 中斷言每個 plotAxis 和時間成線性（相關係數約等於 1）。

### 7. 【中低】場景拖曳把手繞過 `setOnInput` 與 `visual` 分支
- 位置：`assets/mechanics-controls.js:203-221`；對照 `assets/mechanics-app.js:406-427`
- 問題：拉桿的 onChange 會執行 `p.setOnInput` 連動其他參數，`visual` 參數只重畫；拖曳把手則直接寫入 `params` 後 `setup(false, true)`，不執行連動。若日後有可拖曳參數帶 setOnInput，拖曳與拉桿的結果就會不同。
- 修正：把 onChange 抽成 `applyParam(p, value)`，拉桿與拖曳都走同一條路徑（同時解決第 1 點的取整）。

### 8. 【低】build-catalog 的場景相依推斷誤判，等電位實驗多載入磁鐵場景
- 位置：`tools/build-catalog.cjs:41-56`；結果見 `assets/catalog.js:166`
- 問題：`scenes-equipotential-mapping.js:202` 的區域變數 `needle` 與 `scenes-magnet-field-lines.js:60` 的 `function needle` 同名。`referenced()` 只排除屬性存取，所以把區域變數也當成跨檔引用，equipotential-mapping 因此多載入 scenes-magnet-field-lines.js。程式碼註解說多載入無害，但這代表兩檔共用全域函式名稱 `needle`，載入順序一變就可能互相覆蓋：function 宣告是全域的，後載入的會蓋掉前一個。
- 修正：把 magnet 場景的全域函式改成帶前綴的名稱，例如 `magnetNeedle`、`magnetStrengthColor`、`magnetFormatField`。長期可讓每個場景檔包在 IIFE 內，只輸出 `drawXxx`，或在 build-catalog 偵測跨檔重複的函式宣告並報錯。

### 9. 【低】renderer 的 project() 每個頂點都呼叫 sceneBounds()
- 位置：`assets/renderer.js:48`
- 問題：sceneBounds 在每次投影都重算；sphere 每顆約 160 個多邊形乘 4 個頂點，fitCamera 二分法又會乘上數百個點乘 43 次，造成不必要的熱路徑開銷。另外 polygon 只要有一個頂點在鏡頭後方，就整片丟棄（`renderer.js:64`），放大貼近地板時地板會整片消失。
- 修正：在 updateCamera() 計算一次 `centerY = (top + bottom)/2` 並快取，resize 時再更新；polygon 改做近平面裁切，或至少把可見頂點畫成較小的面。

### 10. 【低】參數層級的 localStorage 值沒有取整
- 位置：`assets/mechanics-app.js:207`
- 問題：`+localStorage.getItem(...)` 若是 "2.5"，paramLevel 會變 2.5，三個層級按鈕都不是 pressed，`paramLevelOf <= 2.5` 的判斷也會變成兩層之間。
- 修正：`Math.round(...)` 後再夾限，或只接受 `'1'|'2'|'3'`。

### 11. 【低】QA.md 統計數字過時
- 位置：`QA.md:296`
- 問題：仍寫「149 個入口（146 共用模型＋3 獨立拋體頁）」「146 組模型／場景映射」，目前是 187 個模型（check 輸出 187、190 個地圖連結）。README.md:94 的「2026-12-01：全部通過」也早於 magnet-field-lines 合併。
- 修正：更新為目前數字，或改成「執行 `npm test` 查看最新數字」，避免每次新增實驗都要手改。

### 12. 【低】verify-all 是手寫清單，新增驗證檔容易漏列
- 位置：`tests/verify-all.cjs:4`
- 問題：170 個檔名手寫在一行內，新增實驗時必須手動加入；目前一致，但沒有機制防止漏列，check-context 也不比對。
- 修正：改用 `fs.readdirSync(__dirname).filter(f => /^verify-.*\.cjs$/.test(f) && !['verify-all.cjs','verify-mechanics.cjs'].includes(f))`，保留需要的排序例外；或在 check-context 加一條「tests/verify-*.cjs 都在 verify-all 清單或 routes.modelVerifiers 中」。

### 備註（非缺陷）
- magnet-field-lines 的 Derby–Olbert 圓柱磁鐵公式（`models/magnet-field-lines.js:71-86`，B0 = Br/π、Bρ、Bz 與 cel 參數）與原論文一致，單位 T 換成 mT 的位置一致。
- equipotential-mapping 的 SOR（ω = 1.92、鏡像 Neumann 邊界、收斂門檻 1e-11）與網格電極設計合理；平行長條與環形電極在 0.4 cm 網格上都能形成連續的固定電位。

## 附錄：重跑結果
`node tests/verify-all.cjs`（搬移完成後、HEAD fb21ada）：全部通過，`PASS: complete 190-experiment verification suite.`，EXIT=0。完整輸出在 C:\Users\user\AppData\Local\Temp\claude\511609c047110082\232a0261-f4c2-4cac-865c-a91baacda0c8\scratchpad\verify2.log。第一次執行的 highlight 失敗沒有重現，確認是合併途中的競態。
