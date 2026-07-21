package com.fitia.choir.sync.service;

import java.util.UUID;

import com.fitia.choir.sync.entity.SyncChangeEntity;
import com.fitia.choir.sync.entity.SyncChangeType;
import com.fitia.choir.sync.entity.SyncEntityType;
import com.fitia.choir.sync.repository.SyncChangeRepository;
import org.springframework.stereotype.Service;

@Service
public class SyncChangeService {

    private final SyncChangeRepository repository;

    public SyncChangeService(SyncChangeRepository repository) {
        this.repository = repository;
    }

    public void upsert(SyncEntityType type, UUID id, long version) {
        repository.save(new SyncChangeEntity(type, id, SyncChangeType.UPSERT, version));
    }

    public void delete(SyncEntityType type, UUID id, long version) {
        repository.save(new SyncChangeEntity(type, id, SyncChangeType.DELETE, version));
    }
}
