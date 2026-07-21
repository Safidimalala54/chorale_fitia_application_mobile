package com.fitia.choir.event.controller;

import java.time.Instant;
import java.util.UUID;

import com.fitia.choir.common.api.PageResponse;
import com.fitia.choir.event.dto.ChoirEventResponse;
import com.fitia.choir.event.entity.ChoirEventType;
import com.fitia.choir.event.service.ChoirEventQueryService;
import com.fitia.choir.event.service.EventSearchCriteria;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/public/events")
public class PublicChoirEventController {

    private final ChoirEventQueryService eventService;

    public PublicChoirEventController(ChoirEventQueryService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public PageResponse<ChoirEventResponse> listEvents(
            @RequestParam(required = false) ChoirEventType eventType,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant updatedSince,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size) {
        return eventService.listPublicEvents(
                new EventSearchCriteria(eventType, from, to, updatedSince),
                page,
                size);
    }

    @GetMapping("/{id}")
    public ChoirEventResponse getEvent(@PathVariable UUID id) {
        return eventService.getPublicEvent(id);
    }
}

