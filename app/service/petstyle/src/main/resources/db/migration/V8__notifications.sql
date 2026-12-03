-- ================================================================
-- V8: Bitacora de avisos enviados al tutor para MySQL 8.
-- Cada vez que se "notifica" una reservacion LISTA se guarda una
-- fila: canal usado (email/whatsapp), destino, status del envio,
-- cuerpo del mensaje y, si fallo, el error.
-- ================================================================

CREATE TABLE IF NOT EXISTS notification (
    id              BIGINT       NOT NULL AUTO_INCREMENT,
    reservation_id  BIGINT       NOT NULL,
    tutor_id        BIGINT       NOT NULL,
    channel         VARCHAR(20)  NOT NULL,
    status          VARCHAR(20)  NOT NULL,
    target          VARCHAR(160),
    subject         VARCHAR(200),
    body            VARCHAR(2000),
    error_message   VARCHAR(500),
    sent_at         DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY ix_notification_reservation (reservation_id, sent_at),
    KEY ix_notification_tutor (tutor_id, sent_at),
    CONSTRAINT fk_notification_reservation FOREIGN KEY (reservation_id)
        REFERENCES reservation (id) ON DELETE CASCADE,
    CONSTRAINT fk_notification_tutor FOREIGN KEY (tutor_id)
        REFERENCES tutor (id) ON DELETE CASCADE,
    CONSTRAINT ck_notification_channel
        CHECK (channel IN ('EMAIL','WHATSAPP')),
    CONSTRAINT ck_notification_status
        CHECK (status IN ('SENT','FAILED','SKIPPED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
