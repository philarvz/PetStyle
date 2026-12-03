# Despliegue de PetStyle en EC2

PetStyle se compone de **3 proyectos** dentro de este monorepo, cada uno con su IaC
(Dockerfile, docker-compose.yml, Jenkinsfile y .env.example):

| Proyecto | Carpeta | Contenedores (test / prod) | Puertos en el host |
|---|---|---|---|
| Front (React + Vite + nginx) | `app/client` | `petstyle-front-test` / `petstyle-front-prod` | ninguno |
| API (Spring Boot 3, Java 21) | `app/service` | `petstyle-api-test` / `petstyle-api-prod` | ninguno |
| BD (MySQL 8 + Flyway) | `app/database` | `petstyle-db-test` / `petstyle-db-prod` | solo prod: `3306` |

## URLs

| Ambiente | Front | API |
|---|---|---|
| prod | https://pet-eco.duckdns.org | https://pet-eco.duckdns.org/api |
| test | https://test.pet-eco.duckdns.org | https://test.pet-eco.duckdns.org/api |

## Flujo de ramas

`main` (subida inicial, no se toca) → `develop` --PR--> `test` --PR--> `prod`.
Un push a `test` o `prod` dispara por webhook los jobs de Jenkins de ese ambiente.

## Jenkins

- Jobs (Pipeline from SCM, disparados por *GitHub hook trigger*):
  `petstyle-{front,api,db}-{test,prod}`, cada uno con `Script Path` = `app/<proyecto>/Jenkinsfile`.
- Credentials:
  - `GIT_TOKEN`: token de GitHub (Username with password).
  - `petstyle_{front,api,db}_{test,prod}_env`: Secret file con el `.env` real de cada proyecto y ambiente.
- Orden del primer despliegue: BD → API → front.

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
