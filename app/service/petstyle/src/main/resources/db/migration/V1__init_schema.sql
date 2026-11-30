-- ================================================================
-- V1: esqueleto inicial de la BD de PetStyle.
-- El modelo completo se va poblando en las fases 2..6 del plan.
-- Aqui solo dejamos la tabla de usuarios (necesaria para el login
-- stub) y la secuencia del codigo de reserva (RN-01).
-- ================================================================

CREATE TABLE IF NOT EXISTS app_user (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(40)  NOT NULL DEFAULT 'ESTILISTA',
    avatar_url    TEXT,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_app_user_role ON app_user(role);

-- Secuencia para el codigo de reserva RES-####
CREATE SEQUENCE IF NOT EXISTS reservation_code_seq START 1 INCREMENT 1;
