# Legacy licensing, support and update migration

Status: offline entitlement and signed update verifiers implemented in the remediation branch; issuer, rollout, downloader/installer and production integration are not implemented or enabled. The retirement of implicit remote execution and privileged legacy HTTP routes is tracked in PR #12. Do not restore those transports as a compatibility option.

## Proposed separation

- Licensing: a locally verified, signed data-only entitlement containing a fixed schema, application/installation audience, issue and expiry times, and explicit feature identifiers. Use an application-owned trusted public key, documented key rotation and an explicit expiry/offline policy. Verify signatures and audience before acting on any field. Invalid, malformed or expired entitlements must not silently grant features.
- Updates: a separate, opt-in release metadata client with signed version and artifact digest; verify publisher identity and digest before staging. Installation should use the application's authorized update mechanism, not evaluate a response body. Require explicit rollout and rollback policy.
- Support: narrowly scoped diagnostics and administrative operations with authentication, authorization, redaction, consent where appropriate and audit logging. Do not export full configuration, credentials or session tokens. Do not execute arbitrary remote scripts.

## Compatibility gate

Existing legacy methods remain inert, but this is a deliberate behavioral change, not a replacement licensing implementation. Inventory actual issuer/client contracts, public-key distribution, offline usage and supported application versions before integration. Both entitlement and update verifiers have synthetic-key regression coverage. Run application acceptance with the maintainers of SmartCode and Smart-Code before enabling the new mechanism. Existing licenses are not assumed migrated. No production credentials or customer data are needed in automated tests.

## HTTP administration

Use the existing server-side storage and session interfaces from trusted application code. Build explicit authorized endpoints only for required operations; do not recreate global session enumeration, arbitrary storage mutations or execution of request-provided code. A compatibility test must prove that ordinary routing, session management and application workflows remain functional while retired routes cannot be invoked.

## Offline entitlement verifier

Trusted application code can import `verifyEntitlement` from `lib/entitlement.js`. The verifier accepts an Ed25519 public KeyObject or SPKI public PEM, an expected application and installation identifier, and optionally a trusted integer Unix timestamp in seconds (the default is the local clock). It returns `{ ok: true, claims }` only for a valid signature, exact audience and current validity period; otherwise it returns `{ ok: false, reason }` with no claims. Verified claims and feature lists are frozen.

The token consists of `isite-entitlement-v1`, a canonical unpadded base64url JSON payload, and a base64url Ed25519 signature, separated by dots. Sign the ASCII prefix and payload including their separator. The payload must contain exactly these keys in this order: `application`, `entitlementId`, `expiresAt`, `features`, `installation`, `issuedAt`. Time values are integer Unix seconds. Identifiers are bounded ASCII strings; features are explicit unique identifiers, with no wildcard support. No untrusted key, script, URL or extra claim is accepted. Keep the signing key exclusively in the issuer. The verifier does not fetch keys, execute code, install updates, revoke previously issued entitlements, or enforce feature permissions on its own.

The application must supply the trusted key and audience independently of the token and request, check `ok` before using claims, and enforce specific feature identifiers. Key rotation, revocation, clock rollback protection, issuer policy and migration from legacy licenses require separate application-level design. This is not a drop-in production licensing system. Run `node tests/entitlement.js` for synthetic-key regression checks.

## Opt-in translation write compatibility

The legacy `/x-api/words/save` path stays disabled by default. An application may call `site.words.configureTranslationWrites({ authorize, persist })` from trusted server-side code. `authorize(req)` must resolve to exactly true only after authentication, explicit translation-management authorization, tenant scoping and CSRF checks. Never use a constant-true policy or an untrusted request header as proof of identity. `persist(changes)` must durably apply the complete batch within the authorized scope (atomically or with rollback) and resolve to exactly true only on success. It receives immutable patches for existing word names and changed `Ar`/`En` strings only. Client IDs, host lists and other metadata are not copied. Applications must coordinate concurrent internal writes and escape translations for their output context; the plain-text restrictions are not a general-purpose sanitizer. The legacy read-only editor remains read-only; downstream editors using the existing save route require application policy configuration. Configure `null` to deny future writes. An already-authorized in-flight persistence operation is not canceled. No automatic migration or default database writer is supplied.

Run `node tests/translation-write-policy.js` for a loopback HTTP regression using synthetic authorization and persistence callbacks. This does not validate a real application's permission or database policy.

## Signed update verifier

Trusted application code may import `verifyUpdate(token, artifact, policy)` from `lib/signed-update.js`. The verifier accepts an ordinary non-shared Buffer containing the complete candidate artifact. It checks an Ed25519 signature under an application-owned public key, the exact application/channel/platform, validity timestamps, a strictly increasing release sequence, a trusted byte limit, and the exact SHA-256 digest and length. No URL or script is accepted in the manifest. Success returns a frozen manifest; failure returns a reason without claims.

The token format is `isite-update-v1.<payload>.<signature>` with canonical unpadded base64url encoding. Sign the ASCII prefix and payload including the separator. The JSON payload keys must appear in the following order: `application`, `artifactSha256`, `artifactSize`, `channel`, `expiresAt`, `issuedAt`, `platform`, `sequence`, `version`. Timestamps use integer Unix seconds, sequence and artifact size are safe integers, and the digest is lowercase SHA-256 hex. The policy must provide `publicKey`, `application`, `channel`, `platform`, `currentSequence`, `maxArtifactBytes` and optionally a trusted `now`. Version text is descriptive; ordering is determined only by the sequence. The signing key stays with the authorized publisher.

The application must independently pin the trust anchor, maintain a durable rollback-resistant sequence floor per audience and trusted time, enforce a download size limit before allocating the Buffer, and reverify the exact immutable staged bytes immediately before installation. This verifier does not make the input Buffer immutable, persist the sequence, fetch files, protect a compromised local host, unpack archives, install software, or execute code. A separately authorized installer must validate archive paths, apply rollout policy and manage recovery. Key rotation, revocation and release signing procedures remain application responsibilities. Do not use the token as a substitute for permission to install.

Run `node tests/signed-update.js` for synthetic-key, tampering, audience, expiry, sequence and size regression checks. No real releases or production keys are used.

## HTTPS migration

Set `https.enabled`, `https.key` and `https.cert` using explicit paths to application-owned TLS material outside the source tree. Missing or invalid credentials fail before listening; HTTP-only applications do not need certificate files. Replace any use of historical bundled keys and certificates; deleting them from the current tree does not remove historical copies or revoke certificates.

## External integrations

`site.telegramInit` requires an explicit application-owned token. The legacy Telegram HTTP routes are retired; use the server-side bot helpers behind application-defined authentication and authorization. Browser helpers using those old routes require migration. The legacy `site.AI(text)` helper requires an explicit HTTPS `options.ai.endpoint` from trusted application configuration; it no longer sends prompts to a default service. Review data handling before enabling it.
