package com.fitia.choir.event.dto;

import java.util.UUID;

public record ChoirEventSongResponse(
        UUID id,
        String title,
        String composer,
        String coverImageUrl,
        String categoryName) {
}
