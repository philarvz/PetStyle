-- ================================================================
-- V4: catalogo de paquetes (RF-PKG).
-- Un paquete agrupa varios catalog_service (kind=INDIVIDUAL) y tiene
-- su propio precio y duracion. featured=TRUE lo resalta en la UI
-- con borde primary (RF-PKG-03).
-- ================================================================

CREATE TABLE IF NOT EXISTS catalog_package (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    description   VARCHAR(400),
    label         VARCHAR(20)  NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    price_cents   INTEGER      NOT NULL CHECK (price_cents >= 0),
    duration_min  INTEGER      NOT NULL CHECK (duration_min >= 5),
    featured      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_catalog_package_label  CHECK (label IN
        ('ESENCIAL','POPULAR','DOBLE_CAPA','PREMIUM')),
    CONSTRAINT ck_catalog_package_status CHECK (status IN ('ACTIVE','INACTIVE','PROMO'))
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_catalog_package_name
    ON catalog_package (LOWER(name));

CREATE TABLE IF NOT EXISTS catalog_package_item (
    id          BIGSERIAL PRIMARY KEY,
    package_id  BIGINT NOT NULL REFERENCES catalog_package(id) ON DELETE CASCADE,
    service_id  BIGINT NOT NULL REFERENCES catalog_service(id) ON DELETE RESTRICT,
    quantity    INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    CONSTRAINT ux_package_item UNIQUE (package_id, service_id)
);

CREATE INDEX IF NOT EXISTS ix_catalog_package_item_service
    ON catalog_package_item (service_id);

-- ---- Seed de paquetes observados en el prototipo ----

INSERT INTO catalog_package (name, description, label, status, price_cents, duration_min, featured)
VALUES
    ('Bano Suave', 'Bano, cepillado y secado basico',           'ESENCIAL',   'ACTIVE', 39000, 45, FALSE),
    ('Spa Royal',  'Experiencia spa completa con aromaterapia', 'POPULAR',    'ACTIVE', 78000, 90, TRUE),
    ('Deslanado Pro', 'Deslanado profundo y corte de raza',     'DOBLE_CAPA', 'ACTIVE', 54000, 60, FALSE)
ON CONFLICT ((LOWER(name))) DO NOTHING;

-- ---- Items por paquete, resueltos por nombre (independiente de IDs) ----

-- Bano Suave: Bano Hipoalergenico + Corte de Unas
INSERT INTO catalog_package_item (package_id, service_id, quantity)
SELECT p.id, s.id, 1
FROM catalog_package p, catalog_service s
WHERE LOWER(p.name) = 'bano suave'
  AND LOWER(s.name) IN ('bano hipoalergenico', 'corte de unas')
ON CONFLICT (package_id, service_id) DO NOTHING;

-- Spa Royal: Bano Hipoalergenico + Masaje Relajante + Limpieza Dental
INSERT INTO catalog_package_item (package_id, service_id, quantity)
SELECT p.id, s.id, 1
FROM catalog_package p, catalog_service s
WHERE LOWER(p.name) = 'spa royal'
  AND LOWER(s.name) IN ('bano hipoalergenico', 'masaje relajante', 'limpieza dental')
ON CONFLICT (package_id, service_id) DO NOTHING;

-- Deslanado Pro: Bano Hipoalergenico + Deslanado Profundo + Corte de Raza
INSERT INTO catalog_package_item (package_id, service_id, quantity)
SELECT p.id, s.id, 1
FROM catalog_package p, catalog_service s
WHERE LOWER(p.name) = 'deslanado pro'
  AND LOWER(s.name) IN ('bano hipoalergenico', 'deslanado profundo', 'corte de raza')
ON CONFLICT (package_id, service_id) DO NOTHING;
