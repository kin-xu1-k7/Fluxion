package com.ratelimiter.strategy;

import com.ratelimiter.model.RateLimitDecision;
import com.ratelimiter.model.RateLimitKey;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

public class TokenBucketStrategy implements RateLimitStrategy {

    private static final long CLEANUP_INTERVAL = 64;

    private static class BucketState {
        private double tokens;
        private long lastRefillTime;
        private int capacity;
        private double refillRate;

        private BucketState(int capacity, double refillRate, long now) {
            this.tokens = capacity;
            this.capacity = capacity;
            this.refillRate = refillRate;
            this.lastRefillTime = now;
        }
    }

    private final ConcurrentHashMap<RateLimitKey, BucketState> buckets =
            new ConcurrentHashMap<>();
    private final AtomicLong operationCount = new AtomicLong();

    @Override
    public RateLimitDecision check(
            RateLimitKey key,
            int limit,
            long windowMs,
            int capacity,
            double refillRate) {

        if (capacity < 1 || refillRate < 0
                || !Double.isFinite(refillRate)) {
            throw new IllegalArgumentException("Invalid bucket configuration");
        }

        long now = System.nanoTime();
        RateLimitDecision[] decision = new RateLimitDecision[1];

        // All mutations occur inside compute, including opportunistic cleanup.
        buckets.compute(key, (ignored, existing) -> {
            BucketState bucket = existing == null
                    ? new BucketState(capacity, refillRate, now) : existing;

            long elapsedNanos = Math.max(0L, now - bucket.lastRefillTime);
            double elapsedSeconds = elapsedNanos / 1_000_000_000.0;

            bucket.tokens = Math.min(
                    capacity, bucket.tokens + elapsedSeconds * refillRate);
            bucket.lastRefillTime = now;
            bucket.capacity = capacity;
            bucket.refillRate = refillRate;

            boolean allowed = bucket.tokens >= 1.0;
            if (allowed) {
                bucket.tokens -= 1.0;
            }

            int remaining = allowed
                    ? (int) Math.floor(bucket.tokens) : 0;

            long resetAfterMs = 0;
            if (!allowed && refillRate > 0) {
                double missingTokens = 1.0 - bucket.tokens;
                resetAfterMs = Math.max(
                        0L, (long) ((missingTokens / refillRate) * 1000.0));
            }

            decision[0] = new RateLimitDecision(
                    allowed, remaining, resetAfterMs);
            return bucket;
        });

        if (operationCount.incrementAndGet() % CLEANUP_INTERVAL == 0) {
            cleanupFullyRefilledBuckets(now);
        }

        return decision[0];
    }

    private void cleanupFullyRefilledBuckets(long now) {
        buckets.forEach((key, ignored) ->
                buckets.computeIfPresent(key, (currentKey, bucket) -> {
                    if (bucket.refillRate <= 0) {
                        // A zero-refill bucket can never safely reset after
                        // depletion, so retain its state.
                        return bucket;
                    }

                    long elapsedNanos = Math.max(
                            0L, now - bucket.lastRefillTime);
                    double elapsedSeconds =
                            elapsedNanos / 1_000_000_000.0;
                    double replenished = Math.min(
                            bucket.capacity,
                            bucket.tokens + elapsedSeconds * bucket.refillRate);

                    // Removing a fully replenished idle bucket is equivalent
                    // to retaining it: its next request starts at capacity.
                    return replenished >= bucket.capacity ? null : bucket;
                }));
    }

    int trackedKeyCount() {
        return buckets.size();
    }
}
