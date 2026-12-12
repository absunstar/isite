# Isolated load verification — 2026-12-12

Tested the published GitHub source prerelease `v2026.12.12-rc.1` at `6b9bf17496cd6e5ed0f4ed1c2622b3197c8baefd`, using the fresh locked-dependency installation documented in [maintenance evidence](maintenance-evidence.md). Node.js 24.19.0, unprivileged Linux user, loopback-only network namespace, no production credentials or services, 256 MiB V8 old-space limit. The HTTP benchmark uses a simple dynamic JSON route with MongoDB, sessions and application security disabled; client and server share the same process. These are limited single-host measurements, not capacity guarantees or independent certification.

## HTTP load

After 300 warm-up requests, six rounds of 1,000 requests each at concurrency 16 returned the expected status and response body with no failures.

| Round | Requests/s | p50 (ms) | p95 (ms) | p99 (ms) | Post-GC heap (MiB) | RSS (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 713.1 | 18.69 | 42.26 | 52.59 | 12.34 | 158.69 |
| 2 | 875.0 | 15.76 | 32.56 | 75.50 | 12.13 | 163.19 |
| 3 | 817.0 | 16.48 | 40.32 | 49.47 | 12.82 | 198.94 |
| 4 | 1009.1 | 13.96 | 29.73 | 43.65 | 13.08 | 199.07 |
| 5 | 1129.4 | 13.17 | 18.96 | 34.11 | 13.12 | 199.32 |
| 6 | 853.0 | 15.36 | 33.08 | 95.88 | 13.09 | 199.57 |

Post-warm-up heap: 10.65 MiB; final post-GC heap: 13.02 MiB. RSS increased from 105.19 to 199.57 MiB, nearly leveling over the last three rounds. These measurements include client allocations and runtime buffers; forced garbage collection is used between rounds. The short run does not establish absence of memory leaks. A separate-process, longer-duration test with normal GC and representative application traffic is still needed.

## Consumer collections under concurrent requests

The original SmartCode source at `45b68dd86057180cadbbbe5bd41ae731aacc6a10` was imported into a disposable MongoDB instance. Each module added 40 synthetic records, read them back, updated them, verified updated data, deleted them and verified deletion. Batches had up to eight outstanding callback operations.

| Module | Synthetic records | Checked operations | Elapsed (ms) |
| --- | ---: | ---: | ---: |
| HMIS patients | 40 | 240 | 2340.3 |
| Accounting accounts guide | 40 | 240 | 902.0 |
| Sales invoices | 40 | 240 | 1161.2 |
| Total | 120 | 720 | 4403.5 |

All checks passed. This exercises actual application callbacks and MongoDB collection APIs, not authenticated invoice posting, clinical workflows, inventory reconciliation or financial transaction semantics. Consumer source was not modified. The disposable database process was stopped.

## Reproduction

See [HTTP benchmark](../benchmarks/isolated-load.js) and [consumer benchmark](../benchmarks/consumer-collections.js). Run only using reviewed source in an unprivileged, loopback-only network namespace, with a disposable MongoDB on the explicitly designated local port for the consumer benchmark. Set `ISITE_LOAD_QA=disposable` and use `node --max-old-space-size=256 --expose-gc benchmarks/isolated-load.js` for HTTP. For the consumer benchmark set `ISITE_CONSUMER_QA=disposable` and provide the absolute path to the reviewed SmartCode checkout. Neither benchmark is a production load test.
