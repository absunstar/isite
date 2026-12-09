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
