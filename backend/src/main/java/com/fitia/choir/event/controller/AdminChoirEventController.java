package com.fitia.choir.event.controller;

import java.util.UUID;

import com.fitia.choir.common.api.PageResponse;
import com.fitia.choir.event.dto.AdminChoirEventRequest;
import com.fitia.choir.event.dto.AdminChoirEventResponse;
import com.fitia.choir.event.service.ChoirEventAdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/events")
public class AdminChoirEventController {

    private final ChoirEventAdminService service;

    public AdminChoirEventController(ChoirEventAdminService service) { this.service = service; }

    @GetMapping
    PageResponse<AdminChoirEventResponse> list(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) { return service.list(page, size); }

    @GetMapping("/{id}")
    AdminChoirEventResponse get(@PathVariable UUID id) { return service.get(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminChoirEventResponse create(@Valid @RequestBody AdminChoirEventRequest request) { return service.create(request); }

    @PutMapping("/{id}")
    AdminChoirEventResponse update(@PathVariable UUID id, @Valid @RequestBody AdminChoirEventRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id) { service.delete(id); }
}
