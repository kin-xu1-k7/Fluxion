
package com.ratelimiter.examples;

import com.ratelimiter.core.RateLimiter;
import com.ratelimiter.core.RateLimiterFactory;
import com.ratelimiter.model.RateLimitDecision;

public class AlgorithmDemo {

    public static void main(String[] args) {

        System.out.println("================================");
        System.out.println("            FLUXION");
        System.out.println("================================");

        testSlidingWindow();

        System.out.println();

        testTokenBucket();
    }

    private static void testSlidingWindow() {

        System.out.println("SLIDING WINDOW ALGORITHM");

        RateLimiter limiter =
                RateLimiterFactory.create("sliding-window");

        for (int i = 1; i <= 7; i++) {

            RateLimitDecision decision = limiter.check(
                    "client-1",
                    "/api/data",
                    5,
                    10_000,
                    0,
                    0
            );

            System.out.println(
                    "Request " + i +
                    " | Allowed: " + decision.allowed() +
                    " | Remaining: " + decision.remaining() +
                    " | Reset: " + decision.resetAfterMs() + " ms"
            );
        }
    }

    private static void testTokenBucket() {

        System.out.println("TOKEN BUCKET ALGORITHM");

        RateLimiter limiter =
                RateLimiterFactory.create("token-bucket");

        for (int i = 1; i <= 7; i++) {

            RateLimitDecision decision = limiter.check(
                    "client-1",
                    "/api/data",
                    0,
                    0,
                    5,
                    1.0
            );

            System.out.println(
                    "Request " + i +
                    " | Allowed: " + decision.allowed() +
                    " | Remaining: " + decision.remaining() +
                    " | Reset: " + decision.resetAfterMs() + " ms"
            );
        }
    }
}
