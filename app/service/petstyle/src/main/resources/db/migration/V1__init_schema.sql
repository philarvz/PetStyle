-- ================================================================
-- V1: esqueleto inicial de la BD de PetStyle (MySQL 8).
-- Deja la tabla de usuarios para el login stub. El codigo de
-- reserva (RN-01) se emitira con AUTO_INCREMENT cuando llegue la
-- tabla de reservaciones.
-- ================================================================

CREATE TABLE IF NOT EXISTS app_user (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(160) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(40)  NOT NULL DEFAULT 'ESTILISTA',
    avatar_url    VARCHAR(400),
    active        TINYINT(1)   NOT NULL DEFAULT 1,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY ux_app_user_email (email),
    KEY ix_app_user_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
