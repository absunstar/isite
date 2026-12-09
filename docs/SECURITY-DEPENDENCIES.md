# Security dependency update — 2026-12-09

This update pins MongoDB driver 7.10.0 and Nodemailer 10.6.5. The licensing, Eval, WebSocket and update protocols are unchanged.

## Runtime compatibility

- The MongoDB driver requires Node.js >= 20.19.0; Nodemailer requires Node.js >= 20.0.0. Test the application's Node.js version and database server before adopting the update.
- Tested with Node.js 24.19.0 and a temporary MongoDB 8.0.28 database in an isolated network namespace. Legacy iSite insert, find, update and delete callbacks passed.
- The MongoDB driver reports that the existing `timeoutMS` option is deprecated and has no effect. Other existing timeout settings were not changed; application-level timeout behavior needs separate verification.
- Legacy `sendSmptMail` passed with a real Nodemailer transport and a local SMTP test recipient. The production SMTP configuration and live customer databases were not tested.
- The 87 core tests, mail API and log-redaction tests, static checks and generated service bundle checks passed.

## Dependency audit

The production lockfile audit decreased from 22 affected packages before the first security update to 16 after this update: 2 critical, 0 high and 14 moderate. The remaining critical findings are in the legacy request/form-data dependency chain. Do not use forced dependency downgrades or replacements without checking callers.

This is a library update only; existing customer deployments have not been changed.

## Legacy Telegram dependency compatibility

The third security batch retains node-telegram-bot-api 0.67.0 and its existing constructor, event and message API. The 2.5.0 release was evaluated but is a redesign, not a drop-in update. It was not merged.

Root npm overrides select form-data 2.5.6 and qs 6.17.1 for the legacy request dependency. The repository audit now reports 15 moderate affected packages, zero critical and zero high. The request package still has a moderate SSRF advisory and remains deprecated. It has not been replaced. The override is honored by npm when iSite is the root project. Applications installing iSite as a dependency must verify their own lockfile and apply equivalent compatible root overrides where necessary; a library package's overrides alone do not propagate to consumers.

An isolated loopback HTTP test passed multipart upload, nested form serialization, Telegram message dispatch and the existing iSite bot-manager callback. No live Telegram credentials or services were used. The 87 core tests and mail and static checks also passed.

## Image conversion security update

The fourth security batch pins webp-converter 3.0.1. Its implementation invokes the bundled image tools using execFile with an argument array. The existing cwebp, dwebp, grant_permission and other legacy exported method names remain present. A temporary image conversion and reverse conversion using the bundled Linux binaries succeeded, including paths containing spaces. The 87 core tests, mail and static checks passed in an isolated network namespace. Other platforms and conversion functions were not tested.

Archiver 8.0.0 was evaluated but not adopted: its module exports classes instead of the existing callable CommonJS API and did not reduce the remaining audit count beyond the WebP update. The production lockfile audit now reports 14 moderate affected packages, zero high and zero critical. This is not a claim that the bundled native binaries or all application paths are free of vulnerabilities.

## HTTP private-file and CORS policy

HTTP file responses reject .env, .env.* and temp-mail-keys.local.json paths (including resolved symlinks), while internal filesystem access remains unchanged. Direct requests for these names are rejected before dispatch; ordinary file downloads, render routes and existing HTTP helpers remain available. Applications that manually read a secret and send its contents, or serve files outside iSite (e.g. Nginx), still require separate protection.

By default public cross-origin requests without browser credentials retain wildcard access. Credentialed cross-origin requests require an explicit exact trusted origin:

```js
cors: {
  origins: ['https://app.example.com'],
  public: true,
  credentials: true
}
```

Set public:false for allowlist-only responses, enabled:false to disable framework CORS, or credentials:false to disable cross-origin credentials for trusted origins. Optional methods and headers arrays restrict the preflight policy. Existing cross-origin cookie integrations must configure their trusted origin before adopting this release. Same-origin and server-to-server requests do not depend on CORS. CORS is not authentication or CSRF protection.

The framework no longer reflects arbitrary Origin/Referer values together with credential permission; shared HTTP cache replay skips stored CORS permission headers and merges Vary. Existing routes may explicitly set response headers. The HTTP regression test covers private paths, symlinks, static aliases, download/render/json helpers, public and trusted origins and preflight. Existing HTTP download, Range, ETag, request telemetry, core and generated bundle checks passed in isolated local tests. Customer cross-origin integrations have not yet been tested.

## Legacy HTTP request dependency consolidation

The sixth batch keeps node-telegram-bot-api 0.67.0 while replacing the deprecated request 2.88.2 peer dependency of request-promise-core with the npm alias @cypress/request 4.0.1 and updating the direct @cypress/request transitive dependency to that same release. The earlier request-only form-data and qs overrides are no longer needed because the new dependency tree removes the deprecated request implementation and its affected legacy dependencies.

The production lockfile audit reports six moderate affected packages (archiver, archiver-utils, glob, mv, rimraf, zip-stream), zero critical and zero high. Real loopback HTTP tests passed for both resolved request module names: multipart, nested form serialization, redirects and cookie jars. The existing iSite Telegram bot constructor, message callback, sendMessage and bot-manager caching passed against a local test server. The 87 core tests, email tests, HTTP security test and static checks passed. No live Telegram traffic was sent.

These are root npm overrides, not a guarantee that projects consuming iSite as a dependency inherit the same dependency resolution. Review and update each consuming project's root overrides and lockfile before deploying. The licensing and remote-update modules are unchanged.

## Archive dependency update

The seventh batch pins archiver 7.0.1, retaining the callable CommonJS API and create/registerFormat/isRegisteredFormat methods. Archiver 8 was not adopted because it changes that API. The new archiver resolves archiver-utils 5.0.2 and zip-stream 6.0.1; the root override archiver-utils.glob selects 14.0.6. Real ZIP and TAR creation, glob-based file inclusion, exclusion of unrelated files, and extraction/content checks passed. The existing mv callback and the 87 core tests, mail tests, HTTP security test and static checks passed.

The production lockfile audit now reports three moderate affected packages (mv, rimraf and the nested legacy glob 6.0.4), zero high and zero critical. The remaining chain requires separate compatibility work; do not replace the callback-based rimraf with its newer incompatible interface blindly. The root npm override must also be evaluated in consuming applications. Licensing and remote-update modules are unchanged.

## File move dependency removal

The eighth batch retains the public lazy site.mv(source, destination, [options], callback) API using a local MIT-licensed adaptation of node-mv 2.1.1 (upstream copyright and license included). The legacy rimraf dependency is replaced by literal-path Node.js fs.rm with retries; mkdirp and ncp are retained at their existing resolved versions. Cross-device copying now identifies directories before opening file streams, avoiding a race with EISDIR when a destination directory already exists.

Tests cover same-device and actual cross-device file and directory moves, existing destination handling, mkdirp, clobber, callback behavior, and literal bracketed paths. All passed on Linux; Windows and all edge cases have not been tested. The 87 core tests and HTTP security test passed. Historical framework compatibility still reports the same 17 getter-error-to-value type differences on the previous committed baseline and on the candidate; no missing site properties were reported. No compatibility baseline was altered.

The root production npm audit reports zero affected packages at the time of this check. This does not establish that application code, native binaries, production deployments or consuming applications are vulnerability-free. The licensing and remote-update implementation remains unchanged.
