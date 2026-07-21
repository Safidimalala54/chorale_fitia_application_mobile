package com.fitia.choir.event.mapper;

import com.fitia.choir.event.dto.ChoirEventResponse;
import com.fitia.choir.event.dto.ChoirEventSongResponse;
import com.fitia.choir.event.entity.ChoirEventEntity;
import com.fitia.choir.song.entity.SongEntity;

public final class ChoirEventMapper {

    private ChoirEventMapper() {
    }

    public static ChoirEventResponse toResponse(ChoirEventEntity event) {
        return new ChoirEventResponse(
                event.getId(),
                event.getTitle(),
                event.getEventType(),
                event.getDescription(),
                event.getLocation(),
                event.getColor(),
                event.getIcon(),
                event.getStartDateTime(),
                event.getEndDateTime(),
                event.getSongs().stream()
                        .filter(ChoirEventMapper::isPubliclyAvailable)
                        .map(ChoirEventMapper::toSongResponse)
                        .toList(),
                event.getVersion(),
                event.getUpdatedAt(),
                event.getDeletedAt());
    }

    public static ChoirEventSongResponse toSongResponse(SongEntity song) {
        return new ChoirEventSongResponse(song.getId(), song.getTitle(), song.getComposer(),
                song.getCoverImageUrl(), song.getCategory().getName());
    }

    public static boolean isPubliclyAvailable(SongEntity song) {
        return song.isPublished() && !song.isDeleted()
                && song.getCategory().isActive() && !song.getCategory().isDeleted();
    }
}
