package com.fitia.choir.admin.dto;

public record AdminDashboardResponse(
        long songs, long publishedSongs, long categories, long activeCategories,
        long events, long publishedEvents, long upcomingEvents) {
}
