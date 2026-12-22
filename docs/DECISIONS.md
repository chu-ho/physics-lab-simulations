# 決策紀錄

記錄會影響後續工作的取捨，避免換了 session 或工具後重新爭論同一件事。每筆一列：決定、理由、何時重新考慮。推翻舊決定時保留原列，標「已取代」並連到新列。

**何時要記**：難以回頭、會限制之後的做法，或刻意不做某件看似合理的事。一般修正寫在 PR 即可。

| # | 決定 | 理由 | 何時重新考慮 | 依據 |
|---|---|---|---|---|
| 1 | 執行時零相依，不用框架、CDN 或打包工具 | 可離線、可直接開啟檔案，不受套件更新影響 | 需要的功能無法合理自製 | [UI 計畫 5.7](plans/2026-11-21-ui-research.md) |
| 2 | 共用頁用依序載入的傳統 script，不用 ES modules | 直接開啟本機檔案時仍能執行 | 放棄 `file:` 使用方式 | [架構](ARCHITECTURE.md) |
| 3 | 實驗檔按需載入，目錄由 `tools/build-catalog.cjs` 產生 | 每頁約 14–19 個 script，原本約 240 個 | — | [架構：按需載入](ARCHITECTURE.md) |
| 4 | 圖表預設隱藏且在 3D 視窗下方，不預設顯示位置向量 | 使用者偏好 | 使用者改變偏好 | [AGENTS.md](../AGENTS.md) |
| 5 | 三個獨立拋體頁保留自己的渲染器 | 合併風險高，收益小 | 需要同時修改這三頁的共用行為 | [過度工程盤點 #6](reviews/2026-12-10-ponytail-audit.md) |
| 6 | 不抽出驗證檔的共用樣板 | 寫法與容差差異大，完全同型的只有 15 個 | 要全面改寫驗證檔 | [PR 35](https://github.com/chu-ho/physics-lab-simulations/pull/35) |
| 7 | 共用 js／css 的 `?v=` 由工具依內容雜湊產生 | 手動版本號會漏改，新舊檔可能混用 | — | `tools/build-catalog.cjs` |
| 8 | GitHub Pages 由 Actions 發布，`verify` 與 `browser` 通過後才上線，且只含網站檔案 | 原本 main 一更新就整包公開，不等測試 | — | `.github/workflows/verify.yml`、`tools/build-site.cjs` |
| 9 | 原站截圖與頁面文字移出 repo，只留題目名稱與連結 | 原站授權無法確認 | 取得原站書面同意 | `research/haha90-audit/` |
| 10 | 程式採 MIT，教材採 CC BY 4.0 | 讓其他老師可以使用與改作，並標示來源 | 已取得者的授權不可撤回，只能改變之後的版本 | [教材授權](../LICENSE-CONTENT.md) |
| 11 | 頁面檔名、實驗 id 與參數 id 公開後不改名 | 已分享的連結由它們組成 | 有替代的轉址機制 | `tests/public-api.json` |
