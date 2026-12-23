# New Syrian pound

All current prices, financial records and totals use `SYP`, denominated in the **new Syrian pound**, with up to two fractional digits. `src/config/currency.ts` supplies the shared code, explicit Arabic/English labels, rounding and formatting.

The conversion reference is QNB Syria's [foreign-exchange bulletin 239/2026, dated 21 December 2026](https://www.qnb.com/sites/qnb/qnbsyria/document/en/QNBS-FX-21-12-2026), verified on 22 December 2026. We use the midpoint of each published minimum/maximum:

| Source | Published range in new SYP | Applied midpoint |
| --- | ---: | ---: |
| USD | 134.00–135.00 | 134.50 |
| SAR | 35.67–36.03 | 35.85 |

This is a fixed, dated conversion of existing prices. It makes no network requests and does not change prices automatically when exchange rates move. New prices entered in administration are already new SYP.

Original public/template/wizard seed amounts were SAR; original administration customers, orders, payments, packages, fixed discounts and report series were USD. The seed code retains those source amounts for auditability and converts them once when constructing the current data. Percent discounts, guest counts and other nonmonetary values are preserved.

Zustand persistence version 1 migrates existing administration data and invitation drafts, preserving identifiers, event details and selected features. The `SYP_NEW_2026` marker prevents repeated conversion. Existing records already marked `SYP` retain their numerical amounts as new SYP; the migration does not guess whether an unlabelled amount represents old Syrian pounds. The separate old/new Syrian banknote redenomination is [100 old pounds to 1 new pound](https://sana.sy/economy/2366257/), and is not the USD/SAR conversion rate.

Currency controls in administration display the fixed site currency. Monetary CSV exports include `SYP`. Price filters keep their existing URL keys, with both displayed thresholds and comparisons converted to new SYP. Calculation totals sum rounded line items in minor units.

Run `npm run test:currency`, `npm run build:web` and `npm run lint` after changing currency logic. Keep the migration's reference rates frozen for records that have not yet been migrated; a future price revision must use a separate reference/version.
