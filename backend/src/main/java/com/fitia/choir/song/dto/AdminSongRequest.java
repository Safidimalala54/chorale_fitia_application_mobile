package com.fitia.choir.song.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AdminSongRequest(
        @NotBlank @Size(max = 240) String title,
        @Size(max = 240) String composer,
        @Size(max = 100000) String lyrics,
        @Size(max = 20000) String notes,
        boolean published,
        boolean offlineEnabled,
        @NotNull UUID categoryId) {
}
