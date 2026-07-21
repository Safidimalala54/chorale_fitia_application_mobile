package com.fitia.choir.sync.repository;

import com.fitia.choir.sync.entity.SyncChangeEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SyncChangeRepository extends JpaRepository<SyncChangeEntity, Long> {

    Page<SyncChangeEntity> findByRevisionGreaterThanOrderByRevisionAsc(long revision, Pageable pageable);
}

