package com.fitia.choir.storage;

import java.io.InputStream;

public record StorageObject(InputStream inputStream, long contentLength) {
}
