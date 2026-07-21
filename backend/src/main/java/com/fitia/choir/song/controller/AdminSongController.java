package com.fitia.choir.song.controller;

import java.util.UUID;

import com.fitia.choir.common.api.PageResponse;
import com.fitia.choir.song.dto.AdminSongRequest;
import com.fitia.choir.song.dto.AdminSongResponse;
import com.fitia.choir.song.service.SongAdminService;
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
@RequestMapping("/api/admin/songs")
public class AdminSongController {

    private final SongAdminService service;

    public AdminSongController(SongAdminService service) { this.service = service; }

    @GetMapping
    PageResponse<AdminSongResponse> list(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) { return service.list(page, size); }

    @GetMapping("/{id}")
    AdminSongResponse get(@PathVariable UUID id) { return service.get(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminSongResponse create(@Valid @RequestBody AdminSongRequest request) { return service.create(request); }

    @PutMapping("/{id}")
    AdminSongResponse update(@PathVariable UUID id, @Valid @RequestBody AdminSongRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id) { service.delete(id); }
}
