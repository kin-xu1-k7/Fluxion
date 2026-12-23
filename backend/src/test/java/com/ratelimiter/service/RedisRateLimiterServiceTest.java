package com.ratelimiter.service;

import com.ratelimiter.model.RateLimitKey;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RedisRateLimiterServiceTest {

    @Test
    void redisKeysDoNotCollideWhenComponentsContainDelimiters() {
        String first = RedisRateLimiterService.redisKey(
                "sliding", new RateLimitKey("client:segment", "endpoint"));
        String second = RedisRateLimiterService.redisKey(
                "sliding", new RateLimitKey("client", "segment:endpoint"));

        assertNotEquals(first, second);
        assertEquals(first, RedisRateLimiterService.redisKey(
                "sliding", new RateLimitKey("client:segment", "endpoint")));
    }

    @Test
    void zeroRefillScriptRemovesAnyExistingExpiry() {
        String script = RedisRateLimiterService.TOKEN_SCRIPT.getScriptAsString();

        assertTrue(script.contains("redis.call('PERSIST', KEYS[1])"));
        assertTrue(script.contains("if rate > 0 then"));
    }
}
