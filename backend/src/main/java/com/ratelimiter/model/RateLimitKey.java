
package com.ratelimiter.model;

public record RateLimitKey(String clientId, String endpoint) {
}
