# Scoped invoice calculation and HTTP validation — 2026-12-12

Tested the published iSite source candidate `6b9bf17496cd6e5ed0f4ed1c2622b3197c8baefd` with clean locked dependencies and the original SmartCode consumer at `45b68dd86057180cadbbbe5bd41ae731aacc6a10`. Tests used synthetic data, an unprivileged Linux account, a loopback-only network namespace and disposable MongoDB. No consumer source or production settings were changed.

## Original client calculation functions

The reviewed `calculate` and `selectInvoiceType` functions were extracted from the original sales-invoice controller and evaluated with a minimal Angular scope/timer fixture and the framework's numeric conversion helper. This is a function-level test, not a browser or UI acceptance test. The fixture VAT rate was 14%; no tax-law compliance is asserted.

| Case | Expected and observed totals |
| --- | --- |
| Two units at 100, 10% item discount | Gross 200; discount 20; before VAT 180; VAT 25.2; net 205.2 |
| Two units at 100, fixed discount 10 per unit, extra discount 5% | Discount 30; before VAT 170; VAT 23.8; net 193.8 |
| Two VAT-exempt units at 100 | VAT 0; net 200 |
| Gross 200, cash discount 10, additional tax 5% of gross | VAT 28; additional tax 10; net 228 under the original calculation |

The cash payment default matched the calculated net in the first case. These cases document current business formulas rather than certify their accounting or jurisdiction-specific tax correctness.

## Original HTTP add route

The original salesInvoices module was imported with the native framework session/provider and explicit login permission check. The fixture removes default required features, provides synthetic company settings, and supplies inventory availability/batch and numbering stubs. Posting hooks are fail-fast sentinels: they must not be called in these unapproved order scenarios.

Five requests were rejected with no matching database record: unauthenticated request, empty items, insufficient cash, mismatched payment total, and installment sum mismatch. A valid unapproved cash invoice was saved exactly once with net 205.2, VAT 25.2, paid 205.2, remaining 0 and the synthetic company association. No posting hooks ran.

This is scoped validation of the original calculation functions, HTTP checks and database persistence. Server-side independent recalculation of client totals, real stock availability, approval, journal balancing, receipt posting, actual authentication and full tax compliance are not established. The application currently reads supplied totals in this route; independent server-side validation should be assessed before financial acceptance.

Reproduce with [consumer-invoice-http.js](../tests/consumer-invoice-http.js) and the pinned reviewed checkout in the same disposable environment as the other consumer integration tests. Set `ISITE_CONSUMER_QA=disposable` and provide the absolute consumer path; use a dedicated loopback MongoDB on port 27927. Never use production records or credentials.
