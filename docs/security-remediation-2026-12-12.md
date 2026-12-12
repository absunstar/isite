# Security remediation candidate — 2026-12-12

Source-only prerelease `2026.12.12-rc.1` (GitHub). This is not a new npm publication, an independent security certification, or a closure of [MAL-2026-10735](https://osv.dev/vulnerability/MAL-2026-10735). Historical versions remain affected as described by the advisory.

## Changes

- Retire the identified implicit remote execution, configuration upload, privileged WebSocket support and 18 administrative HTTP routes. Retain ordinary WebSocket and server-side APIs.
- Remove shared TLS credentials from the candidate tree, require explicitly configured application-owned certificates, and protect package contents with an allowlist and regression checks. Historical keys must be treated as public and replaced or revoked if used.
- Restrict translation writes to an explicit application-owned authorization and persistence policy; deny by default.
- Add opt-in offline Ed25519 entitlement and signed update verification. These verifiers are not a deployed licensing service or automatic installer.
- Lock the patched CSS selector parser; the major transitive override requires continued compatibility review.

## Reproducible evidence

The preceding candidate at `6942d95416c6c8278bb023af0b8cc7170cff4764` passed [GitHub Actions](https://github.com/absunstar/isite/actions/runs/48992901688). Isolated server verification passed 25 npm script suites, 87 unit checks, 23 entitlement checks, 28 signed update checks, 10 selector checks, retired-route/translation regressions, verified HTTPS and package-content checks. Earlier candidate integration tests covered six selected modules from SmartCode and Smart-Code using disposable MongoDB. This is limited module-level evidence, not full ERP/POS/HMIS acceptance or independent adoption evidence.

## Before production deployment

Read [SECURITY.md](../SECURITY.md) and the [migration guide](legacy-integration-migration.md). Replace historical certificates, migrate licensing and translation administration, validate the application's permissions and complete downstream acceptance. Do not restore implicit remote execution. No production deployment or npm publication is part of this remediation. Independent review and advisory reassessment remain pending.
