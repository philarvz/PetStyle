# Despliegue de PetStyle en EC2

PetStyle vive en este monorepo con **2 pipelines** (uno por ambiente) que despliegan
**front + API** juntos. La base de datos no tiene pipeline.

| Pieza | Carpeta | Contenedores (test / prod) | Puertos en el host |
|---|---|---|---|
| Front (React + Vite + nginx) | `app/client` | `petstyle-front-test` / `petstyle-front-prod` | ninguno |
| API (Spring Boot 3, Java 21) | `app/service` | `petstyle-api-test` / `petstyle-api-prod` | ninguno |
| BD (MySQL 8 + Flyway) | `app/database` | `petstyle-db-test` / `petstyle-db-prod` | solo prod: `3306` |

IaC: `app/docker-compose.yml` (front + API), `app/Jenkinsfile`, `app/.env.example`,
`app/client/Dockerfile`, `app/service/Dockerfile` y `app/database/` (Dockerfile + compose de la BD).

## URLs

| Ambiente | Front | API |
|---|---|---|
| prod | https://pet-eco.duckdns.org | https://pet-eco.duckdns.org/api |
| test | https://test.pet-eco.duckdns.org | https://test.pet-eco.duckdns.org/api |

## Flujo de ramas

`main` (subida inicial, no se toca) → `develop` --PR--> `test` --PR--> `prod`.
Un push a `test` o `prod` dispara por webhook el job de Jenkins de ese ambiente.

## Jenkins

| Job | Rama | Script Path | Credencial `.env` |
|---|---|---|---|
| `petstyle-test` | `*/test` | `app/Jenkinsfile` | `petstyle_test_env` |
| `petstyle-prod` | `*/prod` | `app/Jenkinsfile` | `petstyle_prod_env` |

- Tipo: Pipeline from SCM, disparado por *GitHub hook trigger*; checkout con la credencial `GIT_TOKEN`.
- Etapas: Resolver ambiente → Cargar .env → Verificar BD → Pruebas API (`mvn test`) →
  Construir imagenes → Desplegar (`docker compose -p petstyle-<env> up -d`) → Verificar.

## Base de datos (sin pipeline)

Se levanta una vez por ambiente desde `app/database` con su `.env` (fuera del repo):

```bash
docker network create petstyle-test-net   # o petstyle-prod-net
docker compose -p petstyle-db-test -f app/database/docker-compose.yml --env-file <db_test.env> up -d
docker compose -p petstyle-db-prod -f app/database/docker-compose.yml -f app/database/docker-compose.prod.yml --env-file <db_prod.env> up -d
```

Los datos viven en los volumenes `petstyle-db-test-data` / `petstyle-db-prod-data`.

## Redes Docker

- `environment_default`: red del proxy inverso (nginx). Front y API se unen a ella.
- `petstyle-test-net` / `petstyle-prod-net`: red privada API ↔ BD por ambiente.

## Proxy inverso, HTTPS y dominio

- nginx y certbot viven en `~/environment` (compartidos). La configuración de PetStyle
  está en [`infra/nginx/petstyle.conf`](infra/nginx/petstyle.conf) y se agrega a `nginx/default.conf`.
- Certificado Let's Encrypt (webroot) para `pet-eco.duckdns.org` y `test.pet-eco.duckdns.org`;
  el contenedor `certbot` ejecuta `certbot renew` cada 12 h.
- DuckDNS: [`infra/duckdns/duck.sh`](infra/duckdns/duck.sh) en cron cada 5 min (token fuera del repo).

## Verificacion rapida

```bash
curl -I https://pet-eco.duckdns.org
curl https://pet-eco.duckdns.org/api/health
curl -I https://test.pet-eco.duckdns.org
curl https://test.pet-eco.duckdns.org/api/health
docker ps --format "{{.Names}} {{.Ports}}" | grep petstyle   # solo petstyle-db-prod publica 3306
```
