
package com.ratelimiter.core;

import com.ratelimiter.model.RateLimitDecision;
import com.ratelimiter.model.RateLimitKey;
import com.ratelimiter.strategy.RateLimitStrategy;

public class RateLimiter {

    private final RateLimitStrategy strategy;

    public RateLimiter(RateLimitStrategy strategy) {
        if (strategy == null) {
            throw new IllegalArgumentException("Strategy cannot be null");
        }

        this.strategy = strategy;
    }

    public RateLimitDecision check(
            String clientId,
            String endpoint,
            int limit,
            long windowMs,
            int capacity,
            double refillRate) {

        if (clientId == null || clientId.isBlank()
                || endpoint == null || endpoint.isBlank()) {
            throw new IllegalArgumentException(
                    "Client ID and endpoint cannot be empty"
            );
        }

        RateLimitKey key = new RateLimitKey(clientId, endpoint);

        return strategy.check(
                key,
                limit,
                windowMs,
                capacity,
                refillRate
        );
    }
}
