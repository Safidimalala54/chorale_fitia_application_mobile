package com.fitia.choir.sync.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;

import com.fitia.choir.category.repository.CategoryRepository;
import com.fitia.choir.event.repository.ChoirEventRepository;
import com.fitia.choir.song.repository.SongAssetRepository;
import com.fitia.choir.song.repository.SongRepository;
import com.fitia.choir.sync.dto.SyncResponse;
import com.fitia.choir.sync.repository.SyncChangeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

class SyncQueryServiceTest {

    @Test
    void preservesCursorWhenThereAreNoNewChanges() {
        SyncChangeRepository changes = mock(SyncChangeRepository.class);
        CategoryRepository categories = mock(CategoryRepository.class);
        SongRepository songs = mock(SongRepository.class);
        SongAssetRepository assets = mock(SongAssetRepository.class);
        ChoirEventRepository events = mock(ChoirEventRepository.class);
        when(changes.findByRevisionGreaterThanOrderByRevisionAsc(eq(42L), org.mockito.ArgumentMatchers.any(Pageable.class)))
                .thenReturn(Page.empty());
        when(categories.findAllByIdIn(anyCollection())).thenReturn(List.of());
        when(songs.findAllByIdIn(anyCollection())).thenReturn(List.of());
        when(assets.findAllByIdIn(anyCollection())).thenReturn(List.of());
        when(events.findAllByIdIn(anyCollection())).thenReturn(List.of());
        SyncQueryService service = new SyncQueryService(changes, categories, songs, assets, events);

        SyncResponse response = service.synchronize(42L, 50);

        assertThat(response.cursor()).isEqualTo(42L);
        assertThat(response.hasMore()).isFalse();
        assertThat(response.categories()).isEmpty();
        assertThat(response.songs()).isEmpty();
        assertThat(response.assets()).isEmpty();
        assertThat(response.events()).isEmpty();
        assertThat(response.tombstones()).isEmpty();
    }
}
