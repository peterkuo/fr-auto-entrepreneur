# fr-auto-entrepreneur 專案交接

## 發布與歸檔狀態

- **狀態**：**待 GH 發布員統一建倉發布**（已完成本機實作、自動化驗收、`v001 · Beta` 本機 `git commit` 與 `catalog.mjs --add` 登記，依多 App 批次產線原則不自行執行 `gh repo create` / `git push` / Pages / `publish-app.mjs --publish`）。
- **目標遠端**：`peterkuo/fr-auto-entrepreneur`（GitHub 公開儲存庫，主分支 `main`，Pages 來源 `main` 根目錄）。
- **目標正式網址**：`https://peterkuo.github.io/fr-auto-entrepreneur/`
- **地區分類與公開清單標記**：**(A) 類硬法規／硬格式地區限定 App**，**`data-region="FR"`**（France）。
- **語系規格**：依 `webapp-kit/languages.md`「(A) 類硬地區限定 App」Beta 期豁免原則，產品 UI 實作法文（`fr`）＋英文（`en`），其餘語系安全回退至 `en`；公開清單 `tools/directory-names.json` 已填齊全部 18 語系簡短名稱（含 `(FR)` 標記）。

## 目標與使用情境

- 專為法國微企（Micro-Entrepreneur / Auto-Entrepreneur）設計的離線 URSSAF 試算器：依 BIC/BNC 類別、申報週期（月／季／年）、ACRE 首年減免（2026 年 7 月起 −25%／7 月前 −50%）、Versement libératoire 預扣所得稅與 CFP 計算應繳與實拿淨額，並即時比對 2026 年 TVA 免徵門檻與微企年度上限發出警示。
- 主要裝置：全裝置通用（手機單手觸控與桌機雙欄試算皆可）。

## 檔案分工、資料保存、版本與快取機制

- `index.html`、`style.css`、`app.js`、`locales.js`：核心 UI 與純前端 2026 計算引擎（零外部 CDN）。
- `version.js`：`const RELEASE = 'v001';`（頁首純文字顯示 `v001 · Beta by TaiOne`）。
- `localStorage` 僅以 `getItem`/`setItem`/`removeItem` 存取 `fr-auto-entrepreneur.language` 與 `fr-auto-entrepreneur.state`（含 `schemaVersion: 1` 容錯與損毀 JSON 安全回退），完全相容 `tools/history.mjs` 封存隔離檢查。
- 支援 URL Hash 參數分享（`#cat=...&ca=...&p=...&acre=...&vl=...`），不經由伺服器或寫入統計參數。
- `offline.html`：由 `tools/prepare-preview.mjs` / `tools/offline.mjs` 自動打包的單檔離線版（含 MIT 授權全文與意見回饋連結白名單）。

## 正式站瀏覽統計

- `site.js` 已設定為僅在 `https://peterkuo.github.io/fr-auto-entrepreneur/`（與 `index.html`）頂層可見連線載入時向 `https://taione.goatcounter.com/count` 發送固定路徑 `/fr-auto-entrepreneur/` 與固定標題計數，排除所有 URL 參數、Hash 與離線環境。

## 施工前查核、測試與驗收結果

- 施工前查核日期：2026-12-26（已讀取 `webApp/AGENTS.md`、`webapp-kit/AGENTS.md`、`languages.md`、`publishing.md`、`docs/TASTE.md`、`docs/KNOWLEDGE.md`）。
- **已執行自動化測試（全部 PASS）**：
  - `node tools/icons.mjs`（生成原創幾何 `%` 帳本圖示 180/192/512px）
  - `node tools/prepare-preview.mjs`（準備 `v001` 並建置 `offline.html`）
  - `node --test tools/verify.mjs`（核心計算公式、2 語系與回退、18 語系目錄名、SW、離線單檔、GoatCounter 隔離、無孤兒控件）
  - `node ../webapp-kit/tools/stability-lint.mjs fr-auto-entrepreneur`（0 errors, 0 warnings）
  - `node ../webapp-kit/tools/stability-smoke.mjs fr-auto-entrepreneur`（Edge Headless CDP 5/5 gates：clean-load、corrupt-storage、desktop/mobile-portrait/mobile-landscape zero overflow、offline-mode、rapid-clicks）
- **本機清單**：已執行 `node C:\projects\webApp\webapp-kit\tools\catalog.mjs --add fr-auto-entrepreneur`。
- **實機待測項目**：GitHub Pages 上線後之 iOS Safari / Android Chrome 主畫面加入與實機觸控驗證（待 GH 發布員發布後再由正式站驗收）。

## 已知限制與下一步

- 目前為 `v001 · Beta`（僅含 `fr` + `en` 介面）；若未來要移除 `Beta` 標記轉正式版，須依規範補齊 18 語系 UI（或登記正式例外）並通過 5 角色黑盒假人驗貨（Persona QA）。
- **下一步（交由 GH 發布員）**：建立 `peterkuo/fr-auto-entrepreneur` 公開倉、推送 `main`、啟用 GitHub Pages、驗證線上 `v001` 與 `offline.html`、將 `data-region="FR"` 與 `Beta` 標籤同步登錄至 `webApps` 公開目錄。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T10:17:37.082Z
- **GitHub 儲存庫**：https://github.com/peterkuo/fr-auto-entrepreneur（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/fr-auto-entrepreneur/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs fr-auto-entrepreneur --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
