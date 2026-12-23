# FLUXION API Reference

Base URL: `http://localhost:8081`

## Health

`GET /api/v1/health`\n\nThis is an application liveness endpoint. It does not perform a Redis connectivity/readiness check.

Example response:

```json
{
  "status": "UP",
  "service": "FLUXION Rate Limiter"
}
```

## Rate-limit check

`POST /api/v1/ratelimit/check`

Content type: `application/json`

### Sliding Window

```json
{
  "clientId": "user-101",
  "endpoint": "/api/data",
  "algorithm": "sliding-window",
  "limit": 3,
  "windowMs": 10000
}
```

Required fields: `clientId`, `endpoint`, `algorithm`, `limit`, `windowMs`.

### Token Bucket

```json
{
  "clientId": "user-101",
  "endpoint": "/api/data",
  "algorithm": "token-bucket",
  "capacity": 3,
  "refillRate": 1.0
}
```

Required fields: `clientId`, `endpoint`, `algorithm`, `capacity`, `refillRate`.

`refillRate` is measured in tokens per second. A value of `0` disables refilling.

## Status codes

| Status | Meaning |
|---|---|
| `200 OK` | Request accepted by the rate limiter |
| `429 Too Many Requests` | Rate limit exceeded |
| `400 Bad Request` | Invalid payload or unsupported algorithm |

## Response headers

| Header | Description |
|---|---|
| `X-RateLimit-Limit` | Configured limit or bucket capacity |
| `X-RateLimit-Remaining` | Remaining requests or whole tokens |
| `X-RateLimit-Reset` | Reset/refill delay in milliseconds |
| `Retry-After` | Retry delay in seconds, present on rejected requests |

The exact response body is represented by `RateLimitResponse`.
