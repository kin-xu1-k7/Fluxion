package com.ratelimiter.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

public record RateLimitRequest(

        @NotBlank
        String clientId,

        @NotBlank
        String endpoint,

        @NotBlank
        String algorithm,

        @Positive
        Integer limit,

        @Positive
        Long windowMs,

        @Positive
        Integer capacity,

        @PositiveOrZero
Double refillRate

) {
}
