
package com.ratelimiter.model;

public record RateLimitDecision(
        boolean allowed,
        int remaining,
        long resetAfterMs
) {
}
