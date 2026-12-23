package com.ratelimiter.core;

import com.ratelimiter.model.RateLimitDecision;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RateLimiterTest {

    @Test
    void createsSlidingWindowLimiter() {

        RateLimiter limiter =
                RateLimiterFactory.create("sliding-window");

        RateLimitDecision result = limiter.check(
                "client-1", "/api/data", 5, 10_000, 0, 0
        );

        assertTrue(result.allowed());
    }

    @Test
    void createsTokenBucketLimiter() {

        RateLimiter limiter =
                RateLimiterFactory.create("token-bucket");

        RateLimitDecision result = limiter.check(
                "client-1", "/api/data", 0, 0, 5, 1.0
        );

        assertTrue(result.allowed());
    }

    @Test
    void rejectsUnsupportedAlgorithm() {

        assertThrows(
                IllegalArgumentException.class,
                () -> RateLimiterFactory.create("unknown")
        );
    }

    @Test
    void rejectsEmptyClientId() {

        RateLimiter limiter =
                RateLimiterFactory.create("sliding-window");

        assertThrows(
                IllegalArgumentException.class,
                () -> limiter.check("", "/api/data", 5, 10_000, 0, 0)
        );
    }

    @Test
    void rejectsEmptyEndpoint() {

        RateLimiter limiter =
                RateLimiterFactory.create("sliding-window");

        assertThrows(
                IllegalArgumentException.class,
                () -> limiter.check("client-1", " ", 5, 10_000, 0, 0)
        );
    }
}