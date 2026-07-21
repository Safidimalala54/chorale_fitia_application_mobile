package com.fitia.choir.song.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;

class SongSortTest {

    @Test
    void defaultsToTitleAscendingAndAddsStableIdSort() {
        Sort sort = SongSort.from(null).toSort();

        assertThat(sort.getOrderFor("title").getDirection()).isEqualTo(Sort.Direction.ASC);
        assertThat(sort.getOrderFor("id").getDirection()).isEqualTo(Sort.Direction.ASC);
    }

    @Test
    void acceptsPublicSortAliases() {
        assertThat(SongSort.from("recent")).isEqualTo(SongSort.CREATED_AT_DESC);
        assertThat(SongSort.from("title,desc")).isEqualTo(SongSort.TITLE_DESC);
        assertThat(SongSort.from("updated_at,desc")).isEqualTo(SongSort.UPDATED_AT_DESC);
    }

    @Test
    void rejectsUnknownSorts() {
        assertThatIllegalArgumentException().isThrownBy(() -> SongSort.from("composer,asc"));
    }
}
