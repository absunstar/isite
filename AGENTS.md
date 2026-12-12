# iSite maintenance instructions

- Treat SECURITY.md as required reading. The current source contains documented remediation; independent review and historical advisory reassessment remain pending. Do not execute the current package in a privileged environment, expose a test service publicly, contact real external services or provide production credentials.
- Preserve legacy public APIs and prefer additive changes where safe. Security corrections must eliminate the underlying vulnerability; document any migration requirements.
- Inspect package.json for actual commands. Use `npm run check`, `npm test` and relevant targeted regression and compatibility suites only in isolated, reviewed environments. Never report unexecuted tests as passing.
- Keep source and generated startup/service bundles synchronized using the corresponding scripts. Validate the full/no-Mongo variants when relevant.
- Keep changes focused; do not alter published version numbers, release tags or npm distributions without explicit release authorization.
- Never suppress security alerts or fabricate adoption, benchmark, download, contributor or test metrics.
- In review summaries identify the exact changes, test outcomes and outstanding risks.
