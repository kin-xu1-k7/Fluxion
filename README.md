# FLUXION — Distributed Rate Limiting Engine

**Engineering the flow of requests.**

FLUXION is a Java 21 and Spring Boot rate-limiting service implementing the **Sliding Window** and **Token Bucket** algorithms. It supports in-memory state for single-instance execution and Redis-backed state for shared, atomic rate-limit decisions across application instances.

The project explores algorithm design, concurrency control, distributed state management and backend service architecture.

---

## Frontend Preview

An interactive interface for exploring rate-limiting algorithms, their underlying architecture and live request decisions.

### Landing Page

![FLUXION landing page](evidence/screenshots/hero-01.png)

### Technical Overview

![FLUXION technical overview](evidence/screenshots/overview.png)

### Architecture Explorer

| Sliding Window | Redis State |
|---|---|
| ![Sliding Window architecture](evidence/screenshots/about-01.png) | ![Redis architecture](evidence/screenshots/about-02.png) |

| Token Bucket | Atomic Operations |
|---|---|
| ![Token Bucket architecture](evidence/screenshots/about-03.png) | ![Atomic operations](evidence/screenshots/about-04.png) |

### Interactive Algorithms

![Interactive algorithm comparison](evidence/screenshots/algorithm.png)

### Rate-Limiter Playground

| Request Allowed — HTTP 200 | Rate Limit Exceeded — HTTP 429 |
|---|---|
| ![Token Bucket request allowed](evidence/screenshots/token-bucket.png) | ![Sliding Window request rejected](evidence/screenshots/sliding-window.png) |

<details>
<summary>More frontend screenshots</summary>

#### Introduction

![FLUXION introduction](evidence/screenshots/hero-02.png)

#### Playground Configuration

![Empty rate-limiter playground](evidence/screenshots/playground.png)

#### Footer

![FLUXION footer](evidence/screenshots/footer.png)

</details>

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
| React + Vite + Tailwind CSS | Interactive frontend and live rate-limiter playground |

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
GET /api/v1/health
```

Example response:

```json
{
  "status": "UP",
  "service": "FLUXION Rate Limiter"
}
```

### Rate-Limit Check

```http
POST /api/v1/ratelimit/check
Content-Type: application/json
```

The request body specifies the client, endpoint, algorithm and its configuration.

**Allowed response — HTTP 200**

```json
{
  "allowed": true,
  "remaining": 2,
  "resetAfterMs": 10000,
  "algorithm": "sliding-window",
  "message": "Request allowed"
}
```

**Rejected response — HTTP 429**

```json
{
  "allowed": false,
  "remaining": 0,
  "resetAfterMs": 8500,
  "algorithm": "sliding-window",
  "message": "Rate limit exceeded"
}
```

### Response Headers

| Header | Meaning |
|---|---|
| `X-RateLimit-Limit` | Configured request limit or bucket capacity |
| `X-RateLimit-Remaining` | Remaining requests or whole tokens |
| `X-RateLimit-Reset` | Reset/refill delay in milliseconds |
| `Retry-After` | Retry delay in seconds; returned for rejected requests |

Unsupported algorithms and invalid request payloads return `400 Bad Request`.

---

## Getting Started

### Prerequisites

- JDK 21
- Maven 3.9+
- Redis-compatible server for Redis mode
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/kin-xu1-k7/Fluxion.git
cd Fluxion
```

### 2. Build and Test

Run Maven commands from the `backend/` directory:

```bash
cd backend
mvn clean verify
```

### 3. Start In-Memory Mode

From the backend directory:

```bash
mvn spring-boot:run
```

In-memory mode is the default.

### 4. Start Redis Mode

Start Redis or Memurai on port `6379`.

**PowerShell:**

```powershell
$env:RATE_LIMITER_STORAGE = "redis"
mvn spring-boot:run
```

**Bash:**

```bash
export RATE_LIMITER_STORAGE=redis
mvn spring-boot:run
```

The application starts on port `8081` by default.

### 5. Verify Application Health

```powershell
Invoke-RestMethod http://localhost:8081/api/v1/health
```

Expected status:

```text
UP
```

### Configuration

Environment variables can override the application defaults:

| Variable | Default | Purpose |
|---|---|---|
| `SERVER_PORT` | `8081` | HTTP server port |
| `RATE_LIMITER_STORAGE` | `memory` | `memory` or `redis` |
| `SPRING_DATA_REDIS_HOST` | `127.0.0.1` | Redis hostname |
| `SPRING_DATA_REDIS_PORT` | `6379` | Redis port |
| `SPRING_DATA_REDIS_TIMEOUT` | `2000ms` | Redis connection timeout |

Do not commit real credentials or environment-specific secrets.

---

## Docker Deployment

The included Dockerfile uses a multi-stage build. Docker builds the application with Maven and copies the packaged application into the runtime image.

Build:

```bash
docker build -f backend/Dockerfile -t fluxion:local backend
```

Run in-memory mode:

```bash
docker run --rm -p 8081:8081 fluxion:local
```

Run Redis mode with Redis accessible from the host:

```bash
docker run --rm -p 8081:8081 \
  -e RATE_LIMITER_STORAGE=redis \
  -e SPRING_DATA_REDIS_HOST=host.docker.internal \
  fluxion:local
```

Adjust the Redis hostname for your container runtime and network.

---

## Frontend Application

An interactive React + Vite frontend lives in `frontend/` and communicates directly with the Spring Boot backend via Axios (`frontend/src/services/rateLimitApi.js`).

### Local Development

1. Start the Spring Boot backend from `backend/` on port `8081` (`mvn spring-boot:run`).
2. In a second terminal, start the Vite dev server from `frontend/`:

```bash
cd frontend
npm install
npm run dev
```

During local development, `frontend/vite.config.js` proxies `/api/*` requests to `http://localhost:8081`.

### Production Build

Set `VITE_API_BASE_URL` when hosting the frontend on a different origin from the Spring Boot API (leave empty when served behind a same-origin reverse proxy):

```bash
cd frontend
VITE_API_BASE_URL=https://api.example.com npm run build
```

See [`frontend/README.md`](frontend/README.md) and [`frontend/.env.example`](frontend/.env.example) for details.

---

## Testing and Validation

Run the automated test suite:

```bash
mvn clean verify
```

The verified local test suite contains:

| Test Class | Tests |
|---|---:|
| RateLimitControllerTest | 3 |
| RateLimiterTest | 5 |
| RedisRateLimiterServiceTest | 2 |
| RateLimiterConcurrencyTest | 2 |
| SlidingWindowStrategyTest | 6 |
| TokenBucketStrategyTest | 7 |
| **Total** | **25** |

### Verified Test Result

- Tests run: 25
- Failures: 0
- Errors: 0
- Skipped: 0
- Build: SUCCESS

### Redis Concurrency Validation

The Redis-backed Token Bucket and Sliding Window paths were tested with 10 concurrent PowerShell workers making 1,000 requests per algorithm against a shared key. The configured capacity/limit was 100.

| Algorithm | Allowed | Rejected | Errors |
|---|---:|---:|---:|
| Token Bucket | 100 | 900 | 0 |
| Sliding Window | 100 | 900 | 0 |

Both concurrency test cases passed.

These are local test results, not formal distributed-systems or production stress-test certification.

---

## Performance Observations

Measurements were recorded against a local Spring Boot instance and Memurai on Windows using PowerShell HTTP requests.

### Sequential Run

| Metric | Recorded Result |
|---|---:|
| Requests | 500 |
| Successful requests | 500 |
| Average latency | 5.25 ms |
| Minimum latency | 3.53 ms |
| Maximum latency | 100.06 ms |
| Throughput | 188.01 requests/second |

### Concurrent Run

| Metric | Recorded Result |
|---|---:|
| Requests | 1,000 |
| Workers | 10 |
| Average latency | 6.45 ms |
| Minimum latency | 3.03 ms |
| Maximum latency | 186.88 ms |
| P95 latency | 9.22 ms |

These figures are environment-dependent local observations, not production capacity claims.

---

## Evidence Screenshots

The following screenshots document actual local execution and verification results.

### 01. Application Health Check

![FLUXION Health Check](evidence/screenshots/01-health-check.png)

### 02. Sliding Window Algorithm

![Sliding Window Verification](evidence/screenshots/02-sliding-window-test.png)

### 03. Token Bucket Algorithm

![Token Bucket Verification](evidence/screenshots/03-token-bucket-test.png)

### 04. Redis Connection

![Redis Connection Verification](evidence/screenshots/04-redis-connection.png)

### 05. Automated Maven Tests

![Maven Automated Test Results](evidence/screenshots/05-automated-tests.png)

### 06. Redis Concurrency Verification

![Redis Concurrency Results](evidence/screenshots/06-redis-concurrency.png)

---

## Repository Structure

```text
Fluxion/
├── .github/
│   └── workflows/
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/ratelimiter/
│   │   │   │   ├── controller/
│   │   │   │   ├── core/
│   │   │   │   ├── dto/
│   │   │   │   ├── exception/
│   │   │   │   ├── model/
│   │   │   │   ├── service/
│   │   │   │   └── strategy/
│   │   │   └── resources/
│   │   └── test/java/com/ratelimiter/
│   ├── Dockerfile
│   └── pom.xml
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API_REFERENCE.md
│   ├── SECURITY.md
│   └── TESTING.md
├── evidence/
│   ├── screenshots/
│   ├── README.md
│   ├── PERFORMANCE.md
│   └── REDIS_CONCURRENCY.md
├── frontend/
│   ├── src/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── README.md
├── scripts/
│   ├── run-memory.ps1
│   ├── run-redis.ps1
│   ├── verify.ps1
│   └── test-redis-concurrency.ps1
├── .dockerignore
├── .editorconfig
├── .gitignore
├── CHANGELOG.md
├── LICENSE
└── README.md
```

The repository separates `backend/` and `frontend/` so that frontend development can evolve independently while sharing root-level documentation and project conventions.

---

## Additional Documentation

| Document | Description |
|---|---|
| [Changelog](CHANGELOG.md) | Project changes and release history |
| [Architecture](docs/ARCHITECTURE.md) | System architecture and design |
| [API Reference](docs/API_REFERENCE.md) | API endpoints and request details |
| [Testing](docs/TESTING.md) | Testing and benchmarking |
| [Security](docs/SECURITY.md) | Security considerations |
| [Redis Concurrency](evidence/REDIS_CONCURRENCY.md) | Concurrency test evidence |
| [Performance](evidence/PERFORMANCE.md) | Local performance observations |

PowerShell helper scripts are available in `scripts/`. The run and verification scripts automatically switch into `backend/` before invoking Maven.

---

## Known Limitations and Future Improvements

- Client identity is supplied in the API request. Production deployments should derive it from a trusted authentication or API gateway layer.
- In-memory state is process-local and is not shared across application instances.
- Expired Sliding Window entries and fully replenished Token Bucket entries are removed opportunistically.
- Depleted zero-refill buckets are retained to preserve their rate-limit state.
- Redis keys use URL-safe Base64 encoding for each key component to avoid delimiter collisions.
- A zero-refill Redis bucket intentionally has no TTL because expiring a depleted bucket could reset it to full and bypass the configured limit.
- Broader stress testing, operational monitoring and multi-instance deployment validation remain useful next steps.

Potential future improvements include enhanced observability, production deployment hardening, broader distributed integration tests and more extensive benchmarking.

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

**FLUXION — Engineering controlled traffic through distributed rate limiting.**
