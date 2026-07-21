package com.fitia.choir.common.text;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class SlugifierTest {

    @Test
    void normalizesAccentsAndSeparators() {
        assertThat(Slugifier.slugify("  À Toi, la Gloire ! ")).isEqualTo("a-toi-la-gloire");
    }

    @Test
    void rejectsValuesWithoutLettersOrDigits() {
        assertThatThrownBy(() -> Slugifier.slugify("---"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
