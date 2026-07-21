package com.fitia.choir.song.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.charset.StandardCharsets;

import com.fitia.choir.song.entity.SongAssetType;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

class AssetUploadValidatorTest {

    private final AssetUploadValidator validator = new AssetUploadValidator();

    @Test
    void acceptsPdfBySignatureAndComputesChecksum() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "partition.pdf", "text/plain",
                "%PDF-1.7\ncontent".getBytes(StandardCharsets.US_ASCII));

        ValidatedUpload result = validator.validate(SongAssetType.PARTITION_PDF, file);

        assertThat(result.mimeType()).isEqualTo("application/pdf");
        assertThat(result.extension()).isEqualTo("pdf");
        assertThat(result.checksum()).startsWith("sha256:").hasSize(71);
    }

    @Test
    void rejectsAFileWhoseContentDoesNotMatchTheAssetType() {
        MockMultipartFile file = new MockMultipartFile("file", "fake.pdf", "application/pdf",
                new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x01});

        assertThatThrownBy(() -> validator.validate(SongAssetType.PARTITION_PDF, file))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("format attendu");
    }

    @Test
    void acceptsAnMp3FrameEvenWhenTheDeclaredMimeTypeIsWrong() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "audio.bin", "application/octet-stream",
                new byte[] {(byte) 0xFF, (byte) 0xFB, 0x10, 0x00});

        assertThat(validator.validate(SongAssetType.PLAYBACK_AUDIO, file).mimeType())
                .isEqualTo("audio/mpeg");
    }
}
