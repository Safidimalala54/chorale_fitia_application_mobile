package com.fitia.choir;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ChoirApplicationTest {

    @Test
    void applicationEntryPointIsAvailable() {
        assertThat(ChoirApplication.class).isNotNull();
    }
}
