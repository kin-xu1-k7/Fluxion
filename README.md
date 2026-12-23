# FLUXION — Distributed Rate Limiting Engine

**Engineering the flow of requests.**

FLUXION is a Java 21 and Spring Boot rate-limiting service implementing the **Sliding Window** and **Token Bucket** algorithms. It supports in-memory state for single-instance execution and Redis-backed state for shared, atomic rate-limit decisions across application instances.

The project explores algorithm design, concurrency control, distributed state management and backend service architecture.

---

## Features

- **Sliding Window:** Enforces configurable request limits over rolling time windows.
- **Token Bucket:** Allows controlled bursts with configurable capacity and refill rate.
- **Strategy Factory:** Selects the rate-limiting algorithm at runtime.
- **Thread-safe in-memory strategies:** Synchronizes updates to per-key state.
- **Redis-backed state:** Shares rate-limit state through Redis-compatible storage.
- **Atomic Redis decisions:** Executes Redis algorithms using Lua scripts.
- **REST API:** Exposes rate-limit checks through Spring Boot.
- **HTTP semantics:** Returns `200 OK` for allowed requests and `429 Too Many Requests` for rejected requests.
- **Rate-limit headers:** Reports configured limits, remaining allowance, reset delay and retry delay.
- **Validation and error handling:** Validates request fields and returns structured client errors.
- **Automated testing:** Covers algorithms, concurrency, factory behaviour and API responses.

## Technology Stack

| Technology | Role |
|---|---|
| Java 21 | Application language |
| Spring Boot 3.5.8 | REST API and application framework |
| Spring Data Redis | Redis integration |
| Redis / Memurai | Shared rate-limit state |
| Maven | Build and dependency management |
| JUnit 5 / Spring Boot Test | Automated testing |
| Mockito | Test isolation and mocking |
| Docker | Container packaging |
| PowerShell | Development and verification scripts |

## Architecture

```text
                         HTTP Client
                              |
                              v
                      RateLimitController
                              |
                              v
                       RateLimiterService
                              |
                    Select Algorithm + Storage
                       /                \
                      v                  v
               In-Memory State      Redis Service
                      |                  |
                      v                  v
               Java Strategies      Atomic Lua Scripts
                /          \              |
               v            v             v
         Sliding Window  Token Bucket  Redis State
```

### Storage Modes

FLUXION supports two storage modes:

- **memory (default):** State is held in the application process. Suitable for local development and single-instance use.
- **redis:** State is held in Redis, with each rate-limit decision executed atomically by a Lua script. Suitable when multiple application instances need to share limits.

Redis atomicity does not itself provide client authentication. In production, derive `clientId` from a trusted authentication or gateway layer and protect the Redis service.

## Rate-Limiting Algorithms

### 1. Sliding Window

Tracks requests within a rolling time interval.

Example configuration:

```json
{
  "clientId": "user-101",
  "endpoint": "/api/data",
  "algorithm": "sliding-window",
  "limit": 3,
  "windowMs": 10000
}
```

The configured request limit is enforced over the specified window.

### 2. Token Bucket

Maintains a bucket with configurable capacity and refill rate.

Example configuration:

```json
{
  "clientId": "user-101",
  "endpoint": "/api/data",
  "algorithm": "token-bucket",
  "capacity": 3,
  "refillRate": 1.0
}
```

`refillRate` is measured in tokens per second. A refill rate of `0` disables refilling.

---

## API Reference

**Base URL:** `http://localhost:8081`

### Health Check

```http
GET /api/v1/
