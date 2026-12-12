# Security policy

## Security notice

The public npm advisory [MAL-2026-10735](https://osv.dev/vulnerability/MAL-2026-10735) / [GHSA-hmvc-prpq-wwcr](https://github.com/advisories/GHSA-hmvc-prpq-wwcr) describes serious risks in older iSite distributions. A source review on 2026-12-12 identified legacy remote execution and configuration-transmission behavior. The remediation candidate removes the identified automatic remote execution and configuration upload paths and the privileged HTTP/WebSocket administration surfaces described below. This is a source-level remediation, not a determination that the historical advisory is resolved.

Do not install affected npm releases. Treat the current source as a remediation candidate requiring independent review and application migration testing before production deployment. Existing operators should review network exposure, configuration and credentials, restrict access and outbound connections, and rotate potentially exposed secrets where appropriate. Do not assume that a version absent from an advisory is safe.

## Reporting a vulnerability

Use [GitHub private vulnerability reporting](https://github.com/absunstar/isite/security/advisories/new) if enabled. If it is unavailable, contact the maintainer using the address in package.json and request a private channel before sharing sensitive details.

Include the exact commit or package version, affected component, expected and observed behavior, and a minimal reproduction using synthetic data. Do not post secrets, production logs, or working exploits publicly. Do not test on systems without authorization.

## Remediation and support

The GitHub default branch is the current development source; historical npm packages are not automatically updated by GitHub changes. No security support guarantee or fixed response time is currently established. Security fixes should include regression tests, an impact assessment, and a clearly identified release or commit. Advisory status must not be marked resolved until the affected behavior has been verified and the relevant distribution addressed.

## Legacy remote transport retirement

The remediation branch removes the automatic HTTP configuration upload and remote script execution, the built-in privileged WebSocket support route, and the legacy outbound support client. The public method names remain inert (`httpTrustedOnline` and `supportHandle` return false; `wsSupport` resolves to null). Ordinary application WebSocket routes remain available. Legacy licensing/support integrations depending on those transports require migration and separate acceptance testing. This does not resolve historical npm distributions or establish that all other code paths are safe.

## Legacy HTTP administration retirement (remediation branch)

The remediation branch also removes built-in HTTP storage/event/queue inspection, storage mutation/clear, request-supplied script execution and global session enumeration/save/delete routes. Server-side storage and session APIs remain. Applications requiring administrative interfaces must implement explicit authenticated and authorized operations with audit logging; do not restore executable request payloads or expose entire session lists. The subsequent remediation removes the raw current-session endpoint, built-in HTTP proxy lifecycle/listing, log inspection/mutation and arbitrary request-header collection. Translation reads remain available; the built-in bulk write endpoint denies requests with 403 by default, and missing-word lookup no longer changes server state. Application-specific translation administration requires explicit authorization; review downstream routes separately. This is a draft remediation, not a released advisory fix.

See [legacy integration migration](docs/legacy-integration-migration.md) for the offline signed entitlement and update verifiers and proposed integration contract. The verifier is opt-in and does not replace or activate existing customer licenses.

Translation writes can be enabled explicitly by trusted application code via `words.configureTranslationWrites` with authorization and persistence callbacks. The application must enforce authentication, administrator permission, tenant scope and CSRF protection. The framework accepts bounded updates to existing Ar/En fields only, does not trust client metadata, and waits for successful persistence before updating the in-memory index. See the migration guide.

The opt-in signed update verifier validates publisher signature, release audience, time window, monotonic release sequence, artifact size and digest. It does not download, install or execute updates, and is not integrated into existing production update mechanisms. Durable rollback protection and immutable artifact staging are required in the consuming application.

## TLS credential retirement and release packaging

The remediation branch removes historical shared TLS private keys and certificates from the current tree. Historical copies remain public and must never be trusted; operators must replace and, where applicable, revoke affected credentials. HTTPS now requires application-owned key and certificate paths and does not mutate the outbound global HTTPS agent. The package allowlist and dry-run checks exclude known credential and build file patterns; this is not a substitute for secret scanning or a clean release checkout. No npm publication is authorized.

## Integration defaults

The library no longer supplies an embedded Telegram bot token, public Telegram connect/disconnect/send routes, or a default external AI endpoint. Applications must provide their own bot token and explicitly configure an HTTPS `options.ai.endpoint` before invoking `site.AI`. Historical credentials must be treated as exposed and rotated if used. Existing browser-side Telegram clients require application-specific authenticated endpoints; the framework does not expose these operations by default.
