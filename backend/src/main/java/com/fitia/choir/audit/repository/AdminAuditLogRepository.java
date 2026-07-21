package com.fitia.choir.audit.repository;

import com.fitia.choir.audit.entity.AdminAuditLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdminAuditLogRepository extends JpaRepository<AdminAuditLogEntity, Long> {
}
