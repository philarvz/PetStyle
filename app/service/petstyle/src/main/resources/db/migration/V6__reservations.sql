-- ================================================================
-- V6: Reservaciones por estacion (RF-RSV §5.2) para MySQL 8.
-- Crea estaciones, estilistas, reservaciones y addons. Las reservas
-- seed se asientan sobre CURRENT_DATE() para que al arrancar en frio
-- la vista "Reservaciones por estacion" muestre datos de hoy.
-- El code RES-#### se asigna post-insert con UPDATE basado en id
-- para cumplir RN-01 (unico y secuencial) sin tabla de secuencia.
-- ================================================================

CREATE TABLE IF NOT EXISTS stylist (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    user_id    BIGINT,
    name       VARCHAR(120) NOT NULL,
    photo_url  VARCHAR(400),
    active     TINYINT(1)   NOT NULL DEFAULT 1,
    created_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY ux_stylist_user (user_id),
    CONSTRAINT fk_stylist_user FOREIGN KEY (user_id)
        REFERENCES app_user (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS station (
    id                 BIGINT       NOT NULL AUTO_INCREMENT,
    name               VARCHAR(60)  NOT NULL,
    position           INT          NOT NULL,
    active             TINYINT(1)   NOT NULL DEFAULT 1,
    opening_time       TIME         NOT NULL,
    closing_time       TIME         NOT NULL,
    default_stylist_id BIGINT,
    created_at         DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at         DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY ux_station_name (name),
    KEY ix_station_position (position),
    CONSTRAINT fk_station_default_stylist FOREIGN KEY (default_stylist_id)
        REFERENCES stylist (id) ON DELETE SET NULL,
    CONSTRAINT ck_station_schedule CHECK (opening_time < closing_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS reservation (
    id               BIGINT        NOT NULL AUTO_INCREMENT,
    code             VARCHAR(16),
    pet_id           BIGINT        NOT NULL,
    station_id       BIGINT        NOT NULL,
    stylist_id       BIGINT        NOT NULL,
    base_kind        VARCHAR(10)   NOT NULL,
    base_package_id  BIGINT,
    base_service_id  BIGINT,
    start_at         DATETIME(6)   NOT NULL,
    end_at           DATETIME(6)   NOT NULL,
    status           VARCHAR(20)   NOT NULL DEFAULT 'PENDIENTE',
    total_cents      INT           NOT NULL,
    notes            VARCHAR(400),
    created_at       DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at       DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY ux_reservation_code (code),
    KEY ix_reservation_station_day (station_id, start_at),
    KEY ix_reservation_status (status),
    CONSTRAINT fk_reservation_pet     FOREIGN KEY (pet_id)          REFERENCES pet (id)              ON DELETE RESTRICT,
    CONSTRAINT fk_reservation_station FOREIGN KEY (station_id)      REFERENCES station (id)          ON DELETE RESTRICT,
    CONSTRAINT fk_reservation_stylist FOREIGN KEY (stylist_id)      REFERENCES stylist (id)          ON DELETE RESTRICT,
    CONSTRAINT fk_reservation_pkg     FOREIGN KEY (base_package_id) REFERENCES catalog_package (id)  ON DELETE RESTRICT,
    CONSTRAINT fk_reservation_svc     FOREIGN KEY (base_service_id) REFERENCES catalog_service (id)  ON DELETE RESTRICT,
    CONSTRAINT ck_reservation_kind    CHECK (base_kind IN ('PACKAGE','SERVICE')),
    CONSTRAINT ck_reservation_status  CHECK (status IN
        ('PENDIENTE','CONFIRMADA','EN_CURSO','LISTA','ENTREGADA','CANCELADA','NO_SHOW')),
    CONSTRAINT ck_reservation_range   CHECK (end_at > start_at),
    CONSTRAINT ck_reservation_base    CHECK (
        (base_kind = 'PACKAGE' AND base_package_id IS NOT NULL AND base_service_id IS NULL)
        OR
        (base_kind = 'SERVICE' AND base_service_id IS NOT NULL AND base_package_id IS NULL)
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS reservation_addon (
    id             BIGINT NOT NULL AUTO_INCREMENT,
    reservation_id BIGINT NOT NULL,
    service_id     BIGINT NOT NULL,
    price_cents    INT    NOT NULL,
    duration_min   INT    NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY ux_reservation_addon (reservation_id, service_id),
    KEY ix_reservation_addon_service (service_id),
    CONSTRAINT fk_ra_reservation FOREIGN KEY (reservation_id)
        REFERENCES reservation (id) ON DELETE CASCADE,
    CONSTRAINT fk_ra_service FOREIGN KEY (service_id)
        REFERENCES catalog_service (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ---- Seed de estilistas (Valentina ya es usuario ESTILISTA_LIDER) ----
INSERT IGNORE INTO stylist (user_id, name, photo_url, active)
SELECT u.id, 'Valentina Ruiz', NULL, 1 FROM app_user u WHERE u.email = 'valentina.ruiz@petstyle.mx';

INSERT IGNORE INTO stylist (user_id, name, photo_url, active) VALUES
    (NULL, 'Diego Hernandez', NULL, 1),
    (NULL, 'Sofia Mora',      NULL, 1);

-- ---- Seed de estaciones (3 columnas del prototipo) ----
INSERT IGNORE INTO station (name, position, active, opening_time, closing_time, default_stylist_id)
SELECT 'Estacion 1', 1, 1, '09:00:00', '19:00:00', s.id FROM stylist s WHERE s.name = 'Valentina Ruiz';

INSERT IGNORE INTO station (name, position, active, opening_time, closing_time, default_stylist_id)
SELECT 'Estacion 2', 2, 1, '09:00:00', '19:00:00', s.id FROM stylist s WHERE s.name = 'Diego Hernandez';

INSERT IGNORE INTO station (name, position, active, opening_time, closing_time, default_stylist_id)
SELECT 'Estacion 3', 3, 1, '09:00:00', '19:00:00', s.id FROM stylist s WHERE s.name = 'Sofia Mora';

-- ---- Seed de reservaciones para hoy ----
-- Coco · Spa Royal en Estacion 1 (09:30–11:00) PENDIENTE
INSERT INTO reservation
    (code, pet_id, station_id, stylist_id, base_kind, base_package_id, start_at, end_at, status, total_cents, notes)
SELECT NULL, p.id, st.id, sty.id, 'PACKAGE', pkg.id,
       TIMESTAMP(CURRENT_DATE(), '09:30:00'),
       TIMESTAMP(CURRENT_DATE(), '11:00:00'),
       'PENDIENTE', pkg.price_cents, 'Shampoo hipoalergenico'
FROM pet p
JOIN station st ON st.name = 'Estacion 1'
JOIN stylist sty ON sty.name = 'Valentina Ruiz'
JOIN catalog_package pkg ON pkg.name = 'Spa Royal'
WHERE p.name = 'Coco'
  AND NOT EXISTS (SELECT 1 FROM reservation r WHERE r.pet_id = p.id AND r.start_at = TIMESTAMP(CURRENT_DATE(), '09:30:00'));

-- Bruno · Bano Suave en Estacion 2 (10:00–10:45) CONFIRMADA
INSERT INTO reservation
    (code, pet_id, station_id, stylist_id, base_kind, base_package_id, start_at, end_at, status, total_cents, notes)
SELECT NULL, p.id, st.id, sty.id, 'PACKAGE', pkg.id,
       TIMESTAMP(CURRENT_DATE(), '10:00:00'),
       TIMESTAMP(CURRENT_DATE(), '10:45:00'),
       'CONFIRMADA', pkg.price_cents, NULL
FROM pet p
JOIN station st ON st.name = 'Estacion 2'
JOIN stylist sty ON sty.name = 'Diego Hernandez'
JOIN catalog_package pkg ON pkg.name = 'Bano Suave'
WHERE p.name = 'Bruno'
  AND NOT EXISTS (SELECT 1 FROM reservation r WHERE r.pet_id = p.id AND r.start_at = TIMESTAMP(CURRENT_DATE(), '10:00:00'));

-- Luna · Deslanado Pro en Estacion 3 (11:00–12:00) PENDIENTE con addon
INSERT INTO reservation
    (code, pet_id, station_id, stylist_id, base_kind, base_package_id, start_at, end_at, status, total_cents, notes)
SELECT NULL, p.id, st.id, sty.id, 'PACKAGE', pkg.id,
       TIMESTAMP(CURRENT_DATE(), '11:00:00'),
       TIMESTAMP(CURRENT_DATE(), '12:20:00'),
       'PENDIENTE', pkg.price_cents + addon.price_cents, 'Secado con aire tibio'
FROM pet p
JOIN station st ON st.name = 'Estacion 3'
JOIN stylist sty ON sty.name = 'Sofia Mora'
JOIN catalog_package pkg ON pkg.name = 'Deslanado Pro'
JOIN catalog_service addon ON addon.name = 'Corte de Unas'
WHERE p.name = 'Luna'
  AND NOT EXISTS (SELECT 1 FROM reservation r WHERE r.pet_id = p.id AND r.start_at = TIMESTAMP(CURRENT_DATE(), '11:00:00'));

-- Addon del tercer registro (Corte de Unas en la reserva de Luna)
INSERT IGNORE INTO reservation_addon (reservation_id, service_id, price_cents, duration_min)
SELECT r.id, s.id, s.price_cents, s.duration_min
FROM reservation r
JOIN pet p ON p.id = r.pet_id AND p.name = 'Luna'
JOIN catalog_service s ON s.name = 'Corte de Unas'
WHERE r.start_at = TIMESTAMP(CURRENT_DATE(), '11:00:00');

-- Rellena el code RES-#### para seeds ya insertadas sin colisionar con el
-- backend (que tambien asigna code en el primer save).
UPDATE reservation SET code = CONCAT('RES-', LPAD(id, 4, '0')) WHERE code IS NULL;
