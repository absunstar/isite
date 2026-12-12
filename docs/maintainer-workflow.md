# Maintaining iSite

This page summarizes the actual maintenance workload and the next priorities for the public framework. It is intended for contributors and reviewers; it does not claim sponsorship, independent certification or external program acceptance.

## Project scope

iSite is an MIT-licensed modular Node.js framework with long-lived APIs for routing, MongoDB, multilingual application interfaces and server-side services. Its first-party public downstream projects are [SmartCode](https://github.com/absunstar/smartcode) and [Smart-Code](https://github.com/absunstar/smart-code). Maintaining compatibility across these application families requires reviewing framework changes, synchronizing generated service bundles and validating dependency updates. See [pinned downstream evidence](maintenance-evidence.md). Independent adoption is not established by those repositories.

## Current public maintenance evidence

- [Merged security remediation](https://github.com/absunstar/isite/pull/12) and [source-only prerelease](https://github.com/absunstar/isite/releases/tag/v2026.12.12-rc.1).
- [Isolated verification](https://github.com/absunstar/isite/actions/workflows/verify.yml), [CodeQL](https://github.com/absunstar/isite/actions/workflows/codeql.yml), and weekly dependency update configuration.
- [Independent review request](https://github.com/absunstar/isite/issues/16), [security policy](../SECURITY.md), and [migration documentation](legacy-integration-migration.md). Historical npm advisory MAL-2026-10735 remains applicable to affected distributions; no advisory closure or independent review result has been established.
- [Developer documentation](https://absunstar.github.io/isite/) and [local example](../examples/README.md).

## Maintenance priorities

1. Review and remediate security findings, including remaining dependency risks and source-level behavior; validate the fixes rather than suppress warnings.
2. Triage reproducible issues and review pull requests for regressions, API compatibility, and generated-bundle synchronization.
3. Keep release notes, migration guidance, source versions and test evidence aligned. Require independent review and appropriate application migration before stable production adoption.
4. Improve contributor onboarding and reduce repetitive maintenance work with automated checks, documentation and reviewed code changes.

Coding assistants can help with issue triage, pull request analysis, test generation, dependency review and release preparation. Maintainers remain responsible for decisions, validation and the accuracy of public claims. Any external tooling must use appropriate permissions, avoid production credentials and respect the security reporting process.

For contribution instructions, see [CONTRIBUTING.md](../CONTRIBUTING.md) and [AGENTS.md](../AGENTS.md).
