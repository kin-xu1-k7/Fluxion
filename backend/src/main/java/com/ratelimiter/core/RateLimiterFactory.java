
package com.ratelimiter.core;

import com.ratelimiter.strategy.RateLimitStrategy;
import com.ratelimiter.strategy.SlidingWindowStrategy;
import com.ratelimiter.strategy.TokenBucketStrategy;

public final class RateLimiterFactory {

    private RateLimiterFactory() {
    }

    public static RateLimiter create(String algorithm) {

        if (algorithm == null) {
            throw new IllegalArgumentException(
                    "Algorithm cannot be null"
            );
        }

        RateLimitStrategy strategy = switch (
                algorithm.toLowerCase().trim()
        ) {
            case "sliding-window", "policy_a" ->
                    new SlidingWindowStrategy();

            case "token-bucket", "policy_b" ->
                    new TokenBucketStrategy();

            default -> throw new IllegalArgumentException(
                    "Unsupported rate limiting algorithm: " + algorithm
            );
        };

        return new RateLimiter(strategy);
    }
}
