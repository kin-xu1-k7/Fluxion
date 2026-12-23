
package com.ratelimiter.strategy;

import com.ratelimiter.model.RateLimitDecision;
import com.ratelimiter.model.RateLimitKey;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SlidingWindowStrategyTest {

    @Test
    void allowsRequestsWithinLimit() {

        SlidingWindowStrategy strategy = new SlidingWindowStrategy();
        RateLimitKey key = new RateLimitKey("client-1", "/api/data");

        RateLimitDecision first = strategy.check(key, 3, 10_000, 0, 0);
        RateLimitDecision second = strategy.check(key, 3, 10_000, 0, 0);

        assertTrue(first.allowed());
        assertTrue(second.allowed());
        assertEquals(2, first.remaining());
        assertEquals(1, second.remaining());
    }

    @Test
    void rejectsRequestsWhenLimitIsReached() {

        SlidingWindowStrategy strategy = new SlidingWindowStrategy();
        RateLimitKey key = new RateLimitKey("client-1", "/api/data");

        strategy.check(key, 2, 10_000, 0, 0);
        strategy.check(key, 2, 10_000, 0, 0);

        RateLimitDecision result = strategy.check(
                key, 2, 10_000, 0, 0
        );

        assertFalse(result.allowed());
        assertEquals(0, result.remaining());
        assertTrue(result.resetAfterMs() >= 0);
    }

    @Test
    void isolatesDifferentClients() {

        SlidingWindowStrategy strategy = new SlidingWindowStrategy();

        RateLimitKey client1 = new RateLimitKey("client-1", "/api/data");
        RateLimitKey client2 = new RateLimitKey("client-2", "/api/data");

        strategy.check(client1, 1, 10_000, 0, 0);

        RateLimitDecision result = strategy.check(
                client2, 1, 10_000, 0, 0
        );

        assertTrue(result.allowed());
    }

    @Test
    void isolatesDifferentEndpoints() {

        SlidingWindowStrategy strategy = new SlidingWindowStrategy();

        RateLimitKey endpoint1 = new RateLimitKey("client-1", "/api/data");
        RateLimitKey endpoint2 = new RateLimitKey("client-1", "/api/users");

        strategy.check(endpoint1, 1, 10_000, 0, 0);

        RateLimitDecision result = strategy.check(
                endpoint2, 1, 10_000, 0, 0
        );

        assertTrue(result.allowed());
    }

    @Test
    void rejectsInvalidConfiguration() {

        SlidingWindowStrategy strategy = new SlidingWindowStrategy();
        RateLimitKey key = new RateLimitKey("client-1", "/api/data");

        assertThrows(
                IllegalArgumentException.class,
                () -> strategy.check(key, 0, 10_000, 0, 0)
        );

        assertThrows(
                IllegalArgumentException.class,
                () -> strategy.check(key, 5, 0, 0, 0)
        );
    }

    @Test
    void periodicallyRemovesExpiredIdleWindowStates() throws Exception {
        SlidingWindowStrategy strategy = new SlidingWindowStrategy();
        strategy.check(new RateLimitKey("idle-client", "/api/idle"),
                1, 1, 0, 0);

        Thread.sleep(10);

        for (int i = 0; i < 63; i++) {
            strategy.check(new RateLimitKey("active-" + i, "/api/data"),
                    1, 60_000, 0, 0);
        }

        assertEquals(63, strategy.trackedKeyCount());
    }
}
