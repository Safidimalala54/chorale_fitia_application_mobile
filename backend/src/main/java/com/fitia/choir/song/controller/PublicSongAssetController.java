package com.fitia.choir.song.controller;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

import com.fitia.choir.common.exception.ResourceNotFoundException;
import com.fitia.choir.song.entity.SongAssetEntity;
import com.fitia.choir.song.repository.SongAssetRepository;
import com.fitia.choir.storage.StorageObject;
import com.fitia.choir.storage.StorageService;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public/assets")
public class PublicSongAssetController {

    private final SongAssetRepository assets;
    private final StorageService storage;

    public PublicSongAssetController(SongAssetRepository assets, StorageService storage) {
        this.assets = assets;
        this.storage = storage;
    }

    @GetMapping("/{assetId}/content")
    ResponseEntity<Resource> content(@PathVariable UUID assetId) throws IOException {
        SongAssetEntity asset = assets.findByIdAndDeletedAtIsNull(assetId)
                .filter(value -> value.getSong().isPublished() && !value.getSong().isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Média introuvable."));
        StorageObject object = storage.load(asset.getStorageKey());
        ContentDisposition disposition = ContentDisposition.inline()
                .filename(asset.getOriginalFileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(asset.getMimeType()))
                .contentLength(object.contentLength())
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .eTag('"' + asset.getChecksum() + '"')
                .body(new InputStreamResource(object.inputStream()));
    }
}
