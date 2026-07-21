package com.fitia.choir.song.service;

public record ValidatedUpload(String originalFileName, String mimeType, String extension, long size, String checksum) {
}
