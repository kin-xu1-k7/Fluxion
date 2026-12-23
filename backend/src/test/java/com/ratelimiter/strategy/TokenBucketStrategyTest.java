package com.ratelimiter.strategy;

import com.ratelimiter.model.RateLimitDecision;
import com.ratelimiter.model.RateLimitKey;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class TokenBucketStrategyTest {

    @Test
    void allowsRequestsWithinCapacity() {

        TokenBucketStrategy strategy = new TokenBucketStrategy();
        RateLimitKey key = new RateLimitKey("client-1", "/api/data");

        for (int i = 0; i < 5; i++) {
            RateLimitDecision result =
                    strategy.check(key, 0, 0, 5, 1.0);

            assertTrue(result.allowed());
        }
    }

    @Test
    void rejectsRequestsWhenBucketIsEmpty() {

        TokenBucketStrategy strategy = new TokenBucketStrategy();
        RateLimitKey key = new RateLimitKey("client-1", "/api/data");

        for (int i = 0; i < 5; i++) {
            strategy.check(key, 0, 0, 5, 1.0);
        }

        RateLimitDecision result =
                strategy.check(key, 0, 0, 5, 1.0);

        assertFalse(result.allowed());
        assertEquals(0, result.remaining());
    }

    @Test
    void isolatesDifferentClients() {

        TokenBucketStrategy strategy = new TokenBucketStrategy();

        RateLimitKey client1 = new RateLimitKey("client-1", "/api/data");
        RateLimitKey client2 = new RateLimitKey("client-2", "/api/data");

        for (int i = 0; i < 5; i++) {
            strategy.check(client1, 0, 0, 5, 1.0);
        }

        RateLimitDecision result =
                strategy.check(client2, 0, 0, 5, 1.0);

        assertTrue(result.allowed());
    }

    @Test
    void isolatesDifferentEndpoints() {

        TokenBucketStrategy strategy = new TokenBucketStrategy();

        RateLimitKey endpoint1 = new RateLimitKey("client-1", "/api/data");
        RateLimitKey endpoint2 = new RateLimitKey("client-1", "/api/users");

        for (int i = 0; i < 5; i++) {
            strategy.check(endpoint1, 0, 0, 5, 1.0);
        }

        RateLimitDecision result =
                strategy.check(endpoint2, 0, 0, 5, 1.0);

        assertTrue(result.allowed());
    }

    @Test
    void rejectsInvalidConfiguration() {

        TokenBucketStrategy strategy = new TokenBucketStrategy();
        RateLimitKey key = new RateLimitKey("client-1", "/api/data");

        assertThrows(
                IllegalArgumentException.class,
                () -> strategy.check(key, 0, 0, 0, 1.0)
        );

        assertThrows(
                IllegalArgumentException.class,
                () -> strategy.check(key, 0, 0, 5, -1.0)
        );
    }

    @Test
    void periodicallyRemovesFullyRefilledIdleBuckets() throws Exception {
        TokenBucketStrategy strategy = new TokenBucketStrategy();
        strategy.check(new RateLimitKey("idle-client", "/api/idle"),
                0, 0, 1, 1_000.0);

        Thread.sleep(10);

        for (int i = 0; i < 63; i++) {
            strategy.check(new RateLimitKey("active-" + i, "/api/data"),
                    0, 0, 1, 0.0);
        }

        assertEquals(63, strategy.trackedKeyCount());
    }

    @Test
    void retainsDepletedZeroRefillBucketState() {
        TokenBucketStrategy strategy = new TokenBucketStrategy();
        RateLimitKey key = new RateLimitKey("zero-refill", "/api/data");

        assertTrue(strategy.check(key, 0, 0, 1, 0.0).allowed());
        assertFalse(strategy.check(key, 0, 0, 1, 0.0).allowed());

        for (int i = 0; i < 64; i++) {
            strategy.check(new RateLimitKey("other-" + i, "/api/data"),
                    0, 0, 1, 0.0);
        }

        assertEquals(65, strategy.trackedKeyCount());
    }
}
