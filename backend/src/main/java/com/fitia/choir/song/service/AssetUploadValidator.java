package com.fitia.choir.song.service;

import java.io.IOException;
import java.io.InputStream;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.Map;

import com.fitia.choir.song.entity.SongAssetType;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

@Component
public class AssetUploadValidator {

    private static final Map<SongAssetType, Long> MAX_BYTES = Map.of(
            SongAssetType.COVER_IMAGE, 10L * 1024 * 1024,
            SongAssetType.PARTITION_PDF, 20L * 1024 * 1024,
            SongAssetType.PLAYBACK_AUDIO, 30L * 1024 * 1024,
            SongAssetType.FULL_AUDIO, 30L * 1024 * 1024);

    public ValidatedUpload validate(SongAssetType type, MultipartFile file) throws IOException {
        if (file == null || file.isEmpty() || file.getSize() <= 0) {
            throw new IllegalArgumentException("Le fichier est vide.");
        }
        if (file.getSize() > MAX_BYTES.get(type)) {
            throw new IllegalArgumentException("Le fichier dépasse la taille autorisée pour ce type de média.");
        }
        byte[] header;
        try (InputStream input = file.getInputStream()) {
            header = input.readNBytes(16);
        }
        DetectedType detected = detect(header);
        if (!accepted(type, detected)) {
            throw new IllegalArgumentException("Le contenu du fichier ne correspond pas au format attendu.");
        }
        return new ValidatedUpload(
                sanitizeName(file.getOriginalFilename(), detected.extension()),
                detected.mimeType(),
                detected.extension(),
                file.getSize(),
                checksum(file));
    }

    private static boolean accepted(SongAssetType type, DetectedType detected) {
        return switch (type) {
            case COVER_IMAGE -> detected.kind() == Kind.IMAGE;
            case PARTITION_PDF -> detected.kind() == Kind.PDF;
            case PLAYBACK_AUDIO, FULL_AUDIO -> detected.kind() == Kind.AUDIO;
        };
    }

    private static DetectedType detect(byte[] header) {
        if (startsWith(header, new byte[] {0x25, 0x50, 0x44, 0x46, 0x2D})) {
            return new DetectedType(Kind.PDF, "application/pdf", "pdf");
        }
        if (startsWith(header, new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF})) {
            return new DetectedType(Kind.IMAGE, "image/jpeg", "jpg");
        }
        if (startsWith(header, new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A})) {
            return new DetectedType(Kind.IMAGE, "image/png", "png");
        }
        if (header.length >= 12 && new String(header, 0, 4).equals("RIFF")
                && new String(header, 8, 4).equals("WEBP")) {
            return new DetectedType(Kind.IMAGE, "image/webp", "webp");
        }
        boolean id3 = startsWith(header, new byte[] {0x49, 0x44, 0x33});
        boolean mp3Frame = header.length >= 2 && (header[0] & 0xFF) == 0xFF && (header[1] & 0xE0) == 0xE0;
        if (id3 || mp3Frame) {
            return new DetectedType(Kind.AUDIO, "audio/mpeg", "mp3");
        }
        throw new IllegalArgumentException("Format de fichier non reconnu.");
    }

    private static String checksum(MultipartFile file) throws IOException {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (DigestInputStream input = new DigestInputStream(file.getInputStream(), digest)) {
                input.transferTo(java.io.OutputStream.nullOutputStream());
            }
            return "sha256:" + HexFormat.of().formatHex(digest.digest());
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 indisponible", exception);
        }
    }

    private static boolean startsWith(byte[] value, byte[] prefix) {
        return value.length >= prefix.length && Arrays.equals(Arrays.copyOf(value, prefix.length), prefix);
    }

    private static String sanitizeName(String original, String extension) {
        String value = original == null ? "fichier." + extension : original.replace('\\', '/');
        value = value.substring(value.lastIndexOf('/') + 1)
                .replaceAll("[\\p{Cntrl}\\\"<>:|?*]", "_")
                .trim();
        if (value.isBlank()) value = "fichier." + extension;
        return value.length() > 255 ? value.substring(value.length() - 255) : value;
    }

    private enum Kind { IMAGE, PDF, AUDIO }
    private record DetectedType(Kind kind, String mimeType, String extension) { }
}
