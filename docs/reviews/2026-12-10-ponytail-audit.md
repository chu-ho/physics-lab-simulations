# ponytail-audit：physics-lab-simulations 過度工程盤點

- 日期：2026-12-10
- 分支：`fix/equipotential-probes`（唯讀審查，未修改任何檔案）
- 範圍：整個 repo；排除 `node_modules/`、`.claude/worktrees/`、`artifacts/`、`research/haha90-audit/screenshots/`
- 不列入：root `verify-*.cjs` 移到 `tests/` 的搬遷（另一個重構正在處理）。下文的驗證檔路徑一律寫成 `tests/verify-*.cjs`
- 只看過度工程與複雜度，不看正確性、安全性或效能

## 整體判斷

核心沒有大量死碼：掃描所有 `function`／`const` 宣告，只有 1 個名稱完全沒被引用（`tests/verify-mechanics.cjs:125 derivationTime`）。三個 CSS 檔也找不到沒用到的 selector。`def.*` 欄位都有實驗在用。

肥大來自另一個方向：同一件事寫成大量手工清單或對照表，例如 switch 分支、`routes.json` 對照表、轉址頁、驗證清單。這些清單幾乎都等於命名慣例 `<id>` → `models/<id>.js`、`assets/scenes-<id>.js`、`tests/verify-<id>.cjs`。每新增一個實驗就要改 5–7 處，再用另一組檢查工具確認這些清單一致。只要改成「依慣例推導，例外才登記」，大部分清單和對應檢查都能一起刪掉。

## 排名（依可刪行數，由大到小）

| # | 標籤 | 位置 | 估計 LOC | 風險 |
|---|---|---|---|---|
| 1 | yagni | `library.html:20-752` 無腳本章節備援 ＋ `tools/build-map-fallback.cjs` | −830 | 低 |
| 2 | shrink | `docs/routes.json:310-473, 481-636, 637-797` 三張對照表 | −470 | 低 |
| 3 | shrink | `assets/mechanics-scenes.js:285-760` 153 個轉呼叫 case | −300（淨） | 中 |
| 4 | shrink | 134 個 `tests/verify-*.cjs` 重複的開頭樣板 | −400 | 低 |
| 5 | delete | 160 個一行轉址頁 `<id>.html` | −160 檔（約 −180 行） | 中 |
| 6 | yagni | 三個獨立拋體頁自帶一份渲染器 | 約 −80 KB（約 −250 長行） | 高 |
| 7 | yagni | `tools/build-catalog.cjs:26-82` 用 regex 推導場景依賴 | −50 | 中 |
| 8 | delete | 已完成研究的一次性工具：`tools/review-existing-replication.cjs`、`build-source-audit.cjs`、`build-source-contact-sheets.cjs` | −81 | 低 |
| 9 | shrink | `tests/verify-all.cjs:4` 手寫 170 個檔名 | −1 長行（約 170 項） | 低 |
| 10 | shrink | 80 個驗證檔多餘的 `require('../models/<id>.js')` | −84 | 低 |
| 11 | shrink | `tools/thumb-server.cjs` 和 `tools/serve.cjs` 重複的靜態伺服器 | −40 | 低 |
| 12 | shrink | `assets/mechanics-app.js:481-678` fitCamera 的 33 個 `def.kind ===` 分支 | −20（主要是降低耦合） | 中 |
| 13 | delete | `assets/experiment-loader.js:13-23, 62-76` 沒有外部呼叫者的匯出和 getter／setter | −12 | 低 |
| 14 | shrink | 16 個檔案各自重寫 clamp，但已有 `Mechanics.helpers.clamp` | −16 | 低 |
| 15 | shrink | `tools/build-catalog.cjs:17-18` STATIC 清單和 `mechanics.html` 的 script 標籤重複 | −3（少一個同步點） | 低 |
| 16 | yagni（選擇性） | 學習地圖有兩種視圖：`assets/course-route.js` 和 `assets/star-map.js`，外加 atlas 切換 | 約 −1000 JS 外加 CSS | 高（產品功能） |

**net：約 −2,900 行（不含 #16），另可刪 160 個轉址檔；可移除的依賴為 0。** 本來就是零依賴。`@napi-rs/canvas` 只供選用的預覽工具。

---

## 詳細說明

### 1. yagni：無腳本學習地圖備援
- **位置**：`library.html:20-752`（`#map-fallback`，約 730 行產生的 HTML）、`tools/build-map-fallback.cjs`（101 行）、`.github/workflows/verify.yml:20`、`package.json` 的 `check`／`build`、`tests/verify-learning-map.cjs` 的 `--check` 呼叫
- **刪什麼**：整段備援 HTML、產生器、CI 步驟和一致性檢查
- **替代**：什麼都不用放。最多留一行 `<noscript>本站需要 JavaScript</noscript>`。這個網站的每個模擬都必須執行 JS，關掉 JS 的使用者就算看得到章節清單，點進去也不能用
- **LOC**：約 −830；`library.html` 從 79 KB 降到約 20 KB
- **風險**：低。唯一損失是搜尋引擎可能少抓到靜態文字。如果在意 SEO，可以只保留 `<h2>`／`<a>` 清單，不要完整卡片

### 2. shrink：`docs/routes.json` 的三張命名慣例對照表
- **位置**：`docs/routes.json:310-473` `entryOverrides`（162 筆）、`:481-636` `sceneExtensions`（154 筆）、`:637-797` `modelVerifiers`（159 筆）
- **實測**：
  - `modelVerifiers` 159/159 都等於 `tests/verify-<id>.cjs`
  - `sceneExtensions` 152/154 等於 `assets/scenes-<id>.js`；例外只有 `conical → scenes-conical-angular.js`、`damped → scenes-damped-vertical.js`
  - `entryOverrides` 都指向 #5 的一行轉址頁
- **替代**：在 `tools/context.cjs:19-20` 和 `tools/build-catalog.cjs:105` 用慣例推導，例如 `exists('assets/scenes-'+id+'.js')`，只登記 2 筆例外。`entryOverrides` 隨 #5 一起刪掉，`tools/check-context.cjs:15` 對轉址頁的檢查也一起刪
- **LOC**：約 −470（34 KB 的 JSON 會少掉約 60%）
- **風險**：低。這些檔案只有工具在讀，網頁執行時不讀

### 3. shrink：通用場景 switch 的 153 個轉呼叫分支
- **位置**：`assets/mechanics-scenes.js:285-760`。全部 184 個 `case` 中，有 153 個只是 `case '<kind>': drawXxx(s); break;`。實測這 153 個函式都定義在 `assets/scenes-<kind>.js`
- **連帶的程式**：
  - `tools/build-catalog.cjs:58-68` 用 regex 切 case 主體，推導 kind 要載入哪個場景檔
  - `tools/check-context.cjs:12` 檢查 `case '<kind>':` 是否存在
  - `tools/context.cjs:19` 用 case 定位場景
- **替代**：每個場景檔最後加一行 `SceneDraw['power-hoist'] = drawPowerHoist;`，總共 +153 行。switch 開頭改成 `if (SceneDraw[k]) return SceneDraw[k](s);`，只保留 31 個真正有內容的內建分支。build-catalog 直接用 `scenes-<kind>.js` 慣例；check-context 改成檢查 `SceneDraw[kind] || case`
- **LOC**：switch −459、註冊 +153、工具約 −10，淨約 −300
- **風險**：中。`apparatus()` 裡在 switch 之前或之後的共用繪圖順序必須保持不變。只要先跑 `tests/verify-loading.cjs` 和 `tests/verify-mechanics.cjs`，就能確認所有 kind 都還能繪製

### 4. shrink：驗證檔重複的開頭樣板
- **位置**：`tests/verify-*.cjs`。134 個檔案自己定義 `near`，118 個重寫 `M.defs.find(d=>d.id==='…')`，159 個重寫 `M.defaults(def)` 加 `build({...base,...o})`。範例：`tests/verify-beats.cjs:5-10`、`tests/verify-xray-bragg.cjs:3-11`、`tests/verify-echo.cjs:1`
- **替代**：新增 `tests/lab.cjs`，約 10 行：
  ```js
  const assert=require('node:assert/strict'),M=require('../mechanics-models.js');
  module.exports=id=>{const def=M.defs.find(d=>d.id===id),base=M.defaults(def);
    return {M,def,base,run:o=>def.build({...base,...o}),
      near:(a,b,tol=1e-9,msg='')=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${msg}: ${a} vs ${b}`)};};
  ```
  每個驗證檔改成 `const {def,run,near}=require('./lab.cjs')('beats');`
- **LOC**：每檔約 −3，共約 −400
- **風險**：低。各檔的 `near` 容差語意不同，有相對誤差也有絕對誤差。各檔必須保留自己的容差參數，或者繼續用自訂的 `near`，不能一律套用預設值

### 5. delete：160 個一行轉址頁
- **位置**：repo 根目錄 160 個 `<id>.html`，例如 `xray-bragg.html`、`pv-path.html`。內容都是 `meta refresh` 外加 `location.replace("mechanics.html?experiment=<id>")`
- **實測**：
  - repo 內沒有任何檔案連到這些頁面。`README.md`、`assets/library.js` 和 `catalog` 都直接用 `mechanics.html?experiment=`
  - git 歷史中，每個轉址頁都只有一次提交，從來沒有當過獨立頁
  - 新實驗（例如 `xray-bragg`）也照樣產生轉址頁，但它們根本沒有舊網址需要相容
- **替代**：直接刪除。如果站台在 GitHub Pages，又擔心舊書籤失效，可以用一個 `404.html`（約 5 行）把 `/<id>.html` 改導到 `mechanics.html?experiment=<id>`，一個檔取代 160 個。`bungee.html` 有樣式版本，可依需要保留
- **LOC**：−160 檔（約 −180 行），連帶刪掉 #2 的 `entryOverrides` 和 `tools/check-context.cjs:15`
- **風險**：中。外部（課程平台、講義）可能直接連 `<id>.html`；用 404.html 可以完全避開這個問題

### 6. yagni：三個獨立拋體頁各自帶一份渲染器
- **位置**：`projectile.html`（27 KB）、`staircase-projectile.html`（28 KB）、`inclined-projectile.html`（26 KB）。每頁都內嵌 `vector/dot/cross/norm/updateCamera/project/polygon/segment/label/sphere/arrow/render/frame/zoom/snapshot`，和 `assets/renderer.js`、`assets/mechanics-controls.js` 功能重疊。`docs/ARCHITECTURE.md:49` 也承認共用頁的修改不會同步到這三頁
- **替代**：把三題改成 `models/projectile.js` 等共用實驗（`add('projectile', …)`），原檔名改成轉址，或交給 #5 的 404.html 處理。`tests/verify-projectile.cjs`、`verify-stairs.cjs`、`verify-incline.cjs` 改成測模型。`routes.json` 的 `legacy` 段和 `assets/library.js:7-23` 的硬編卡片也一起刪
- **LOC**：約 −80 KB 和三套 UI；新模型約 +300 行
- **風險**：高。這三頁有專屬互動，例如反彈和坡面座標，要逐項對照後才能移植。適合排進「全站重建」計畫，不適合當成順手清理

### 7. yagni：build-catalog 的 regex 依賴推論
- **位置**：`tools/build-catalog.cjs:26-56`（`definedIn`／`stateIn`／`sceneDeps`，註解自稱「寬鬆估計」）、`:69-82`（`guardedCalls`）
- **替代**：完成 #3 後，檔案清單 = `modelDependencies[id]` + `def.source` + `assets/scenes-<kind>.js` + 少數明確登記的場景間依賴（`routes.json` 的 `sceneDependencies`，預計只有個位數筆）。不必再用 regex 掃整個場景檔猜測哪些名稱跨檔引用
- **LOC**：約 −50
- **風險**：中。必須先用 `node tools/build-catalog.cjs --report` 列出目前推導出的場景間依賴，再把它們全部登記成例外，否則按需載入會漏檔。`tests/verify-loading.cjs` 會抓到漏檔

### 8. delete：已完成研究的一次性工具
- **位置**：
  - `tools/review-existing-replication.cjs`（53 行）：檔頭寫「本次人工比對紀錄。僅在初次或明確更新審查時執行」，資料已經寫進 `research/haha90-audit/implementation-plan.json`
  - `tools/build-source-audit.cjs`（21 行）、`tools/build-source-contact-sheets.cjs`（7 行）：服務 `docs/plans/INDEX.md` 標為「完成」的好好玩物理網逐項檢查
- **替代**：刪除，同時移除 `docs/routes.json:250` 的 `node tools/build-source-audit.cjs`。git 歷史裡仍然找得到
- **保留**：`check-replication.cjs`、`build-replication-tracker.cjs`、`render-replication-comparison.cjs`，因為「全站物理動畫重建」計畫仍在進行
- **LOC**：−81
- **風險**：低

### 9. shrink：`tests/verify-all.cjs` 手寫檔名清單
- **位置**：`tests/verify-all.cjs:4`，一行硬寫約 170 個檔名
- **實測**：清單剛好等於「全部 `verify-*.cjs`，扣掉 `verify-all` 和 `verify-mechanics`」。後者由 `verify-projectile` 匯入
- **替代**：
  ```js
  const files=require('node:fs').readdirSync(__dirname).filter(f=>/^verify-.*\.cjs$/.test(f)&&!['verify-all.cjs','verify-mechanics.cjs'].includes(f));
  ```
- **LOC**：−1 個 5 KB 長行，換成 1 行；新增實驗不必再改這個檔
- **風險**：低。執行順序會變成字母順序；目前各驗證檔彼此獨立（每個檔都是 spawnSync），順序不影響結果

### 10. shrink：驗證檔多餘的模型 require
- **位置**：80 個 `tests/verify-*.cjs`，共 84 處 `require('../models/<id>.js')`，例如 `tests/verify-beats.cjs:6`、`tests/verify-xray-bragg.cjs:4`
- **原因**：在 Node 環境下，`mechanics-models.js:1689-1848` 已經 require 全部模型，這些 require 實際上不做任何事
- **替代**：刪除
- **LOC**：−84
- **風險**：低

### 11. shrink：兩個靜態伺服器
- **位置**：`tools/thumb-server.cjs:9-56` 重寫了 `tools/serve.cjs:10-53` 的 MIME 表、路徑防護和 readFile 邏輯，只多一個 `POST /save-thumb`
- **替代**：把 `/save-thumb` 分支（約 18 行）併入 `serve.cjs`，再刪掉 `thumb-server.cjs`。`tools/capture-thumbs.html` 和 `docs/ARCHITECTURE.md:77` 的指令改成 `node tools/serve.cjs`
- **LOC**：約 −40
- **風險**：低。`serve.cjs` 本來就只監聽 127.0.0.1

### 12. shrink：fitCamera 的 kind 分支串
- **位置**：`assets/mechanics-app.js:481-678`，共 33 個 `if (def.kind === '…')`，用來補取景點，例如 `:617-678`
- **替代**：較新的 52 個實驗已經改用 `def.initialView`。舊題也照這個做法，在 def 上加 `frame:(p,samples)=>[[x,y,z],…]`，app 只呼叫 `def.frame?.(params, plotSamples)`
- **LOC**：淨約 −20。主要好處是 app 不再知道各題細節
- **風險**：中。取景回歸只能靠預覽圖肉眼確認（`render-previews.cjs`）

### 13. delete：experiment-loader 沒有外部呼叫者的介面
- **位置**：`assets/experiment-loader.js`
  - `files`：`:21-23` 定義、`:64` 匯出
  - `requestedId`：`:68` 匯出
  - `assumeLoaded` 的 getter／setter：`:70-75`
- **實測**：外部只用到 `has`、`isReady`、`load`（`assets/mechanics-app.js:307-309`）。`loaded` 和 `assumeLoaded` 只有同一個檔案的 `:88-90` 使用
- **替代**：測試支架那段（`:81-91`）搬進 IIFE，`assumeLoaded` 改成區域變數；匯出物件只留 `{has, isReady, load}`
- **LOC**：約 −12
- **風險**：低

### 14. shrink：重複的 clamp
- **位置**：16 個檔案在本地重寫 `clamp`，或用 `Math.min(a, Math.max(...))`，例如 `models/block-stack.js`、`models/doppler.js`、`models/ripple-tank.js`、`assets/scenes-joule-heating.js`、`assets/scenes-internal-resistance.js`。但 `mechanics-models.js:1685` 已經匯出 `helpers.clamp`
- **替代**：模型檔改用 `const {clamp}=M.helpers`
- **LOC**：約 −16
- **風險**：低。場景檔沒有 `M.helpers` 的話，可在 `assets/renderer.js` 放一個全域 clamp

### 15. shrink：STATIC 清單重複
- **位置**：`tools/build-catalog.cjs:17-18` 手寫 14 個固定載入檔，和 `mechanics.html` 的 `<script src>` 重複；`tests/verify-loading.cjs` 再交叉比對兩者
- **替代**：build-catalog 直接 `read('mechanics.html').matchAll(/<script src="([^"?]+)/g)` 取得清單（`tools/build-map-fallback.cjs:13` 已經用過同樣寫法）
- **LOC**：約 −3，同時少一個需要人工同步的地方
- **風險**：低

### 16. yagni（選擇性，屬於產品決定）：學習地圖的兩種視圖
- **位置**：`assets/course-route.js`（200 行，路線圖）、`assets/star-map.js`（965 行，星圖），由 `assets/atlas.js` 切換並記在 localStorage。兩者顯示的是同一份 `learning-map.js` 資料
- **替代**：保留學生試用時比較常用的一種
- **LOC**：約 −200 或 −965，外加 `assets/atlas.css` 對應段落和對應驗證檔
- **風險**：高。這是使用者可見的功能，必須有試用資料或使用者明確同意才刪

---

## 建議順序

1. 低風險、純刪除：#1、#8、#9、#10、#13、#14
2. 慣例化，一次完成：#2 → #3 → #7 → #15。這幾項互相牽連，一起做才能同時刪掉 `routes.json` 的大表和 regex 推論
3. 需要決定外部連結怎麼處理：#5（建議用 404.html）
4. 排進重建計畫：#6、#12、#16
