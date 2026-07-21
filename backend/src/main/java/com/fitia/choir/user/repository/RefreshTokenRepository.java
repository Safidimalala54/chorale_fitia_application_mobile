package com.fitia.choir.user.repository;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import com.fitia.choir.user.entity.RefreshTokenEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

public interface RefreshTokenRepository extends JpaRepository<RefreshTokenEntity, UUID> {

    Optional<RefreshTokenEntity> findByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select token from RefreshTokenEntity token join fetch token.user where token.tokenHash = :tokenHash")
    Optional<RefreshTokenEntity> findLockedByTokenHash(String tokenHash);

    @Modifying
    @Query("delete from RefreshTokenEntity token where token.expiresAt < :cutoff or token.revokedAt is not null")
    int deleteExpiredOrRevoked(Instant cutoff);
}
