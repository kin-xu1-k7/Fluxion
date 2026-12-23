# Local Performance Evidence

Recorded local measurements using PowerShell HTTP requests against a Spring Boot application backed by Memurai on Windows.

## Sequential test

- Requests: 500
- Successful requests: 500
- Average latency: 5.25 ms
- Minimum latency: 3.53 ms
- Maximum latency: 100.06 ms
- Throughput: 188.01 requests/second

## Concurrent test

- Requests: 1,000
- Workers: 10
- Average latency: 6.45 ms
- Minimum latency: 3.03 ms
- Maximum latency: 186.88 ms
- P95 latency: 9.22 ms

## Limitations

These are local observations from PowerShell HTTP clients, not a standardized benchmark. Results depend on the machine, runtime, local Redis-compatible service and request-client overhead. The concurrent test's throughput was not recorded.
