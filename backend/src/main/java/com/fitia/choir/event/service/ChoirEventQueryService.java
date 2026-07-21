package com.fitia.choir.event.service;

import java.util.List;
import java.util.UUID;

import com.fitia.choir.common.api.PageResponse;
import com.fitia.choir.common.exception.ResourceNotFoundException;
import com.fitia.choir.event.dto.ChoirEventResponse;
import com.fitia.choir.event.entity.ChoirEventEntity;
import com.fitia.choir.event.mapper.ChoirEventMapper;
import com.fitia.choir.event.repository.ChoirEventRepository;
import com.fitia.choir.event.repository.ChoirEventSpecifications;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ChoirEventQueryService {

    private final ChoirEventRepository eventRepository;

    public ChoirEventQueryService(ChoirEventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    public PageResponse<ChoirEventResponse> listPublicEvents(EventSearchCriteria criteria, int page, int size) {
        PageRequest pageable = PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.ASC, "startDateTime").and(Sort.by(Sort.Direction.ASC, "id")));
        Page<ChoirEventEntity> events = eventRepository.findAll(
                ChoirEventSpecifications.publicCalendar(criteria),
                pageable);
        List<ChoirEventResponse> items = events.getContent().stream()
                .map(ChoirEventMapper::toResponse)
                .toList();
        return PageResponse.from(events, items);
    }

    public ChoirEventResponse getPublicEvent(UUID id) {
        return eventRepository.findByIdAndPublishedTrueAndDeletedAtIsNull(id)
                .map(ChoirEventMapper::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Événement introuvable"));
    }
}

