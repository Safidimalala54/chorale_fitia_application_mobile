package com.fitia.choir.event.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.fitia.choir.event.entity.ChoirEventType;

public record AdminChoirEventResponse(
        UUID id, String title, ChoirEventType eventType, String description, String location,
        String color, String icon, Instant startDateTime, Instant endDateTime,
        boolean published, List<ChoirEventSongResponse> songs, long version, Instant createdAt, Instant updatedAt) {

    public AdminChoirEventResponse {
        songs = List.copyOf(songs);
    }
}
