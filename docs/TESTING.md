# Testing and Benchmarking

## Automated test suite

Run from the repository root:

```powershell
.\\scripts\\verify.ps1
```

Or run Maven directly from `backend/`:

```powershell
cd backend
mvn clean verify
```

The automated suite covers the in-memory algorithms, concurrency, API behavior, Redis key encoding and state-cleanup policy. The Redis Lua scripts are additionally exercised by the documented manual Redis/Memurai runtime checks; the unit suite does not require a live Redis server.

## Redis runtime prerequisites

1. Start Redis or Memurai on `127.0.0.1:6379`.
2. Start FLUXION in Redis mode:

```powershell
$env:RATE_LIMITER_STORAGE = "redis"
mvn spring-boot:run
```

3. In another PowerShell window, run:

```powershell
.\scripts\test-redis-concurrency.ps1
```

The script runs both algorithms with ten workers making 100 requests each against a shared test key. For each algorithm, the expected result with a limit/capacity of 100 is 100 allowed, 900 rejected and zero unexpected errors.

## Recorded Redis concurrency evidence

| Algorithm | Workers | Requests | Allowed | Rejected | Errors |
|---|---:|---:|---:|---:|---:|
| Token Bucket | 10 | 1,000 | 100 | 900 | 0 |
| Sliding Window | 10 | 1,000 | 100 | 900 | 0 |

These are local runtime results, not a formal production stress-test certification.

## Recorded local performance observations

Environment: Windows, local Spring Boot application, Memurai and PowerShell HTTP clients.

### Sequential run

| Metric | Result |
|---|---:|
| Requests | 500 |
| Successful requests | 500 |
| Average latency | 5.25 ms |
| Minimum latency | 3.53 ms |
| Maximum latency | 100.06 ms |
| Throughput | 188.01 requests/second |

### Concurrent run

| Metric | Result |
|---|---:|
| Requests | 1,000 |
| Workers | 10 |
| Average latency | 6.45 ms |
| Minimum latency | 3.03 ms |
| Maximum latency | 186.88 ms |
| P95 latency | 9.22 ms |

The results are machine- and environment-dependent. They should not be interpreted as production capacity guarantees.
