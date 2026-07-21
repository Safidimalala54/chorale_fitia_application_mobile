package com.fitia.choir.song.service;

import java.util.Locale;

import org.springframework.data.domain.Sort;

public enum SongSort {
    TITLE_ASC(Sort.by(Sort.Direction.ASC, "title")),
    TITLE_DESC(Sort.by(Sort.Direction.DESC, "title")),
    CREATED_AT_ASC(Sort.by(Sort.Direction.ASC, "createdAt")),
    CREATED_AT_DESC(Sort.by(Sort.Direction.DESC, "createdAt")),
    UPDATED_AT_DESC(Sort.by(Sort.Direction.DESC, "updatedAt"));

    private final Sort sort;

    SongSort(Sort sort) {
        this.sort = sort;
    }

    public Sort toSort() {
        return sort.and(Sort.by(Sort.Direction.ASC, "id"));
    }

    public static SongSort from(String value) {
        if (value == null || value.isBlank()) {
            return TITLE_ASC;
        }

        String normalized = value.strip().toLowerCase(Locale.ROOT).replace("_", "");
        return switch (normalized) {
            case "title,asc", "titleasc", "alphabetical" -> TITLE_ASC;
            case "title,desc", "titledesc" -> TITLE_DESC;
            case "createdat,asc", "createdasc" -> CREATED_AT_ASC;
            case "createdat,desc", "createddesc", "recent" -> CREATED_AT_DESC;
            case "updatedat,desc", "updateddesc" -> UPDATED_AT_DESC;
            default -> throw new IllegalArgumentException("Tri de chansons non supporté : " + value);
        };
    }
}

