package com.fitia.choir.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest(properties = {
        "app.auth.secret=phase6-test-secret-at-least-thirty-two-bytes-long",
        "app.auth.bootstrap-email=phase6-admin@fitia.test",
        "app.auth.bootstrap-password=FitiaPhase6!2026",
        "app.storage.mode=local",
        "app.storage.local-root=target/test-storage"
})
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class PostgresApiIntegrationTest {

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:17-alpine")
            .withDatabaseName("fitia_integration")
            .withUsername("fitia_test")
            .withPassword("fitia_test");

    @DynamicPropertySource
    static void databaseProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void flywayCreatesTheSchemaAndSeedsTheCatalog() {
        assertThat(jdbc.queryForObject("select count(*) from flyway_schema_history where success", Integer.class))
                .isEqualTo(3);
        assertThat(jdbc.queryForObject("select count(*) from categories where deleted_at is null", Integer.class))
                .isEqualTo(4);
        assertThat(jdbc.queryForObject("select count(*) from songs where published and deleted_at is null", Integer.class))
                .isEqualTo(5);
    }

    @Test
    void publicCatalogAndSyncAreAccessibleWithoutAuthentication() throws Exception {
        mvc.perform(get("/api/public/songs").param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(header().exists("X-Request-Id"))
                .andExpect(jsonPath("$.totalElements").value(5));

        mvc.perform(get("/api/public/sync").param("cursor", "0").param("limit", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cursor").isNumber())
                .andExpect(jsonPath("$.categories.length()").value(4))
                .andExpect(jsonPath("$.songs.length()").value(5))
                .andExpect(jsonPath("$.events.length()").value(4));
    }

    @Test
    void adminRoutesRejectAnonymousRequestsAndAcceptAValidJwt() throws Exception {
        mvc.perform(get("/api/admin/dashboard"))
                .andExpect(status().isUnauthorized());

        String token = login();
        mvc.perform(get("/api/admin/dashboard").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.songs").value(5));

        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("phase6-admin@fitia.test"))
                .andExpect(jsonPath("$.role").value("SUPER_ADMIN"));
    }

    @Test
    void authenticatedPdfUploadIsValidatedStoredAndPubliclyReadable() throws Exception {
        String token = login();
        byte[] pdf = "%PDF-1.7\nFITIA integration test".getBytes(StandardCharsets.US_ASCII);
        MockMultipartFile file = new MockMultipartFile(
                "file", "partition-test.pdf", "application/pdf", pdf);

        String response = mvc.perform(multipart("/api/admin/songs/{songId}/assets",
                        "20000000-0000-0000-0000-000000000001")
                        .file(file)
                        .param("assetType", "PARTITION_PDF")
                        .param("pageCount", "1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mimeType").value("application/pdf"))
                .andExpect(jsonPath("$.checksum").value(org.hamcrest.Matchers.startsWith("sha256:")))
                .andReturn()
                .getResponse()
                .getContentAsString();
        String assetId = JsonPath.read(response, "$.id");

        mvc.perform(get("/api/public/assets/{assetId}/content", assetId))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(content().bytes(pdf))
                .andExpect(header().exists(HttpHeaders.ETAG));
    }

    private String login() throws Exception {
        String response = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "phase6-admin@fitia.test",
                                  "password": "FitiaPhase6!2026",
                                  "rememberMe": false
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(response, "$.accessToken");
    }
}
