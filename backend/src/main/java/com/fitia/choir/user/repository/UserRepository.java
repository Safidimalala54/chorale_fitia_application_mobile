package com.fitia.choir.user.repository;

import java.util.Optional;
import java.util.UUID;

import com.fitia.choir.user.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<UserEntity, UUID> {

    Optional<UserEntity> findByEmailIgnoreCase(String email);
}

