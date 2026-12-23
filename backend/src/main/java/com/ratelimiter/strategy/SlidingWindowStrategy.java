package com.ratelimiter.strategy;

import com.ratelimiter.model.RateLimitDecision;
import com.ratelimiter.model.RateLimitKey;

import java.util.ArrayDeque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

public class SlidingWindowStrategy implements RateLimitStrategy {

    private static final long CLEANUP_INTERVAL = 64;

    private static class WindowState {
        private final ArrayDeque<Long> timestamps = new ArrayDeque<>();
        private long windowNanos;
    }

    private final ConcurrentHashMap<RateLimitKey, WindowState> states =
            new ConcurrentHashMap<>();
    private final AtomicLong operationCount = new AtomicLong();

    @Override
    public RateLimitDecision check(
            RateLimitKey key,
            int limit,
            long windowMs,
            int capacity,
            double refillRate) {

        if (limit < 1 || windowMs < 1) {
            throw new IllegalArgumentException("Invalid window configuration");
        }

        long now = System.nanoTime();
        long windowNanos = TimeUnit.MILLISECONDS.toNanos(windowMs);
        RateLimitDecision[] decision = new RateLimitDecision[1];

        // ConcurrentHashMap.compute serializes updates for this key. Cleanup
        // uses the same mechanism, so removing an idle state cannot split
        // concurrent requests across two state objects.
        states.compute(key, (ignored, existing) -> {
            WindowState state = existing == null
                    ? new WindowState() : existing;
            state.windowNanos = windowNanos;
            pruneExpired(state, now);

            boolean allowed = state.timestamps.size() < limit;
            if (allowed) {
                state.timestamps.addLast(now);
            }

            int remaining = allowed
                    ? limit - state.timestamps.size() : 0;

            long resetAfterMs = 0;
            if (!state.timestamps.isEmpty()) {
                long elapsed = now - state.timestamps.peekFirst();
                resetAfterMs = Math.max(0L, windowNanos - elapsed)
                        / 1_000_000L;
            }

            decision[0] = new RateLimitDecision(
                    allowed, remaining, resetAfterMs);
            return state;
        });

        if (operationCount.incrementAndGet() % CLEANUP_INTERVAL == 0) {
            cleanupExpiredStates(now);
        }

        return decision[0];
    }

    private void pruneExpired(WindowState state, long now) {
        while (!state.timestamps.isEmpty()
                && now - state.timestamps.peekFirst() >= state.windowNanos) {
            state.timestamps.removeFirst();
        }
    }

    private void cleanupExpiredStates(long now) {
        states.forEach((key, ignored) ->
                states.computeIfPresent(key, (currentKey, state) -> {
                    pruneExpired(state, now);
                    return state.timestamps.isEmpty() ? null : state;
                }));
    }

    int trackedKeyCount() {
        return states.size();
    }
}
