package com.fitia.choir.common.api;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class ApiStatusControllerTest {

    private final ApiStatusController controller = new ApiStatusController();

    @Test
    void returnsAHealthyPublicStatus() {
        var response = controller.status();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().status()).isEqualTo("ok");
        assertThat(response.getBody().timestamp()).isNotNull();
    }
}

