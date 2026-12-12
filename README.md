# iSite

**A modular Node.js framework for building business applications, multilingual web interfaces and data-driven services.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![Isolated verification](https://github.com/absunstar/isite/actions/workflows/verify.yml/badge.svg?branch=master)](https://github.com/absunstar/isite/actions/workflows/verify.yml)

[Documentation website](https://absunstar.github.io/isite/) · [API map](docs/api-map.json) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Issues](https://github.com/absunstar/isite/issues)

**Current GitHub source candidate:** `2026.12.12-rc.1` — [release notes and verification scope](docs/security-remediation-2026-12-12.md).

> **Security and migration notice:** Historical npm distributions are affected by [MAL-2026-10735](https://osv.dev/vulnerability/MAL-2026-10735). The current source incorporates [PR #12](https://github.com/absunstar/isite/pull/12), which retires identified unsafe remote-execution and configuration-upload paths, privileged administration endpoints and shared TLS credentials. This source candidate is not an independently certified fix or a new npm release. Do not install affected npm versions. Complete independent review and application migration before production deployment. See [SECURITY.md](SECURITY.md) and the [migration guide](docs/legacy-integration-migration.md).

## Why iSite?

iSite combines a server framework, modular application loading, server-side rendering and MongoDB data access in one library. Its central maintenance goal is to preserve long-lived application APIs while improving reliability, performance and security.

| Capability | Overview |
| --- | --- |
| HTTP routing | Indexed exact routes, dynamic parameters, wildcards and legacy route aliases |
| Modular applications | Import application modules, serve assets and compose server-rendered pages |
| MongoDB | Collection helpers, callback and Promise APIs, parallel reads, batch operations and streaming |
| Multilingual interfaces | Translation dictionaries, server-side HTML parsing and language support |
| Sessions and permissions | Session management and application-defined authorization |
| WebSockets | Ordinary application routes and client management |
| Performance | Caching, request coalescing, bounded concurrency, compression and streaming downloads |
| Reliability | Timeouts, retries, circuit breakers, telemetry, health diagnostics and scheduling |
| Security remediation | Explicit TLS configuration, opt-in translation writes, signed entitlement and update verification |

## Real-world ecosystem

Two public downstream repositories maintained in the same ecosystem demonstrate the framework's long-standing application use:

| Project | Application areas |
| --- | --- |
| [SmartCode](https://github.com/absunstar/smartcode) | Hospital management, accounting, inventory, HR, reporting and restaurants |
| [Smart-Code](https://github.com/absunstar/smart-code) | ERP, POS, commerce, CMS, education, medical and pharmacy applications |

The maintenance team also uses iSite within the Social Browser ecosystem. These are first-party downstream projects, not claims of independent adoption or user counts. [Maintenance and ecosystem evidence](docs/maintenance-evidence.md) provides pinned dependency manifests, source scans and integration-test scope.

## A minimal routing example

For illustration, the following example uses a reviewed local source checkout in an isolated development environment. It binds an HTTP test server to loopback, disables MongoDB and sessions for this demonstration, and does not use production credentials. It is not a public deployment configuration.

```js
const http = require('node:http');
const createSite = require('./index.js');

const site = createSite({
  name: 'isite-demo',
  apps: false,
  stdin: false,
  mongodb: { enabled: false },
  session: { enabled: false, save: false, storage: 'file' },
  https: { enabled: false }
});

site.get({ name: '/hello', public: true }, (req, res) => {
  res.json({ message: 'Hello from iSite' });
});

http.createServer(site.routing.handleServer)
  .listen(8080, '127.0.0.1');
```

The framework also provides the `site.onGET`, `site.onPOST`, `site.get` and `site.post` route APIs and collection methods such as `site.connectCollection`, `findManyAsync` and `findManyFast`. Applications using databases, sessions, uploads or administrative routes must configure their own authentication, authorization, validation and deployment controls.

A runnable, loopback-only example is available in [examples/](examples/README.md).

## Testing and compatibility

The merged remediation candidate passed the [isolated GitHub Actions workflow](https://github.com/absunstar/isite/actions/runs/48994114181); the following documentation-only revision also [passed CI](https://github.com/absunstar/isite/actions/runs/48994230323).

| Verified scope | Result |
| --- | --- |
| Selected npm script suites | 25/25 passed |
| Unit tests | 87/87 passed |
| Historical framework API manifests | 17 passed |
| Offline entitlement checks | 23/23 passed |
| Signed update checks | 28/28 passed |
| CSS selector compatibility | 10/10 passed |
| Retired administrative HTTP routes | 18 rejected |
| HTTPS and package-content regressions | Passed |
| Selected downstream application modules | 12/12 passed scoped tests in disposable MongoDB |

These are results from specific reviewed revisions, not a claim of full test coverage, independent security certification or complete ERP/POS/HMIS acceptance. The CI workflow uses locked dependencies, disables dependency lifecycle scripts, and runs framework tests as an unprivileged user in an isolated network namespace.

For local verification, follow [CONTRIBUTING.md](CONTRIBUTING.md) and the [CI workflow](.github/workflows/verify.yml). Do not run historical package versions, tests with production credentials, or unreviewed code in a privileged environment.

## Security and compatibility roadmap

The December 2026 remediation is now on the default branch. It includes removal of identified implicit remote execution and privileged HTTP/WebSocket administration, explicit application-owned TLS certificates, guarded translation writes and offline signed-data verification.

Remaining priorities are independent security review, broader downstream acceptance, application-level licensing and update integration, migration of existing HTTPS and translation administration, and reassessment of historical advisories. Historical exposed credentials must be replaced or revoked wherever used. The signed verifiers do not issue licenses, download updates, install software or execute code.

Read the [security remediation notes](docs/security-remediation-2026-12-12.md), [migration guide](docs/legacy-integration-migration.md) and [security policy](SECURITY.md) for the exact changes and remaining limitations.

## Documentation

| Resource | Contents |
| --- | --- |
| [Documentation index](docs/index.html) | Framework overview and API navigation |
| [API map](docs/api-map.json) | Structured API inventory |
| [Core v32](docs/core-v32.md) | Lazy number-word helpers and compatibility |
| [Core v30](docs/core-v30.md) | Collection read-pool initialization |
| [Performance guide](docs/performance-v2.md) | Performance-oriented framework features |
| [Temp Mail API integration](docs/TEMP-MAIL-API-KEY.md) | API-key-based email configuration |
| [Maintenance evidence](docs/maintenance-evidence.md) | Public downstream usage and test evidence |
| [Historical full reference](https://github.com/absunstar/isite/blob/28a62c2e97134f9593b12d69361a790c56b84fcd/README.md) | Previous extended API reference, preserved at its original revision; older examples may require migration |

## Contributing

See the [maintainer workflow](docs/maintainer-workflow.md) for current priorities, review responsibilities and public maintenance evidence.

Contributions, reproducible bug reports, regression tests and documentation improvements are welcome. Preserve supported API contracts, explain intentional security-related behavior changes, and keep generated bundles synchronized. See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

For security vulnerabilities, use the private reporting instructions in [SECURITY.md](SECURITY.md), rather than publishing sensitive details in public issues.

## License

MIT — see [LICENSE](LICENSE). Third-party dependencies and assets may have their own license terms.
