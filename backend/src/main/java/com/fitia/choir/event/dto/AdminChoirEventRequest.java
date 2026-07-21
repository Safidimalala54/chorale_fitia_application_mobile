package com.fitia.choir.event.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.fitia.choir.event.entity.ChoirEventType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AdminChoirEventRequest(
        @NotBlank @Size(max = 240) String title,
        @NotNull ChoirEventType eventType,
        @Size(max = 10000) String description,
        @Size(max = 300) String location,
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$", message = "doit être une couleur hexadécimale") String color,
        @Size(max = 80) String icon,
        @NotNull Instant startDateTime,
        @NotNull Instant endDateTime,
        boolean published,
        @NotNull @Size(max = 100) List<@NotNull UUID> songIds) {

    public AdminChoirEventRequest {
        songIds = songIds == null ? null : List.copyOf(songIds);
    }
}
