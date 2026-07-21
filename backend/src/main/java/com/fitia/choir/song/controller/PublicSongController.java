package com.fitia.choir.song.controller;

import java.time.Instant;
import java.util.UUID;

import com.fitia.choir.common.api.PageResponse;
import com.fitia.choir.song.dto.SongDetailResponse;
import com.fitia.choir.song.dto.SongSummaryResponse;
import com.fitia.choir.song.service.SongQueryService;
import com.fitia.choir.song.service.SongSearchCriteria;
import com.fitia.choir.song.service.SongSort;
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
@RequestMapping("/api/public/songs")
public class PublicSongController {

    private final SongQueryService songService;

    public PublicSongController(SongQueryService songService) {
        this.songService = songService;
    }

    @GetMapping
    public PageResponse<SongSummaryResponse> listSongs(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) Boolean hasPdf,
            @RequestParam(required = false) Boolean hasAudio,
            @RequestParam(defaultValue = "title,asc") String sort,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant updatedSince) {
        SongSearchCriteria criteria = new SongSearchCriteria(search, categoryId, hasPdf, hasAudio, updatedSince);
        return songService.listPublicSongs(criteria, SongSort.from(sort), page, size);
    }

    @GetMapping("/{id}")
    public SongDetailResponse getSong(@PathVariable UUID id) {
        return songService.getPublicSong(id);
    }
}

