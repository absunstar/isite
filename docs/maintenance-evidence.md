# Maintenance and ecosystem evidence

Updated 2026-12-12. This record distinguishes public source evidence, verified tests, and planned work. It is not a claim of independent adoption, production certification, or external program endorsement.

## Public downstream projects

iSite is a modular Node.js framework with long-lived consumers maintained in the same ecosystem. Two important public repositories use it:

| Consumer | Manifest at reviewed revision | Examples of application areas |
| --- | --- | --- |
| [SmartCode](https://github.com/absunstar/smartcode) | [45b68dd / package.json](https://github.com/absunstar/smartcode/blob/45b68dd86057180cadbbbe5bd41ae731aacc6a10/package.json), iSite ^2023.1.10 | HMIS, accounting, inventory, HR, reporting, restaurant |
| [Smart-Code](https://github.com/absunstar/smart-code) | [5c14e5f / package.json](https://github.com/absunstar/smart-code/blob/5c14e5f5e9baa5751c398c60940747ae7f5ec238/package.json), iSite ^2022.9.17 | ERP, POS, CMS, commerce, education, medical and pharmacy applications |

A static usage scan at these revisions examined 358 and 1,021 source files respectively, with no reported read errors. These are source-file counts, not user counts, deployed installations, or independent adopters. The consumer manifests and application code are public; the current maintenance effort focuses on preserving their actual API contracts.

## Maintenance evidence

- [PR #11](https://github.com/absunstar/isite/pull/11), merged: license metadata, contribution guidance and security disclosure.
- [PR #12](https://github.com/absunstar/isite/pull/12), merged: source-level remediation candidate `2026.12.12-rc.1`. Identified implicit remote execution and configuration upload, privileged HTTP/WebSocket administration and bundled TLS credentials were retired. See [remediation notes](security-remediation-2026-12-12.md). Legacy licensing/support migration and broader integration verification remain open.
- [Consumer integration test](https://github.com/absunstar/isite/blob/bb90ea434b90a8de1513ff6d2e5e68853f31cb72/tests/consumer-integration.js): tested six original consumer application modules against disposable MongoDB with no external network access, under an unprivileged account.

At the tested remediation revisions, 87 unit tests passed; mail API contracts, both service-bundle synchronization tests, and targeted startup/HTTP checks passed. Seventeen historical API manifests (v14–v32) passed after correcting known missing-dependency observations in the test harness; the final comparison reported no missing APIs, type changes, or broken aliases. The six consumer modules passed collection CRUD; four additionally passed their original callbacks and HTTP view requests, and two passed unauthenticated HTTP write rejection checks. This is targeted coverage, not full ERP/POS/HMIS acceptance.

## Security and dependency status

The [security policy](../SECURITY.md) remains authoritative. Historical npm releases are affected by [MAL-2026-10735](https://osv.dev/vulnerability/MAL-2026-10735); the merged source candidate is not a new npm release or a closure of the advisory. An initial lockfile-only npm audit on 2026-12-12 reported four moderate findings in the Cheerio selector dependency chain. A subsequent candidate with a tested css-what 8.1.0 override reported zero dependency findings; the major transitive override requires ongoing compatibility review. These are point-in-time dependency results, not proof that source or package is safe. [GitHub Actions run 48992901688](https://github.com/absunstar/isite/actions/runs/48992901688) passed for the preceding TLS/package remediation revision; the source candidate also has a documented migration gate.

## Maintenance roadmap

1. Independently review the merged source remediation and complete migration for legacy licensing, support, translation writes and TLS configuration.
2. Expand reproducible tests for the public downstream projects, including authenticated application workflows and database isolation.
3. Maintain the new least-privilege continuous verification, lockfile reproducibility, dependency review and documented release gate.
4. Improve contributor onboarding, issue triage, API documentation and review of generated bundles.
5. Use code-review and security-analysis tools to reduce maintainer workload, prioritizing testable fixes over cosmetic changes.

No npm release or production deployment is implied by this record. See the linked PRs for current review status.
