package com.fitia.choir.storage;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@ConfigurationProperties("app.storage")
@Validated
public class StorageProperties {

    @Pattern(regexp = "local|minio")
    private String mode = "local";
    @NotBlank
    private String localRoot = "./storage";
    private final Minio minio = new Minio();

    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }
    public String getLocalRoot() { return localRoot; }
    public void setLocalRoot(String localRoot) { this.localRoot = localRoot; }
    public Minio getMinio() { return minio; }

    @AssertTrue(message = "MINIO_ENDPOINT, MINIO_ACCESS_KEY, MINIO_SECRET_KEY et MINIO_BUCKET sont requis en mode minio")
    public boolean isMinioConfigurationValid() {
        return !"minio".equals(mode)
                || isPresent(minio.endpoint)
                && isPresent(minio.accessKey)
                && isPresent(minio.secretKey)
                && isPresent(minio.bucket);
    }

    private static boolean isPresent(String value) {
        return value != null && !value.isBlank();
    }

    public static class Minio {
        private String endpoint;
        private String accessKey;
        private String secretKey;
        private String bucket = "fitia-choir";

        public String getEndpoint() { return endpoint; }
        public void setEndpoint(String endpoint) { this.endpoint = endpoint; }
        public String getAccessKey() { return accessKey; }
        public void setAccessKey(String accessKey) { this.accessKey = accessKey; }
        public String getSecretKey() { return secretKey; }
        public void setSecretKey(String secretKey) { this.secretKey = secretKey; }
        public String getBucket() { return bucket; }
        public void setBucket(String bucket) { this.bucket = bucket; }
    }
}
