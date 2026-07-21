package com.fitia.choir.event.service;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.UUID;

import com.fitia.choir.audit.service.AuditService;
import com.fitia.choir.common.api.PageResponse;
import com.fitia.choir.common.exception.ResourceNotFoundException;
import com.fitia.choir.event.dto.AdminChoirEventRequest;
import com.fitia.choir.event.dto.AdminChoirEventResponse;
import com.fitia.choir.event.entity.ChoirEventEntity;
import com.fitia.choir.event.mapper.ChoirEventMapper;
import com.fitia.choir.event.repository.ChoirEventRepository;
import com.fitia.choir.song.entity.SongEntity;
import com.fitia.choir.song.repository.SongRepository;
import com.fitia.choir.sync.entity.SyncEntityType;
import com.fitia.choir.sync.service.SyncChangeService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChoirEventAdminService {

    private final ChoirEventRepository events;
    private final SongRepository songs;
    private final SyncChangeService sync;
    private final AuditService audit;

    public ChoirEventAdminService(ChoirEventRepository events, SongRepository songs,
            SyncChangeService sync, AuditService audit) {
        this.events = events;
        this.songs = songs;
        this.sync = sync;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminChoirEventResponse> list(int page, int size) {
        Page<ChoirEventEntity> result = events.findByDeletedAtIsNull(PageRequest.of(page, Math.min(size, 100),
                Sort.by(Sort.Direction.ASC, "startDateTime")));
        return PageResponse.from(result, result.getContent().stream().map(this::toResponse).toList());
    }

    @Transactional(readOnly = true)
    public AdminChoirEventResponse get(UUID id) {
        return toResponse(getEntity(id));
    }

    @Transactional
    public AdminChoirEventResponse create(AdminChoirEventRequest request) {
        validateDates(request);
        ChoirEventEntity event = new ChoirEventEntity(request.title().trim(), request.eventType(),
                clean(request.description()), clean(request.location()), clean(request.color()), clean(request.icon()),
                request.startDateTime(), request.endDateTime(), request.published());
        event.replaceSongs(resolveSongs(request.songIds()));
        event = events.saveAndFlush(event);
        sync.upsert(SyncEntityType.CHOIR_EVENT, event.getId(), event.getVersion());
        audit.record("EVENT_CREATE", "CHOIR_EVENT", event.getId(), Map.of("title", event.getTitle()));
        return toResponse(event);
    }

    @Transactional
    public AdminChoirEventResponse update(UUID id, AdminChoirEventRequest request) {
        validateDates(request);
        ChoirEventEntity event = getEntity(id);
        event.update(request.title().trim(), request.eventType(), clean(request.description()),
                clean(request.location()), clean(request.color()), clean(request.icon()), request.startDateTime(),
                request.endDateTime(), request.published());
        event.replaceSongs(resolveSongs(request.songIds()));
        event = events.saveAndFlush(event);
        sync.upsert(SyncEntityType.CHOIR_EVENT, event.getId(), event.getVersion());
        audit.record("EVENT_UPDATE", "CHOIR_EVENT", event.getId(), Map.of("title", event.getTitle()));
        return toResponse(event);
    }

    @Transactional
    public void delete(UUID id) {
        ChoirEventEntity event = getEntity(id);
        event.markDeleted();
        event = events.saveAndFlush(event);
        sync.delete(SyncEntityType.CHOIR_EVENT, event.getId(), event.getVersion());
        audit.record("EVENT_DELETE", "CHOIR_EVENT", event.getId(), Map.of("title", event.getTitle()));
    }

    private ChoirEventEntity getEntity(UUID id) {
        return events.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Événement introuvable."));
    }

    private static void validateDates(AdminChoirEventRequest request) {
        if (request.endDateTime().isBefore(request.startDateTime())) {
            throw new IllegalArgumentException("La fin doit être postérieure au début.");
        }
    }

    private AdminChoirEventResponse toResponse(ChoirEventEntity event) {
        return new AdminChoirEventResponse(event.getId(), event.getTitle(), event.getEventType(),
                event.getDescription(), event.getLocation(), event.getColor(), event.getIcon(),
                event.getStartDateTime(), event.getEndDateTime(), event.isPublished(),
                event.getSongs().stream().filter(ChoirEventMapper::isPubliclyAvailable)
                        .map(ChoirEventMapper::toSongResponse).toList(),
                event.getVersion(),
                event.getCreatedAt(), event.getUpdatedAt());
    }

    private List<SongEntity> resolveSongs(List<UUID> songIds) {
        LinkedHashSet<UUID> uniqueIds = new LinkedHashSet<>(songIds);
        if (uniqueIds.size() != songIds.size()) {
            throw new IllegalArgumentException("Un chant ne peut être sélectionné qu'une seule fois.");
        }
        if (uniqueIds.isEmpty()) {
            return List.of();
        }

        Map<UUID, SongEntity> songsById = songs.findAllByIdIn(uniqueIds).stream()
                .filter(ChoirEventMapper::isPubliclyAvailable)
                .collect(Collectors.toMap(SongEntity::getId, Function.identity()));
        if (songsById.size() != uniqueIds.size()) {
            throw new IllegalArgumentException(
                    "Un ou plusieurs chants sélectionnés ne sont pas publiés dans le catalogue.");
        }
        return uniqueIds.stream().map(songsById::get).toList();
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
