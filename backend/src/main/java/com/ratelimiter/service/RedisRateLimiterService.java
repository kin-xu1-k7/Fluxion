
package com.ratelimiter.service;

import com.ratelimiter.model.RateLimitDecision;
import com.ratelimiter.model.RateLimitKey;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class RedisRateLimiterService {

    private final StringRedisTemplate redis;

    public RedisRateLimiterService(StringRedisTemplate redis) {
        this.redis = redis;
    }

    private static final DefaultRedisScript<List> SLIDING_SCRIPT =
            new DefaultRedisScript<>("""
                local t = redis.call('TIME')
                local now = t[1] * 1000 + math.floor(t[2] / 1000)
                local window = tonumber(ARGV[1])
                local limit = tonumber(ARGV[2])

                redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window)
                local count = redis.call('ZCARD', KEYS[1])
                local allowed = 0

                if count < limit then
                    redis.call('ZADD', KEYS[1], now, ARGV[3])
                    count = count + 1
                    allowed = 1
                end

                redis.call('PEXPIRE', KEYS[1], window)

                local remaining = math.max(0, limit - count)
                local reset = 0

                if count > 0 then
                    local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
                    reset = math.max(0, tonumber(oldest[2]) + window - now)
                end

                return {allowed, remaining, reset}
                """, List.class);

    static final DefaultRedisScript<List> TOKEN_SCRIPT =
            new DefaultRedisScript<>("""
                local t = redis.call('TIME')
                local now = t[1] + t[2] / 1000000
                local capacity = tonumber(ARGV[1])
                local rate = tonumber(ARGV[2])

                local data = redis.call('HMGET', KEYS[1], 'tokens', 'last')
                local tokens = tonumber(data[1])
                local last = tonumber(data[2])

                if not tokens then
                    tokens = capacity
                    last = now
                end

                local elapsed = math.max(0, now - last)
                tokens = math.min(capacity, tokens + elapsed * rate)

                local allowed = 0
                local reset = 0

                if tokens >= 1 then
                    tokens = tokens - 1
                    allowed = 1
                elseif rate > 0 then
                    reset = math.ceil((1 - tokens) / rate * 1000)
                end

                redis.call('HSET', KEYS[1],
                    'tokens', tokens, 'last', now)

                if rate > 0 then
                    local ttl = math.ceil((capacity - tokens) / rate * 1000) + 60000
                    redis.call('PEXPIRE', KEYS[1], math.max(60000, ttl))
                else
                    -- A zero-refill bucket must retain its depleted balance.
                    -- Removing an old TTL prevents an expired key from resetting it.
                    redis.call('PERSIST', KEYS[1])
                end

                return {allowed, math.floor(tokens), reset}
                """, List.class);

    public RateLimitDecision checkSlidingWindow(
            RateLimitKey key, int limit, long windowMs) {

        if (limit < 1 || windowMs < 1) {
            throw new IllegalArgumentException("Invalid sliding window configuration");
        }

        List<?> result = redis.execute(
                SLIDING_SCRIPT,
                List.of(redisKey("sliding", key)),
                String.valueOf(windowMs),
                String.valueOf(limit),
                UUID.randomUUID().toString()
        );

        return convert(result);
    }

    public RateLimitDecision checkTokenBucket(
            RateLimitKey key, int capacity, double refillRate) {

        if (capacity < 1 || refillRate < 0 || !Double.isFinite(refillRate)) {
            throw new IllegalArgumentException("Invalid token bucket configuration");
        }

        List<?> result = redis.execute(
                TOKEN_SCRIPT,
                List.of(redisKey("token", key)),
                String.valueOf(capacity),
                String.valueOf(refillRate)
        );

        return convert(result);
    }

    static String redisKey(String algorithm, RateLimitKey key) {
        return "rate-limit:" + algorithm + ":" +
                encode(key.clientId()) + ":" + encode(key.endpoint());
    }

    private static String encode(String value) {
        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }

    private RateLimitDecision convert(List<?> result) {
        if (result == null || result.size() < 3) {
            throw new IllegalStateException("Invalid Redis response");
        }

        return new RateLimitDecision(
                ((Number) result.get(0)).intValue() == 1,
                ((Number) result.get(1)).intValue(),
                ((Number) result.get(2)).longValue()
        );
    }
}
