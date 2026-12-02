-- ================================================================
-- V7: Etapas de seguimiento (RF-TRK / RF-TRD) para MySQL 8.
-- Una reservacion gana 4 etapas al hacer check-in. Aqui solo creamos
-- la tabla y una columna notified_at en reservation. El TrackingService
-- es el responsable de poblar las etapas al vuelo.
-- ================================================================

CREATE TABLE IF NOT EXISTS reservation_stage (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    reservation_id BIGINT       NOT NULL,
    position       INT          NOT NULL,
    name           VARCHAR(60)  NOT NULL,
    status         VARCHAR(20)  NOT NULL DEFAULT 'PENDIENTE',
    planned_at     DATETIME(6),
    started_at     DATETIME(6),
    completed_at   DATETIME(6),
    notes          VARCHAR(400),
    created_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY ux_reservation_stage_pos (reservation_id, position),
    KEY ix_reservation_stage_status (status),
    CONSTRAINT fk_rs_reservation FOREIGN KEY (reservation_id)
        REFERENCES reservation (id) ON DELETE CASCADE,
    CONSTRAINT ck_reservation_stage_status
        CHECK (status IN ('PENDIENTE','EN_CURSO','LISTO'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

ALTER TABLE reservation
    ADD COLUMN notified_at DATETIME(6) NULL;
