package com.fitia.choir.song.controller;

import java.io.IOException;
import java.util.UUID;

import com.fitia.choir.song.dto.SongAssetResponse;
import com.fitia.choir.song.entity.SongAssetType;
import com.fitia.choir.song.service.SongAssetAdminService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/songs/{songId}/assets")
public class AdminSongAssetController {

    private final SongAssetAdminService service;

    public AdminSongAssetController(SongAssetAdminService service) {
        this.service = service;
    }

    @PostMapping
    SongAssetResponse upload(@PathVariable UUID songId, @RequestParam SongAssetType assetType,
            @RequestParam MultipartFile file,
            @RequestParam(required = false) Integer durationSeconds,
            @RequestParam(required = false) Integer pageCount) throws IOException {
        return service.upload(songId, assetType, file, durationSeconds, pageCount);
    }

    @DeleteMapping("/{assetId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID songId, @PathVariable UUID assetId) {
        service.delete(songId, assetId);
    }
}
