# Legacy licensing, support and update migration

Status: proposed contract, not implemented or enabled. The retirement of implicit remote execution and privileged legacy HTTP routes is tracked in PR #12. Do not restore those transports as a compatibility option.

## Proposed separation

- Licensing: a locally verified, signed data-only entitlement containing a fixed schema, application/installation audience, issue and expiry times, and explicit feature identifiers. Use an application-owned trusted public key, documented key rotation and an explicit expiry/offline policy. Verify signatures and audience before acting on any field. Invalid, malformed or expired entitlements must not silently grant features.
- Updates: a separate, opt-in release metadata client with signed version and artifact digest; verify publisher identity and digest before staging. Installation should use the application's authorized update mechanism, not evaluate a response body. Require explicit rollout and rollback policy.
- Support: narrowly scoped diagnostics and administrative operations with authentication, authorization, redaction, consent where appropriate and audit logging. Do not export full configuration, credentials or session tokens. Do not execute arbitrary remote scripts.

## Compatibility gate

Existing legacy methods remain inert, but this is a deliberate behavioral change, not a replacement licensing implementation. Inventory actual issuer/client contracts, public-key distribution, offline usage and supported application versions before implementation. Test valid/expired/wrong-audience/invalid-signature entitlements and update tampering with synthetic keys and fixtures. Run application acceptance with the maintainers of SmartCode and Smart-Code before enabling the new mechanism. Existing licenses are not assumed migrated. No production credentials or customer data are needed in automated tests.

## HTTP administration

Use the existing server-side storage and session interfaces from trusted application code. Build explicit authorized endpoints only for required operations; do not recreate global session enumeration, arbitrary storage mutations or execution of request-provided code. A compatibility test must prove that ordinary routing, session management and application workflows remain functional while retired routes cannot be invoked.
