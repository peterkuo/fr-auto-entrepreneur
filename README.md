# URSSAF Micro Calc (FR)

An offline French micro-entrepreneur (auto-entrepreneur) URSSAF social charges, ACRE first-year discount, and TVA exemption ceiling calculator for iPhone, iPad, Android phones and tablets, and desktop browsers.

> **Scope & Disclaimer:** Designed specifically for **France (`FR`)** 2026 URSSAF / impots.gouv.fr rules. Estimates are indicative only and do not constitute official tax or legal advice. Always verify your official declaration on `autoentrepreneur.urssaf.fr`.

## Features (v001 · Beta)

- **BIC / BNC 2026 rates:** BIC Vente (`12.3%`), BIC Services (`21.2%`), BNC SSI (`25.6%`, 2026 rate), BNC CIPAV (`23.2%`), plus CFP (`0.1%`–`0.3%`) and optional Versement libératoire IR (`1.0%` / `1.7%` / `2.2%`).
- **ACRE Year-1 discount:** Supports both 2026 regimes — `−25%` (start date on/after 1 July 2026) and `−50%` (start date before 1 July 2026), applied strictly to social charges.
- **TVA & Micro ceiling alerts:** Annualizes monthly/quarterly turnover or evaluates annual turnover directly against the 2026 TVA franchise thresholds (`€85,000 / €93,500` sales; `€37,500 / €41,250` services) and 2026–2028 micro regime caps (`€203,100` / `€83,600`).
- **100% offline & private:** Zero external runtime dependencies, zero server uploads, shareable URL hash configuration, and downloadable single-file `offline.html`.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML** to save a standalone copy.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
