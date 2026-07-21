package com.fitia.choir.storage;

import java.io.IOException;
import java.io.InputStream;

public interface StorageService {
    void store(String key, InputStream inputStream, long contentLength, String contentType) throws IOException;
    StorageObject load(String key) throws IOException;
    void delete(String key) throws IOException;
}
