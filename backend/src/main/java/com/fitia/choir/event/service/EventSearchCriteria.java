package com.fitia.choir.event.service;

import java.time.Instant;

import com.fitia.choir.event.entity.ChoirEventType;

public record EventSearchCriteria(
        ChoirEventType eventType,
        Instant from,
        Instant to,
        Instant updatedSince) {
}

