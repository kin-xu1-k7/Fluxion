# FLUXION Architecture

## Repository layout

The repository keeps the Java service in `backend/` and reserves `frontend/` for a future independent client application. Root-level `docs/`, `evidence/`, `scripts/` and `.github/` support both components.

## Overview

FLUXION separates HTTP handling, request orchestration, rate-limit algorithms and persistence.

```text
HTTP Client
    |
    v
RateLimitController
    |
    v
RateLimiterService
    |
    +---- Algorithm selection
    |        |
    |        +---- SlidingWindowStrategy
    |        |
    |        +---- TokenBucketStrategy
    |
    +---- Storage selection
             |
             +---- In-memory strategy state
             |
             +---- RedisRateLimiterService
                         |
                         +---- Sliding Window Lua script
                         |
                         +---- Token Bucket Lua script
```

## Main packages

| Package | Responsibility |
|---|---|
| `controller` | HTTP endpoints and response headers |
| `core` | Rate limiter facade and strategy factory |
| `dto` | API request and response records |
| `exception` | Centralized API exception handling |
| `model` | Rate-limit key and decision models |
| `service` | Request orchestration and Redis integration |
| `strategy` | In-memory Sliding Window and Token Bucket algorithms |

## Algorithm behavior

### Sliding Window

The in-memory implementation stores request timestamps per client/endpoint key. On each check, timestamps outside the configured window are removed. A request is accepted while the number of timestamps in the active window is below the configured limit.

The Redis implementation stores timestamps in a sorted set and performs pruning, counting, insertion and reset calculation inside one Lua script.

### Token Bucket

The in-memory implementation tracks token balance and the last refill time per key. Tokens are replenished according to the configured refill rate, up to bucket capacity. An accepted request consumes one token.

The Redis implementation stores token balance and last-refill time in a hash and performs the calculation atomically in a Lua script.

## Storage modes

- `memory`: process-local state; appropriate for local development and a single application instance. Expired/fully replenished idle entries are periodically cleaned up; depleted zero-refill buckets remain stored to preserve their state.
- `redis`: shared state in Redis-compatible storage; supports atomic decisions across application instances that use the same Redis service and key namespace. Key components are URL-safe Base64 encoded to avoid delimiter collisions. Zero-refill token-bucket keys intentionally persist without a TTL.

Redis atomic scripts do not provide authentication, client identity verification, network isolation or operational high availability. Those concerns belong to deployment and gateway configuration.
