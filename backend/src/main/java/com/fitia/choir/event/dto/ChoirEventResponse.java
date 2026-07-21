package com.fitia.choir.event.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.fitia.choir.event.entity.ChoirEventType;

public record ChoirEventResponse(
        UUID id,
        String title,
        ChoirEventType eventType,
        String description,
        String location,
        String color,
        String icon,
        Instant startDateTime,
        Instant endDateTime,
        List<ChoirEventSongResponse> songs,
        long version,
        Instant updatedAt,
        Instant deletedAt) {

    public ChoirEventResponse {
        songs = List.copyOf(songs);
    }
}
