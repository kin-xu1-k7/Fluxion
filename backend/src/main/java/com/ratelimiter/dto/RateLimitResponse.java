
package com.ratelimiter.dto;

public record RateLimitResponse(
        boolean allowed,
        int remaining,
        long resetAfterMs,
        String algorithm,
        String message
) {
}
