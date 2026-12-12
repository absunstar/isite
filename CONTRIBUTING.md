# Contributing to iSite

Thank you for helping maintain iSite, a Node.js web framework with legacy compatibility requirements.

## Before starting

Read [README.md](README.md) and [SECURITY.md](SECURITY.md). The current source incorporates documented remediation, but independent security review and migration validation remain pending; use an isolated development environment without production credentials and restrict network access. Do not run affected npm distributions.

For ordinary bugs, use [GitHub issues](https://github.com/absunstar/isite/issues). Include the Node.js version, exact iSite commit, a minimal example and expected versus observed behavior. For vulnerabilities, follow the private reporting instructions in SECURITY.md.

## Development and review

1. Fork or branch from the repository's default branch.
2. Make the smallest coherent change, preserving existing public APIs unless a breaking change is explicitly documented.
3. Add regression tests for the behavior changed. Use synthetic data, isolated services and no real secrets.
4. Review dependency and lifecycle scripts before installing anything in an isolated test environment. Once safe to execute, use the existing `npm run check`, `npm test` and relevant targeted scripts listed in package.json; broader changes should also run the relevant compatibility and bundle synchronization tests.
5. If a bundled source module changes, regenerate the corresponding bundle using the existing build scripts and verify synchronization.
6. Submit a pull request describing the change, the exact tests run, results, compatibility implications and remaining limitations.

Security fixes must address the underlying behavior and not merely suppress scanners or warnings. Do not include generated runtime data, credentials, customer information or unrelated changes.

The repository is distributed under the license in [LICENSE](LICENSE); third-party dependencies retain their own licenses.
