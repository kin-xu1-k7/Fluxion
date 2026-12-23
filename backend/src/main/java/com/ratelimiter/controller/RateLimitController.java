
package com.ratelimiter.controller;

import com.ratelimiter.dto.RateLimitRequest;
import com.ratelimiter.dto.RateLimitResponse;
import com.ratelimiter.service.RateLimiterService;

import jakarta.validation.Valid;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ratelimit")
public class RateLimitController {

    private final RateLimiterService rateLimiterService;

    public RateLimitController(RateLimiterService rateLimiterService) {
        this.rateLimiterService = rateLimiterService;
    }

    @PostMapping("/check")
    public ResponseEntity<RateLimitResponse> checkRateLimit(
            @Valid @RequestBody RateLimitRequest request) {

        RateLimitResponse response =
                rateLimiterService.check(request);

        HttpStatus status = response.allowed()
                ? HttpStatus.OK
                : HttpStatus.TOO_MANY_REQUESTS;

        HttpHeaders headers = new HttpHeaders();

        int configuredLimit = request.algorithm()
                .trim()
                .equalsIgnoreCase("sliding-window")
                || request.algorithm().trim().equalsIgnoreCase("policy_a")
                ? request.limit()
                : request.capacity();

        headers.add(
                "X-RateLimit-Limit",
                String.valueOf(configuredLimit)
        );

        headers.add(
                "X-RateLimit-Remaining",
                String.valueOf(response.remaining())
        );

        headers.add(
                "X-RateLimit-Reset",
                String.valueOf(response.resetAfterMs())
        );

        if (!response.allowed()) {
            long retryAfterSeconds = Math.max(
                    1,
                    (response.resetAfterMs() + 999) / 1000
            );

            headers.add(
                    "Retry-After",
                    String.valueOf(retryAfterSeconds)
            );
        }

        return ResponseEntity
                .status(status)
                .headers(headers)
                .body(response);
    }
}
