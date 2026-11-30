-- ================================================================
-- V2: constraint del rol + usuario administrador inicial.
-- Hash BCrypt (cost=10) de "admin123". Cambialo en cuanto puedas.
-- ================================================================

ALTER TABLE app_user
    ADD CONSTRAINT ck_app_user_role
    CHECK (role IN ('ADMIN', 'ESTILISTA_LIDER', 'ESTILISTA', 'RECEPCION'));

INSERT INTO app_user (name, email, password_hash, role, active)
VALUES (
    'Admin PetStyle',
    'admin@petstyle.mx',
    '$2y$10$2pUcwLiVIz8WmvEeQq.b/.GvIJeTfTALOUw3O83idZzjtB7SEmsom',
    'ADMIN',
    TRUE
)
ON CONFLICT (email) DO NOTHING;

-- Un estilista lider de ejemplo con la misma clave (admin123)
-- para probar el RBAC en fases siguientes.
INSERT INTO app_user (name, email, password_hash, role, active)
VALUES (
    'Valentina Ruiz',
    'valentina.ruiz@petstyle.mx',
    '$2y$10$2pUcwLiVIz8WmvEeQq.b/.GvIJeTfTALOUw3O83idZzjtB7SEmsom',
    'ESTILISTA_LIDER',
    TRUE
)
ON CONFLICT (email) DO NOTHING;
