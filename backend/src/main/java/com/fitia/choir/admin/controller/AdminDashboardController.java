package com.fitia.choir.admin.controller;

import java.time.Instant;

import com.fitia.choir.admin.dto.AdminDashboardResponse;
import com.fitia.choir.category.repository.CategoryRepository;
import com.fitia.choir.event.repository.ChoirEventRepository;
import com.fitia.choir.song.repository.SongRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminDashboardController {

    private final SongRepository songs;
    private final CategoryRepository categories;
    private final ChoirEventRepository events;

    public AdminDashboardController(SongRepository songs, CategoryRepository categories,
            ChoirEventRepository events) {
        this.songs = songs;
        this.categories = categories;
        this.events = events;
    }

    @GetMapping
    AdminDashboardResponse dashboard() {
        return new AdminDashboardResponse(
                songs.countByDeletedAtIsNull(), songs.countByPublishedTrueAndDeletedAtIsNull(),
                categories.countByDeletedAtIsNull(), categories.countByActiveTrueAndDeletedAtIsNull(),
                events.countByDeletedAtIsNull(), events.countByPublishedTrueAndDeletedAtIsNull(),
                events.countByPublishedTrueAndDeletedAtIsNullAndStartDateTimeAfter(Instant.now()));
    }
}
