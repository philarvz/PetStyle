-- ================================================================
-- V5: Directorio de clientes (RF-CLI) para MySQL 8.
-- Tutor con una o mas mascotas y una membresia opcional. El paquete
-- habitual apunta al catalogo para sugerir "Plan habitual" en la
-- columna del directorio. El email del tutor es unico pero puede ser
-- NULL (MySQL admite multiples NULL en UNIQUE sin violar restriccion).
-- ================================================================

CREATE TABLE IF NOT EXISTS tutor (
    id                  BIGINT       NOT NULL AUTO_INCREMENT,
    name                VARCHAR(120) NOT NULL,
    phone               VARCHAR(20),
    email               VARCHAR(160),
    membership          VARCHAR(20)  NOT NULL DEFAULT 'NONE',
    habitual_package_id BIGINT,
    created_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY ux_tutor_email (email),
    CONSTRAINT fk_tutor_habitual_package FOREIGN KEY (habitual_package_id)
        REFERENCES catalog_package (id) ON DELETE SET NULL,
    CONSTRAINT ck_tutor_membership CHECK (membership IN
        ('NONE', 'ACTIVA', 'MENSUAL_VIP', 'QUINCENAL'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS pet (
    id              BIGINT       NOT NULL AUTO_INCREMENT,
    tutor_id        BIGINT       NOT NULL,
    name            VARCHAR(80)  NOT NULL,
    species         VARCHAR(20)  NOT NULL DEFAULT 'DOG',
    breed           VARCHAR(80),
    birth_date      DATE,
    photo_url       VARCHAR(400),
    care_notes      VARCHAR(500),
    grooming_prefs  VARCHAR(400),
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY ix_pet_tutor (tutor_id),
    CONSTRAINT fk_pet_tutor FOREIGN KEY (tutor_id) REFERENCES tutor (id) ON DELETE CASCADE,
    CONSTRAINT ck_pet_species CHECK (species IN ('DOG','CAT','OTHER'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ---- Seed de tutores observados en el prototipo ----

INSERT IGNORE INTO tutor (name, phone, email, membership, habitual_package_id)
SELECT 'Mariana Gomez',  '+52 55 1234 5678', 'mariana.gomez@correo.mx',    'MENSUAL_VIP', p.id FROM catalog_package p WHERE p.name = 'Spa Royal';

INSERT IGNORE INTO tutor (name, phone, email, membership, habitual_package_id)
SELECT 'Andrea Navarro', '+52 55 2345 6789', 'andrea.navarro@correo.mx',   'QUINCENAL',   p.id FROM catalog_package p WHERE p.name = 'Bano Suave';

INSERT IGNORE INTO tutor (name, phone, email, membership, habitual_package_id)
SELECT 'Carlos Mendez',  '+52 55 3456 7890', 'carlos.mendez@correo.mx',    'ACTIVA',      p.id FROM catalog_package p WHERE p.name = 'Deslanado Pro';

INSERT IGNORE INTO tutor (name, phone, email, membership, habitual_package_id)
VALUES ('Lucia Fernandez', '+52 55 4567 8901', 'lucia.fernandez@correo.mx', 'NONE', NULL);

-- ---- Seed de mascotas ----

INSERT INTO pet (tutor_id, name, species, breed, birth_date, care_notes, grooming_prefs)
SELECT t.id, 'Coco', 'DOG', 'Poodle', DATE '2022-04-10',
       'Piel sensible, usar shampoo hipoalergenico',
       'Corte redondo, dejar orejas largas'
FROM tutor t
WHERE t.email = 'mariana.gomez@correo.mx'
  AND NOT EXISTS (SELECT 1 FROM pet p2 WHERE p2.tutor_id = t.id AND p2.name = 'Coco');

INSERT INTO pet (tutor_id, name, species, breed, birth_date, care_notes, grooming_prefs)
SELECT t.id, 'Luna', 'DOG', 'Golden Retriever', DATE '2021-07-22',
       NULL,
       'Secado con aire tibio, cepillado largo'
FROM tutor t
WHERE t.email = 'andrea.navarro@correo.mx'
  AND NOT EXISTS (SELECT 1 FROM pet p2 WHERE p2.tutor_id = t.id AND p2.name = 'Luna');

INSERT INTO pet (tutor_id, name, species, breed, birth_date, care_notes, grooming_prefs)
SELECT t.id, 'Bruno', 'DOG', 'Labrador', DATE '2020-11-05',
       'Alergia a perfumes fuertes',
       'Bano suave y corte de unas'
FROM tutor t
WHERE t.email = 'carlos.mendez@correo.mx'
  AND NOT EXISTS (SELECT 1 FROM pet p2 WHERE p2.tutor_id = t.id AND p2.name = 'Bruno');

INSERT INTO pet (tutor_id, name, species, breed, birth_date, care_notes, grooming_prefs)
SELECT t.id, 'Milo', 'CAT', 'British Shorthair', DATE '2023-02-18',
       NULL,
       'Cepillado delicado, sin secadora'
FROM tutor t
WHERE t.email = 'lucia.fernandez@correo.mx'
  AND NOT EXISTS (SELECT 1 FROM pet p2 WHERE p2.tutor_id = t.id AND p2.name = 'Milo');
