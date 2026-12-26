# fr-auto-entrepreneur 專案規則

此為獨立的 GitHub Pages Web App（`peterkuo/fr-auto-entrepreneur`）。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes fr-auto-entrepreneur`，核對收件匣和適用範圍。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。

## 本專案特有需求與地區分類

- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，地區代碼 **`data-region="FR"`**（France / 法國 URSSAF 微企社會保險費與 TVA 門檻試算）。
- **語系豁免條款（Beta / 開發期）**：依 `../webapp-kit/languages.md`「(A) 類硬地區限定 App」規範，Beta 版內文 UI 僅提供法文（`fr`）與英文（`en`），其餘首選語系安全回退至 `en`；公開目錄清單 `tools/directory-names.json` 仍維持完整 18 語系（均標註 `FR`）。轉正式版前再視授權補齊 18 語系 UI 或維持登記例外。
- **法規與年度常數**：採 2026 年法國官方 URSSAF / impots.gouv.fr / service-public.gouv.fr 常數（BIC 銷售 12.3%、BIC 服務 21.2%、BNC SSI 25.6%、BNC CIPAV 23.2%；ACRE 2026 改革 −25% / −50%；TVA 免徵門檻 85 000 € / 93 500 € 與 37 500 € / 41 250 €；微企 2026–2028 上限 203 100 € / 83 600 €），並於主結果區與「？」明確標示僅供參考免責聲明。
- **版本標記**：首版為 `v001 · Beta`（`version.js` 為 `v001`，頁首純文字顯示 `v001 · Beta by TaiOne`）。
- **測試與預覽指令**：
  - `node tools/prepare-preview.mjs`
  - `node --test tools/verify.mjs`
  - `node ../webapp-kit/tools/stability-lint.mjs fr-auto-entrepreneur`
  - `node ../webapp-kit/tools/stability-smoke.mjs fr-auto-entrepreneur`
