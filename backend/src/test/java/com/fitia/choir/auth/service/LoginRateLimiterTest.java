package com.fitia.choir.auth.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fitia.choir.auth.exception.RateLimitException;
import com.fitia.choir.config.AuthProperties;
import org.junit.jupiter.api.Test;

class LoginRateLimiterTest {

    @Test
    void blocksTheKeyAfterTheConfiguredNumberOfFailures() {
        AuthProperties properties = new AuthProperties();
        properties.setLoginAttempts(2);
        properties.setLoginWindowMinutes(15);
        LoginRateLimiter limiter = new LoginRateLimiter(properties);

        limiter.fail("127.0.0.1", "ADMIN@FITIA.LOCAL");
        limiter.fail("127.0.0.1", "admin@fitia.local");

        assertThatThrownBy(() -> limiter.check("127.0.0.1", "admin@fitia.local"))
                .isInstanceOf(RateLimitException.class);
    }

    @Test
    void aSuccessfulLoginClearsTheKey() {
        AuthProperties properties = new AuthProperties();
        properties.setLoginAttempts(1);
        LoginRateLimiter limiter = new LoginRateLimiter(properties);
        limiter.fail("127.0.0.1", "admin@fitia.local");
        limiter.succeed("127.0.0.1", "admin@fitia.local");
        limiter.check("127.0.0.1", "admin@fitia.local");
    }
}
