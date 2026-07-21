package com.fitia.choir.song.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.fitia.choir.common.api.PageResponse;
import com.fitia.choir.song.dto.SongSummaryResponse;
import com.fitia.choir.song.service.SongQueryService;
import com.fitia.choir.song.service.SongSearchCriteria;
import com.fitia.choir.song.service.SongSort;
import org.junit.jupiter.api.Test;

class PublicSongControllerTest {

    @Test
    void forwardsCatalogFiltersToTheQueryService() {
        SongQueryService service = mock(SongQueryService.class);
        PublicSongController controller = new PublicSongController(service);
        UUID categoryId = UUID.randomUUID();
        Instant updatedSince = Instant.parse("2026-07-01T00:00:00Z");
        SongSearchCriteria criteria = new SongSearchCriteria("messe", categoryId, true, false, updatedSince);
        PageResponse<SongSummaryResponse> expected = new PageResponse<>(List.of(), 1, 10, 0, 0, false, true);
        when(service.listPublicSongs(criteria, SongSort.CREATED_AT_DESC, 1, 10)).thenReturn(expected);

        PageResponse<SongSummaryResponse> response = controller.listSongs(
                "messe", categoryId, true, false, "recent", 1, 10, updatedSince);

        assertThat(response).isSameAs(expected);
        verify(service).listPublicSongs(criteria, SongSort.CREATED_AT_DESC, 1, 10);
    }
}
