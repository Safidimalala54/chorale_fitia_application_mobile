package com.fitia.choir.common.api;

import java.time.Instant;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
public class ApiStatusController {

    @GetMapping("/status")
    public ResponseEntity<ApiStatusResponse> status() {
        return ResponseEntity.ok(new ApiStatusResponse("ok", Instant.now()));
    }

    public record ApiStatusResponse(String status, Instant timestamp) {
    }
}

