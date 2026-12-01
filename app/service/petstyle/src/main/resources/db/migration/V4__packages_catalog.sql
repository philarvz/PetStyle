-- ================================================================
-- V4: catalogo de paquetes (RF-PKG) para MySQL 8.
-- Un paquete agrupa varios catalog_service (kind=INDIVIDUAL) y tiene
-- su propio precio y duracion. featured=TRUE lo resalta en la UI
-- con borde primary (RF-PKG-03).
-- ================================================================

CREATE TABLE IF NOT EXISTS catalog_package (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    name          VARCHAR(120) NOT NULL,
    description   VARCHAR(400),
    label         VARCHAR(20)  NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    price_cents   INT          NOT NULL,
    duration_min  INT          NOT NULL,
    featured      TINYINT(1)   NOT NULL DEFAULT 0,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY ux_catalog_package_name (name),
    CONSTRAINT ck_catalog_package_label  CHECK (label IN
        ('ESENCIAL','POPULAR','DOBLE_CAPA','PREMIUM')),
    CONSTRAINT ck_catalog_package_status CHECK (status IN ('ACTIVE','INACTIVE','PROMO')),
    CONSTRAINT ck_catalog_package_price  CHECK (price_cents >= 0),
    CONSTRAINT ck_catalog_package_duration CHECK (duration_min >= 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS catalog_package_item (
    id          BIGINT NOT NULL AUTO_INCREMENT,
    package_id  BIGINT NOT NULL,
    service_id  BIGINT NOT NULL,
    quantity    INT    NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    UNIQUE KEY ux_package_item (package_id, service_id),
    KEY ix_catalog_package_item_service (service_id),
    CONSTRAINT fk_cpi_package FOREIGN KEY (package_id) REFERENCES catalog_package (id) ON DELETE CASCADE,
    CONSTRAINT fk_cpi_service FOREIGN KEY (service_id) REFERENCES catalog_service (id) ON DELETE RESTRICT,
    CONSTRAINT ck_cpi_quantity CHECK (quantity >= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ---- Seed de paquetes observados en el prototipo ----
INSERT IGNORE INTO catalog_package (name, description, label, status, price_cents, duration_min, featured) VALUES
    ('Bano Suave',    'Bano, cepillado y secado basico',           'ESENCIAL',   'ACTIVE', 39000, 45, 0),
    ('Spa Royal',     'Experiencia spa completa con aromaterapia', 'POPULAR',    'ACTIVE', 78000, 90, 1),
    ('Deslanado Pro', 'Deslanado profundo y corte de raza',        'DOBLE_CAPA', 'ACTIVE', 54000, 60, 0);

-- ---- Items por paquete, resueltos por nombre (independiente de IDs) ----

-- Bano Suave: Bano Hipoalergenico + Corte de Unas
INSERT IGNORE INTO catalog_package_item (package_id, service_id, quantity)
SELECT p.id, s.id, 1
FROM catalog_package p
JOIN catalog_service s ON s.name IN ('Bano Hipoalergenico', 'Corte de Unas')
WHERE p.name = 'Bano Suave';

-- Spa Royal: Bano Hipoalergenico + Masaje Relajante + Limpieza Dental
INSERT IGNORE INTO catalog_package_item (package_id, service_id, quantity)
SELECT p.id, s.id, 1
FROM catalog_package p
JOIN catalog_service s ON s.name IN ('Bano Hipoalergenico', 'Masaje Relajante', 'Limpieza Dental')
WHERE p.name = 'Spa Royal';

-- Deslanado Pro: Bano Hipoalergenico + Deslanado Profundo + Corte de Raza
INSERT IGNORE INTO catalog_package_item (package_id, service_id, quantity)
SELECT p.id, s.id, 1
FROM catalog_package p
JOIN catalog_service s ON s.name IN ('Bano Hipoalergenico', 'Deslanado Profundo', 'Corte de Raza')
WHERE p.name = 'Deslanado Pro';
