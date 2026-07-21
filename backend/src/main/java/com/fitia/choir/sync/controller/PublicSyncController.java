package com.fitia.choir.sync.controller;

import com.fitia.choir.sync.dto.SyncResponse;
import com.fitia.choir.sync.service.SyncQueryService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/public/sync")
public class PublicSyncController {

    private final SyncQueryService syncService;

    public PublicSyncController(SyncQueryService syncService) {
        this.syncService = syncService;
    }

    @GetMapping
    public SyncResponse synchronize(
            @RequestParam(defaultValue = "0") @Min(0) long cursor,
            @RequestParam(defaultValue = "500") @Min(1) @Max(1000) int limit) {
        return syncService.synchronize(cursor, limit);
    }
}

