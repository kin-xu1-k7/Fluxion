
package com.ratelimiter.strategy;

import com.ratelimiter.model.RateLimitDecision;
import com.ratelimiter.model.RateLimitKey;

public interface RateLimitStrategy {

    RateLimitDecision check(
            RateLimitKey key,
            int limit,
            long windowMs,
            int capacity,
            double refillRate
    );
}
