# Local example

Use a reviewed source checkout, locked dependencies and an isolated, unprivileged environment. Do not install affected historical npm releases or expose this example publicly. See the repository security and migration notices.

`hello.js` demonstrates a JSON HTTP route without MongoDB, authentication, sessions or production credentials. It binds only to loopback. Run `node examples/hello.js` in the reviewed environment and request `http://127.0.0.1:8080/hello`. The response is `{"message":"Hello from iSite"}`.

For the automatic isolated check, run `node tests/example-hello.js` under the same conditions as `scripts/ci-verify.sh`.
