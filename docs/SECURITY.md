# Security Notes

## Current project scope

FLUXION is a portfolio and learning project. It demonstrates rate-limiting algorithms, Spring Boot API integration, Redis-backed state and atomic Redis scripts. It has not been independently security-audited or certified for production use.

## Deployment considerations

- Do not trust a caller-supplied `clientId` as an authenticated identity. Derive identity from a verified authentication layer, API gateway or trusted server-side context.
- Restrict Redis network access and use Redis authentication/TLS where appropriate.
- Do not expose Redis directly to untrusted networks.
- Configure resource limits and request validation at the API gateway and application layers.
- Monitor Redis memory usage and define suitable key expiration/eviction policies.
- Review dependency advisories and update framework/dependency versions before deployment.

## Implemented safeguards and operational notes

- Redis key components are independently encoded with URL-safe Base64 before being joined, preventing delimiter-containing client IDs and endpoints from producing ambiguous keys.
- Redis Token Bucket keys with a positive refill rate receive a TTL based on the time needed to refill the bucket, plus a safety interval.
- A zero-refill Token Bucket intentionally has no expiry. Its depleted balance must persist; expiring it would recreate a full bucket and allow requests that should remain rejected. Operators should explicitly manage these keys if zero-refill policies are used for long-lived identities.
- In-memory Sliding Window states are periodically pruned after their timestamps expire.
- In-memory Token Bucket states are periodically removed after they have fully refilled while idle. Depleted zero-refill states are retained because they cannot safely be recreated as full buckets.
- In-memory state is process-local and is not shared between application instances.
- The health endpoint is an application liveness endpoint. It does not prove Redis readiness or connectivity.

## Reporting

Do not commit credentials, private keys, access tokens, local environment files or production connection strings. Report suspected vulnerabilities privately to the project maintainer rather than publishing exploit details.
