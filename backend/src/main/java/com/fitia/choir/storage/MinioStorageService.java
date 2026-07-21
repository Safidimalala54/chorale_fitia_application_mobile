package com.fitia.choir.storage;

import java.io.IOException;
import java.io.InputStream;

import io.minio.BucketExistsArgs;
import io.minio.GetObjectArgs;
import io.minio.GetObjectResponse;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import io.minio.StatObjectArgs;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

@Service
@ConditionalOnProperty(name = "app.storage.mode", havingValue = "minio")
public class MinioStorageService implements StorageService {

    private final MinioClient client;
    private final String bucket;

    public MinioStorageService(StorageProperties properties) {
        StorageProperties.Minio config = properties.getMinio();
        if (isBlank(config.getEndpoint()) || isBlank(config.getAccessKey()) || isBlank(config.getSecretKey())) {
            throw new IllegalStateException("La configuration MinIO est incomplète.");
        }
        this.bucket = config.getBucket();
        this.client = MinioClient.builder()
                .endpoint(config.getEndpoint())
                .credentials(config.getAccessKey(), config.getSecretKey())
                .build();
        try {
            if (!client.bucketExists(BucketExistsArgs.builder().bucket(bucket).build())) {
                client.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
            }
        } catch (Exception exception) {
            throw new IllegalStateException("Impossible d'initialiser le bucket MinIO.", exception);
        }
    }

    @Override
    public void store(String key, InputStream inputStream, long contentLength, String contentType) throws IOException {
        try {
            client.putObject(PutObjectArgs.builder()
                    .bucket(bucket)
                    .object(key)
                    .contentType(contentType)
                    .stream(inputStream, contentLength, -1L)
                    .build());
        } catch (Exception exception) {
            throw new IOException("Impossible de stocker le fichier dans MinIO.", exception);
        }
    }

    @Override
    public StorageObject load(String key) throws IOException {
        try {
            long size = client.statObject(StatObjectArgs.builder().bucket(bucket).object(key).build()).size();
            GetObjectResponse response = client.getObject(
                    GetObjectArgs.builder().bucket(bucket).object(key).build());
            return new StorageObject(response, size);
        } catch (Exception exception) {
            throw new IOException("Impossible de lire le fichier dans MinIO.", exception);
        }
    }

    @Override
    public void delete(String key) throws IOException {
        try {
            client.removeObject(RemoveObjectArgs.builder().bucket(bucket).object(key).build());
        } catch (Exception exception) {
            throw new IOException("Impossible de supprimer le fichier dans MinIO.", exception);
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
