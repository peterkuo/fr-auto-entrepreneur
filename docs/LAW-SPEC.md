# LAW-SPEC: France 2026 Micro-Entrepreneur (URSSAF Cotisations & 2026–2028 CA Ceilings) (`fr-auto-entrepreneur`)

## 1. Metadata & Effective Window
- **App Slug**: `fr-auto-entrepreneur`
- **Jurisdiction**: France (FR — URSSAF / Impots.gouv.fr)
- **Statute / Scheme**: Code de la sécurité sociale (2026–2028 Revalued Micro-Enterprise Ceilings: €203,100 Sales / €83,600 Services; 2026 URSSAF Micro-Social Rates: 12.3% BIC Sales, 21.2% BIC Services, 25.6% BNC SSI, 23.2% CIPAV; 50% ACRE Reduction)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: EUR (€); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | URSSAF (autoentrepreneur.urssaf.fr) | Seuils de chiffre d'affaires 2026–2028 (€203 100 vente / €83 600 services) & Taux de cotisations sociales 2026 (12,3 % / 21,2 % / 25,6 % BNC SSI / 23,2 % CIPAV) | https://www.autoentrepreneur.urssaf.fr/portail/accueil/sinformer-sur-le-statut/toutes-les-actualites.html |
| S2 | Service-Public.fr | Micro-entrepreneur : plafonds de chiffre d'affaires 2026 et cotisations sociales | https://www.service-public.fr/professionnels-entreprises/vosdroits/F23267 |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `activityType` | enum | `bic_vente` \| `bic_service` \| `bnc_ssi` \| `bnc_cipav` | `bnc_ssi` | Selects 2026 URSSAF rate and 2026–2028 turnover ceiling. |
| `annualRevenueEur` | number | `>= 0` | `50000` | Annual collected turnover (*chiffre d'affaires encaissé*) in EUR. |
| `hasAcre` | boolean | `true` \| `false` | `false` | ACRE new-business relief halves URSSAF social contribution rate (`× 0.50`). |

### 3.2 Core Statutory Constants (2026 URSSAF, S1, S2)
1. **2026–2028 Annual Turnover Ceilings**:
   - `bic_vente` (goods/accommodation): **`€203,100`** (up from €188,700 in 2023–2025).
   - `bic_service` / `bnc_ssi` / `bnc_cipav`: **`€83,600`** (up from €77,700 in 2023–2025).
2. **2026 URSSAF Social Rates (excl. 0.1%–0.3% CFP)**:
   - `bic_vente`: **`12.3%`** | `bic_service`: **`21.2%`** | `bnc_ssi`: **`25.6%`** (final step of 2024–2026 BNC reform) | `bnc_cipav`: **`23.2%`**.

### 3.3 Exact Calculation Algorithm
```text
ceilingEur = (activityType == 'bic_vente') ? 203100 : 83600
baseRate = { bic_vente: 0.123, bic_service: 0.212, bnc_ssi: 0.256, bnc_cipav: 0.232 }[activityType]
effectiveRate = hasAcre ? (baseRate * 0.5) : baseRate
urssafEur = round2(annualRevenueEur * effectiveRate)
netBeforeIncomeTaxEur = round2(annualRevenueEur - urssafEur)
withinCeiling = (annualRevenueEur <= ceilingEur)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (BNC SSI €50,000, no ACRE -> 25.6% = €12,800.00 URSSAF, within €83,600 ceiling)**: `activityType=bnc_ssi, annualRevenueEur=50000, hasAcre=false, urssafEur=12800, withinCeiling=true` (S1).
2. **Case 2 (BIC Services €50,000, no ACRE -> 21.2% = €10,600.00 URSSAF)**: `activityType=bic_service, annualRevenueEur=50000, hasAcre=false, urssafEur=10600` (S1).
3. **Case 3 (BIC Sales €100,000, no ACRE -> 12.3% = €12,300.00 URSSAF, within €203,100 ceiling)**: `activityType=bic_vente, annualRevenueEur=100000, hasAcre=false, urssafEur=12300, withinCeiling=true` (S1, S2).
4. **Case 4 (BNC SSI €50,000 WITH 50% ACRE -> 12.8% = €6,400.00 URSSAF)**: `activityType=bnc_ssi, annualRevenueEur=50000, hasAcre=true, urssafEur=6400` (S1).
5. **Case 5 (2026–2028 revalued service ceiling €83,600 -> €80,000 is within ceiling true; €85,000 exceeds ceiling false)**: `activityType=bnc_ssi, annualRevenueEur=80000, ceilingEur=83600, withinCeiling=true` (S1, S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified France 2026 Micro-Entrepreneur (revalued €83,600/€203,100 ceilings, 25.6% BNC SSI / 21.2% BIC / 12.3% sales rates, 50% ACRE) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T4-B4 ES-FR | `verified-enacted-in-force` | MATCH (LOW): app.js RULES_2026 (€83,600/€203,100 ceilings, 12.3%/21.2%/25.6%/23.2% rates, 50% ACRE) matches all 5 spot checks. | S1, S2 |
