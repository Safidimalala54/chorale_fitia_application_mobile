package com.fitia.choir.auth.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;

import com.fitia.choir.auth.exception.RateLimitException;
import com.fitia.choir.config.AuthProperties;
import org.springframework.stereotype.Component;

@Component
public class LoginRateLimiter {

    private final ConcurrentHashMap<String, Deque<Instant>> attempts = new ConcurrentHashMap<>();
    private final int maximumAttempts;
    private final Duration window;

    public LoginRateLimiter(AuthProperties properties) {
        this.maximumAttempts = Math.max(1, properties.getLoginAttempts());
        this.window = Duration.ofMinutes(Math.max(1, properties.getLoginWindowMinutes()));
    }

    public void check(String ipAddress, String email) {
        String key = key(ipAddress, email);
        Instant now = Instant.now();
        Deque<Instant> entries = attempts.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (entries) {
            prune(entries, now);
            if (entries.size() >= maximumAttempts) {
                Instant first = entries.peekFirst();
                long retryAfter = first == null ? window.toSeconds()
                        : Duration.between(now, first.plus(window)).toSeconds();
                throw new RateLimitException(retryAfter);
            }
        }
    }

    public void fail(String ipAddress, String email) {
        String key = key(ipAddress, email);
        Deque<Instant> entries = attempts.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        synchronized (entries) {
            prune(entries, Instant.now());
            entries.addLast(Instant.now());
        }
    }

    public void succeed(String ipAddress, String email) {
        attempts.remove(key(ipAddress, email));
    }

    private void prune(Deque<Instant> entries, Instant now) {
        Instant cutoff = now.minus(window);
        while (!entries.isEmpty() && entries.peekFirst().isBefore(cutoff)) {
            entries.removeFirst();
        }
    }

    private static String key(String ipAddress, String email) {
        return (ipAddress == null ? "unknown" : ipAddress) + ':'
                + (email == null ? "" : email.trim().toLowerCase(Locale.ROOT));
    }
}
