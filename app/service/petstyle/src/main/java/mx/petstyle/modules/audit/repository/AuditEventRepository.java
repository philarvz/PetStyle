package mx.petstyle.modules.audit.repository;

import mx.petstyle.modules.audit.model.AuditEvent;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface AuditEventRepository extends JpaRepository<AuditEvent, Long> {

    /**
     * Busqueda con filtros opcionales (los nulos se ignoran). La fecha
     * `from`/`to` se compara contra occurredAt y actua como ventana.
     */
    @Query("""
            SELECT a FROM AuditEvent a
            LEFT JOIN FETCH a.actor
            WHERE (:entityType IS NULL OR a.entityType = :entityType)
              AND (:entityId IS NULL OR a.entityId = :entityId)
              AND (:action IS NULL OR a.action = :action)
              AND (:actorEmail IS NULL OR LOWER(a.actorEmail) LIKE LOWER(CONCAT('%', :actorEmail, '%')))
              AND (:from IS NULL OR a.occurredAt >= :from)
              AND (:to IS NULL OR a.occurredAt < :to)
            ORDER BY a.occurredAt DESC
            """)
    Page<AuditEvent> search(@Param("entityType") String entityType,
                            @Param("entityId") Long entityId,
                            @Param("action") String action,
                            @Param("actorEmail") String actorEmail,
                            @Param("from") LocalDateTime from,
                            @Param("to") LocalDateTime to,
                            Pageable pageable);
}
