-- ================================================================
-- V10: Flujo de contrasenas (primer login + olvide mi contrasena).
-- Agrega el flag must_change_password y campos para el codigo de
-- recuperacion. Resetea todas las cuentas existentes a admin123 para
-- que puedan usarse mientras se termina de integrar el envio de correo
-- real; admin y valentina conservan must_change=0 (son los dos accesos
-- de prueba del handoff) y el resto queda forzado a cambiar.
-- ================================================================

ALTER TABLE app_user
    ADD COLUMN must_change_password      BOOLEAN       NOT NULL DEFAULT 0,
    ADD COLUMN password_reset_code       VARCHAR(10),
    ADD COLUMN password_reset_expires_at DATETIME(6);

-- BCrypt de "admin123" (mismo hash que usan los seeds originales).
UPDATE app_user
SET password_hash = '$2y$10$2pUcwLiVIz8WmvEeQq.b/.GvIJeTfTALOUw3O83idZzjtB7SEmsom',
    must_change_password = CASE
        WHEN email IN ('admin@petstyle.mx', 'valentina.ruiz@petstyle.mx') THEN 0
        ELSE 1
    END,
    password_reset_code = NULL,
    password_reset_expires_at = NULL;
