# Separate-process stability and accounting verification

Tested 2026-12-12 against the published source candidate `6b9bf17496cd6e5ed0f4ed1c2622b3197c8baefd` with Node.js 24.19.0, fresh locked dependencies, unprivileged Linux user, and loopback-only network namespace. No production services or credentials were used.

## Separate-process HTTP load

The server runs in a child process with a 256 MiB V8 old-space limit and normal garbage collection. The client runs separately. MongoDB, sessions and security are disabled in this simple JSON route benchmark. After two seconds of warm-up, four five-second rounds at concurrency 16 verified every status and response body. Server-side memory was sampled over IPC, not inferred from the client.

| Round | Verified requests | Requests/s | p95 ms | Server heap MiB | Server RSS MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 3584 | 713.4 | 70.43 | 24.10 | 140.90 |
| 2 | 4648 | 928.2 | 44.07 | 44.07 | 203.20 |
| 3 | 5709 | 1136.6 | 39.24 | 30.99 | 204.47 |
| 4 | 5439 | 1085.9 | 40.53 | 9.48 | 205.34 |

19,380/19,380 requests passed over approximately 20.06 seconds. After warm-up, server heap was 13.52 MiB and RSS 105.02 MiB. After a three-second idle period, heap was 9.59 MiB and RSS 205.34 MiB. External memory remained approximately 2.34 MiB throughout. Normal GC reclaimed JavaScript heap; RSS rose and nearly leveled in the later rounds. The short measurement does not establish long-duration stability or absence of leaks, and is not a production capacity estimate.

Reproduce with [separate-process-load.js](../benchmarks/separate-process-load.js) in the documented isolated environment, setting `ISITE_LOAD_QA=disposable` and running `node --max-old-space-size=256 benchmarks/separate-process-load.js`.

## Accounting HTTP validation

The original SmartCode `appsAccounting/accountsGuide` module at `45b68dd86057180cadbbbe5bd41ae731aacc6a10` was imported without modifying consumer source. The isolated application supplied synthetic company settings, a synthetic user provider and a server-side seeded session token through the framework's own session API. Fixture configuration sets global default required features to an empty list (the initial run was blocked by the legacy default feature requirement). The module's explicit login permission and native session checks remain active; no production authentication or permissions were changed.

- An unauthenticated add request was rejected and did not write a record.
- An authenticated request with 90% cost-center allocation was rejected by the original application's validation and did not write a record.
- An authenticated request with 100% allocation succeeded, producing exactly one record associated with the synthetic company in disposable MongoDB.

Reproduce using [consumer-accounting-http.js](../tests/consumer-accounting-http.js), with `ISITE_CONSUMER_QA=disposable`, a dedicated loopback MongoDB instance on port 27927 and the absolute path to the pinned consumer checkout. This validates one accounting route and its data persistence with fixture context. It does not cover real login, authorization policy of the deployed application, invoice posting, ledger balancing, tax calculation or full financial acceptance. The disposable database was stopped.
