-- ================================================================
-- V5: Directorio de clientes (RF-CLI).
-- Tutor con una o mas mascotas y una membresia opcional. El paquete
-- habitual apunta al catalogo para sugerir "Plan habitual" en la
-- columna del directorio.
-- ================================================================

CREATE TABLE IF NOT EXISTS tutor (
    id                  BIGSERIAL PRIMARY KEY,
    name                VARCHAR(120) NOT NULL,
    phone               VARCHAR(20),
    email               VARCHAR(160),
    membership          VARCHAR(20)  NOT NULL DEFAULT 'NONE',
    habitual_package_id BIGINT       REFERENCES catalog_package(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_tutor_membership CHECK (membership IN
        ('NONE', 'ACTIVA', 'MENSUAL_VIP', 'QUINCENAL'))
);

-- Indice partial: solo tutores con email guardado deben ser unicos
-- (NULL permitido para los tutores que todavia no dieron correo).
CREATE UNIQUE INDEX IF NOT EXISTS ux_tutor_email
    ON tutor (LOWER(email)) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS pet (
    id              BIGSERIAL PRIMARY KEY,
    tutor_id        BIGINT       NOT NULL REFERENCES tutor(id) ON DELETE CASCADE,
    name            VARCHAR(80)  NOT NULL,
    species         VARCHAR(20)  NOT NULL DEFAULT 'DOG',
    breed           VARCHAR(80),
    birth_date      DATE,
    photo_url       VARCHAR(400),
    care_notes      VARCHAR(500),
    grooming_prefs  VARCHAR(400),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_pet_species CHECK (species IN ('DOG','CAT','OTHER'))
);

CREATE INDEX IF NOT EXISTS ix_pet_tutor ON pet (tutor_id);

-- ---- Seed de tutores observados en el prototipo ----
-- Se usa WHERE NOT EXISTS porque el indice de email es parcial y
-- Postgres no acepta ON CONFLICT contra indices filtrados.

INSERT INTO tutor (name, phone, email, membership, habitual_package_id)
SELECT 'Mariana Gomez', '+52 55 1234 5678', 'mariana.gomez@correo.mx', 'MENSUAL_VIP', p.id
FROM catalog_package p
WHERE LOWER(p.name) = 'spa royal'
  AND NOT EXISTS (SELECT 1 FROM tutor WHERE LOWER(email) = 'mariana.gomez@correo.mx');

INSERT INTO tutor (name, phone, email, membership, habitual_package_id)
SELECT 'Andrea Navarro', '+52 55 2345 6789', 'andrea.navarro@correo.mx', 'QUINCENAL', p.id
FROM catalog_package p
WHERE LOWER(p.name) = 'bano suave'
  AND NOT EXISTS (SELECT 1 FROM tutor WHERE LOWER(email) = 'andrea.navarro@correo.mx');

INSERT INTO tutor (name, phone, email, membership, habitual_package_id)
SELECT 'Carlos Mendez', '+52 55 3456 7890', 'carlos.mendez@correo.mx', 'ACTIVA', p.id
FROM catalog_package p
WHERE LOWER(p.name) = 'deslanado pro'
  AND NOT EXISTS (SELECT 1 FROM tutor WHERE LOWER(email) = 'carlos.mendez@correo.mx');

INSERT INTO tutor (name, phone, email, membership, habitual_package_id)
SELECT 'Lucia Fernandez', '+52 55 4567 8901', 'lucia.fernandez@correo.mx', 'NONE', NULL
WHERE NOT EXISTS (SELECT 1 FROM tutor WHERE LOWER(email) = 'lucia.fernandez@correo.mx');

-- ---- Seed de mascotas ----

INSERT INTO pet (tutor_id, name, species, breed, birth_date, care_notes, grooming_prefs)
SELECT t.id, 'Coco', 'DOG', 'Poodle', DATE '2022-04-10',
       'Piel sensible, usar shampoo hipoalergenico',
       'Corte redondo, dejar orejas largas'
FROM tutor t WHERE LOWER(t.email) = 'mariana.gomez@correo.mx'
  AND NOT EXISTS (SELECT 1 FROM pet WHERE tutor_id = t.id AND LOWER(name) = 'coco');

INSERT INTO pet (tutor_id, name, species, breed, birth_date, care_notes, grooming_prefs)
SELECT t.id, 'Luna', 'DOG', 'Golden Retriever', DATE '2021-07-22',
       NULL,
       'Secado con aire tibio, cepillado largo'
FROM tutor t WHERE LOWER(t.email) = 'andrea.navarro@correo.mx'
  AND NOT EXISTS (SELECT 1 FROM pet WHERE tutor_id = t.id AND LOWER(name) = 'luna');

INSERT INTO pet (tutor_id, name, species, breed, birth_date, care_notes, grooming_prefs)
SELECT t.id, 'Bruno', 'DOG', 'Labrador', DATE '2020-11-05',
       'Alergia a perfumes fuertes',
       'Bano suave y corte de unas'
FROM tutor t WHERE LOWER(t.email) = 'carlos.mendez@correo.mx'
  AND NOT EXISTS (SELECT 1 FROM pet WHERE tutor_id = t.id AND LOWER(name) = 'bruno');

INSERT INTO pet (tutor_id, name, species, breed, birth_date, care_notes, grooming_prefs)
SELECT t.id, 'Milo', 'CAT', 'British Shorthair', DATE '2023-02-18',
       NULL,
       'Cepillado delicado, sin secadora'
FROM tutor t WHERE LOWER(t.email) = 'lucia.fernandez@correo.mx'
  AND NOT EXISTS (SELECT 1 FROM pet WHERE tutor_id = t.id AND LOWER(name) = 'milo');
