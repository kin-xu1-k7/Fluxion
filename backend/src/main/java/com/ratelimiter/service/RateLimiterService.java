
package com.ratelimiter.service;

import com.ratelimiter.core.RateLimiter;
import com.ratelimiter.core.RateLimiterFactory;
import com.ratelimiter.dto.RateLimitRequest;
import com.ratelimiter.dto.RateLimitResponse;
import com.ratelimiter.model.RateLimitDecision;
import com.ratelimiter.model.RateLimitKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class RateLimiterService {

    private final RedisRateLimiterService redisService;

    @Value("${rate-limiter.storage:memory}")
    private String storage;

    private final RateLimiter slidingWindowLimiter =
            RateLimiterFactory.create("sliding-window");

    private final RateLimiter tokenBucketLimiter =
            RateLimiterFactory.create("token-bucket");

    public RateLimiterService(RedisRateLimiterService redisService) {
        this.redisService = redisService;
    }

    public RateLimitResponse check(RateLimitRequest request) {

        String algorithm = request.algorithm()
                .trim().toLowerCase(Locale.ROOT);

        RateLimitKey key = new RateLimitKey(
                request.clientId(), request.endpoint());

        RateLimitDecision decision;

        switch (algorithm) {
            case "sliding-window", "policy_a" -> {
                if (request.limit() == null || request.windowMs() == null) {
                    throw new IllegalArgumentException(
                            "Sliding Window requires limit and windowMs");
                }

                decision = storage.equalsIgnoreCase("redis")
                        ? redisService.checkSlidingWindow(
                                key, request.limit(), request.windowMs())
                        : slidingWindowLimiter.check(
                                request.clientId(), request.endpoint(),
                                request.limit(), request.windowMs(), 0, 0);
            }

            case "token-bucket", "policy_b" -> {
                if (request.capacity() == null || request.refillRate() == null) {
                    throw new IllegalArgumentException(
                            "Token Bucket requires capacity and refillRate");
                }

                decision = storage.equalsIgnoreCase("redis")
                        ? redisService.checkTokenBucket(
                                key, request.capacity(), request.refillRate())
                        : tokenBucketLimiter.check(
                                request.clientId(), request.endpoint(),
                                0, 0, request.capacity(), request.refillRate());
            }

            default -> throw new IllegalArgumentException(
                    "Unsupported algorithm: " + algorithm);
        }

        String message = decision.allowed()
                ? "Request allowed" : "Rate limit exceeded";

        return new RateLimitResponse(
                decision.allowed(), decision.remaining(),
                decision.resetAfterMs(), algorithm, message);
    }
}
