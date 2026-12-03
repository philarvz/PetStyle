-- ================================================================
-- V9: Bitacora de auditoria.
-- Cada accion relevante (crear/editar reservacion, check-in, avanzar
-- etapa, avisar al tutor, entregar, login) deja una fila con quien
-- la hizo, sobre que entidad, un resumen humano y metadata opcional
-- (JSON serializado como texto) para troubleshooting.
-- ================================================================

CREATE TABLE IF NOT EXISTS audit_event (
    id              BIGINT        NOT NULL AUTO_INCREMENT,
    occurred_at     DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    actor_user_id   BIGINT,
    actor_email     VARCHAR(160),
    action          VARCHAR(40)   NOT NULL,
    entity_type     VARCHAR(40)   NOT NULL,
    entity_id       BIGINT,
    summary         VARCHAR(400),
    metadata        VARCHAR(2000),
    created_at      DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at      DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY ix_audit_entity (entity_type, entity_id, occurred_at),
    KEY ix_audit_actor (actor_email, occurred_at),
    KEY ix_audit_action (action, occurred_at),
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id)
        REFERENCES app_user (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
