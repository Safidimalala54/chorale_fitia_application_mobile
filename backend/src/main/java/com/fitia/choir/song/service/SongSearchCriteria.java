package com.fitia.choir.song.service;

import java.time.Instant;
import java.util.UUID;

public record SongSearchCriteria(
        String search,
        UUID categoryId,
        Boolean hasPdf,
        Boolean hasAudio,
        Instant updatedSince) {
}

