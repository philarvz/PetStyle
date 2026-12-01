-- ================================================================
-- V3: catalogo de servicios (individuales + add-ons).
-- Precios en centavos para precision contable.
-- Seed con los ejemplos del documento de requerimientos (RF-SRV y
-- RF-PKG-05) - son datos de referencia, no catalogos fijos.
-- ================================================================

CREATE TABLE IF NOT EXISTS catalog_service (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    description   VARCHAR(400),
    category      VARCHAR(20)  NOT NULL,
    kind          VARCHAR(20)  NOT NULL DEFAULT 'INDIVIDUAL',
    status        VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    price_cents   INTEGER      NOT NULL CHECK (price_cents >= 0),
    duration_min  INTEGER      NOT NULL CHECK (duration_min >= 5),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_catalog_service_category CHECK (category IN
        ('HIGIENE','ESTILISMO','MANTO','CUIDADO','SPA','BASICO')),
    CONSTRAINT ck_catalog_service_kind     CHECK (kind IN ('INDIVIDUAL','ADDON')),
    CONSTRAINT ck_catalog_service_status   CHECK (status IN ('ACTIVE','INACTIVE','PROMO'))
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_catalog_service_name
    ON catalog_service (LOWER(name));

CREATE INDEX IF NOT EXISTS ix_catalog_service_kind_status
    ON catalog_service (kind, status);

-- ---- Seed de servicios individuales ----
INSERT INTO catalog_service (name, description, category, kind, status, price_cents, duration_min) VALUES
    ('Bano Hipoalergenico','Bano con shampoo hipoalergenico para pieles sensibles','HIGIENE','INDIVIDUAL','ACTIVE', 28000, 40),
    ('Corte de Raza',       'Corte segun estandar de raza',                              'ESTILISMO','INDIVIDUAL','ACTIVE', 42000, 60),
    ('Deslanado Profundo',  'Deslanado con maquinaria profesional',                      'MANTO','INDIVIDUAL','ACTIVE', 36000, 50),
    ('Limpieza Dental',     'Cepillado y aplicacion de enjuague especial',               'CUIDADO','INDIVIDUAL','ACTIVE', 18000, 20),
    ('Masaje Relajante',    'Masaje corporal post bano',                                 'SPA','INDIVIDUAL','ACTIVE',     15000, 15),
    ('Corte de Unas',       'Corte y limado de unas',                                    'BASICO','INDIVIDUAL','ACTIVE',   12000, 15)
ON CONFLICT ((LOWER(name))) DO NOTHING;

-- ---- Seed de add-ons (servicios adicionales) ----
INSERT INTO catalog_service (name, description, category, kind, status, price_cents, duration_min) VALUES
    ('Limpieza dental add-on','Agregado al paquete','CUIDADO','ADDON','ACTIVE', 18000, 10),
    ('Masaje relajante add-on','Agregado al paquete','SPA','ADDON','ACTIVE',    15000, 10),
    ('Corte de unas add-on','Agregado al paquete','BASICO','ADDON','ACTIVE',    12000, 10),
    ('Balsamo huellas','Proteccion para almohadillas','CUIDADO','ADDON','PROMO', 9500, 5)
ON CONFLICT ((LOWER(name))) DO NOTHING;
