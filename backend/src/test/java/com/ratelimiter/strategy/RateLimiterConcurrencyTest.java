package com.ratelimiter.strategy;

import com.ratelimiter.model.RateLimitDecision;
import com.ratelimiter.model.RateLimitKey;

import org.junit.jupiter.api.Test;

import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;

class RateLimiterConcurrencyTest {

    @Test
    void slidingWindowShouldNotExceedLimit() throws Exception {

        SlidingWindowStrategy strategy = new SlidingWindowStrategy();
        RateLimitKey key = new RateLimitKey("client-1", "/api/data");

        int limit = 50;
        int totalRequests = 200;

        ExecutorService executor = Executors.newFixedThreadPool(20);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger allowed = new AtomicInteger();

        try {
            Future<?>[] futures = new Future<?>[totalRequests];

            for (int i = 0; i < totalRequests; i++) {
                futures[i] = executor.submit(() -> {
                    try {
                        start.await();

                        RateLimitDecision result =
                                strategy.check(key, limit, 10_000, 0, 0);

                        if (result.allowed()) {
                            allowed.incrementAndGet();
                        }
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    }
                });
            }

            start.countDown();

            for (Future<?> future : futures) {
                future.get();
            }

            assertEquals(limit, allowed.get());

        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void tokenBucketShouldNotExceedCapacity() throws Exception {

        TokenBucketStrategy strategy = new TokenBucketStrategy();
        RateLimitKey key = new RateLimitKey("client-1", "/api/data");

        int capacity = 50;
        int totalRequests = 200;

        ExecutorService executor = Executors.newFixedThreadPool(20);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger allowed = new AtomicInteger();

        try {
            Future<?>[] futures = new Future<?>[totalRequests];

            for (int i = 0; i < totalRequests; i++) {
                futures[i] = executor.submit(() -> {
                    try {
                        start.await();

                        RateLimitDecision result =
                                strategy.check(key, 0, 0, capacity, 0);

                        if (result.allowed()) {
                            allowed.incrementAndGet();
                        }
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    }
                });
            }

            start.countDown();

            for (Future<?> future : futures) {
                future.get();
            }

            assertEquals(capacity, allowed.get());

        } finally {
            executor.shutdownNow();
        }
    }
}