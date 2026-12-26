# fr-auto-entrepreneur 專案知識庫

> 最後壓縮日期：2026-12-26
> 本檔為 `fr-auto-entrepreneur` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，壓縮後維持 ≤ 150 行）。完整規則見 `../../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 為法國微企（Micro-Entrepreneur）提供零上傳、100% 離線可用的 URSSAF 社會保險費、ACRE 首年減免與 TVA 免徵門檻即時試算工具。

### 🏛️ 不可動憲法原則
- **Class (A) 硬地區限定**：僅適用法國（`data-region="FR"`）URSSAF 與 TVA 制度，Beta 期介面提供法文（`fr`）與英文（`en`），其餘語系回退至 `en`；公開目錄名稱齊備 18 語系。
- **明確法規免責與年度標註**：結果區與「？」說明頁必須標示計算依據年份（2026）與「僅供試算參考，非正式稅務／法律意見」免責聲明。
- **極簡零上傳隱私**：計算與設定全留本機，不依賴外部 CDN、不上傳營業額至任何伺服器或統計端點。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-26`：「Calculates URSSAF social charges by BIC/BNC category, ACRE first-year discount, and TVA exemption ceiling alerts completely offline.」（專案啟動規格）

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-26`｜2026 法國微企費率與 ACRE 改革｜2026 年 BNC 一般制度（SSI）費率調升至 **25.6%**（2025 年為 24.6%），CIPAV 維持 23.2%，BIC 銷售 12.3%，BIC 服務 21.2%；且 2026 年 7 月 1 日起新創事業之 ACRE 首年減免由 50% 調降為 **25%**（7 月前設立仍為 50%），且僅減免社會保險費（不減免 CFP 培訓費與 Versement libératoire 預扣所得稅）。TVA 免徵單一門檻改革方案已撤回，2026 仍維持 **85 000 € / 93 500 €**（銷售）與 **37 500 € / 41 250 €**（服務），微企營業額上限調高為 **203 100 € / 83 600 €**（2026–2028）。｜年度換屆時僅需更新 `app.js` 的 `RULES_2026` 常數表與說明文案。
- `2026-12-26`｜「Voir les autres applications de TaiOne ↗」連結落點｜`tools/history.mjs` 的 `fixedHTML` 與 `tools/verify.mjs` 嚴格限制 `offline.html` 僅能保留 `#feedback` 外部連結，故將公開目錄連結置於 `<!-- web:install -->` 區塊內，讓線上版與安裝版完整顯示，同時保持離線單檔 100% 通過白名單檢查。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策（為何這樣做）
- `2026-12-26`｜月／季／年申報與年化推估｜主畫面僅保留單一營業額輸入框搭配「月 / 季 / 年」切換，月報自動 ×12、季報自動 ×4 推估年化營業額對照 TVA 門檻，兼顧 80/20 極簡與即時預警。
- `2026-12-26`｜BIC Services CFP 細分收進「？」｜手工業（Artisan 0.3%）與商業（Commercial 0.1%）CFP 差異收進「？」偏好設定，避免主畫面出現低頻下拉選單。

### 踩坑與解法（防重踩）
- `2026-12-26`｜`tools/history.mjs` 嚴格掃描 `localStorage` 字樣｜`fixedHTML()` 會先剝除 `localStorage.(getItem|setItem|removeItem)(` 再檢查是否殘留 `localStorage` 字樣，故程式碼與註解中嚴禁出現 `localStorage.clear()` 或其他 `localStorage` 字串，僅能使用三種標準呼叫。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-26`｜不內建多筆發票記帳簿或線上報稅連線｜維持純靜態無後端計算器定位，避免複雜帳務與跨期資料包袱，聚焦即時費率與 TVA 預警核心情境。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
