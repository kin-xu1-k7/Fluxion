# Changelog

## 1.0.0 — Hardening update

- Encoded Redis client and endpoint key components independently with URL-safe Base64 to prevent delimiter-based key collisions.
- Made zero-refill Redis Token Bucket keys persistent by removing any existing TTL. This preserves depleted bucket state instead of allowing an expired key to reset to full capacity.
- Added periodic cleanup for expired in-memory Sliding Window entries.
- Added periodic cleanup for fully replenished, idle in-memory Token Bucket entries. Depleted zero-refill buckets are intentionally retained.
- Added automated tests for Redis key collision resistance, zero-refill TTL behavior and in-memory state cleanup.
- Corrected Docker build instructions and added a backend Docker build-context ignore file.
- Updated security, architecture and testing documentation to describe the implemented behavior and remaining operational limitations.
- Removed generated Maven build output from the source archive.
