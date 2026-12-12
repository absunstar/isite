#!/usr/bin/env bash
# Run as an unprivileged user in a loopback-only Linux network namespace.
set -euo pipefail
node -e 'const os=require("node:os");if(process.getuid()===0||!Object.values(os.networkInterfaces()).flat().every(a=>a.internal))throw Error("CI verification requires non-root and loopback-only networking")'
# Gate initialization on the remote-transport regression test.
node tests/legacy-remote-safety.js
for task in check test core-bundle-test service-bundle-test service-bundle-nomongo-test startup-bundle-v28-test lazy-metadata-v29-test service-bundle-sloppy-test object-options-bundle-test from123-v25-test lazy-core-v26-test lazy-core-v3-v27-test lazy-readpool-v30-test lazy-security-v31-test lazy-numbers-v32-test compat:framework http-compat http-v17 startup-test startup-v22-test http-test smoke http-security session-user-provider-v36-test file-move-test; do
  timeout 120s npm run "$task"
done

# Validate selector compatibility after dependency changes.
node tests/css-selector-compat.js
node tests/legacy-admin-http-safety.js

node tests/entitlement.js

node tests/translation-write-policy.js

node tests/signed-update.js

node tests/tls-owned-certificates.js
node tests/package-contents.js
node tests/integration-defaults.js
node tests/example-hello.js

node tests/current-tree-secret-check.js
