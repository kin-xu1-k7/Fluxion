# Redis Concurrency Test Evidence

The following results were observed during local runtime validation of FLUXION with Memurai.

| Algorithm | Workers | Requests per worker | Total requests | Allowed | Rejected | Errors |
|---|---:|---:|---:|---:|---:|---:|
| Token Bucket | 10 | 100 | 1,000 | 100 | 900 | 0 |
| Sliding Window | 10 | 100 | 1,000 | 100 | 900 | 0 |

Each test used one shared client/endpoint key with a configured capacity/limit of 100.

These results support the expected atomic behavior for the tested workload. They do not establish production throughput, fault tolerance or correctness under every distributed deployment condition.
