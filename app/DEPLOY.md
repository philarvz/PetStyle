# Despliegue de PetStyle

PetStyle (monorepo) se despliega con **2 pipelines** de Jenkins, uno por ambiente, que levantan
**front + API** juntos. La base de datos no tiene pipeline: debe existir antes (la de `app/database`
o una que ya tengas). Todo lo que cambia entre instalaciones sale del `.env`.

## Archivos

| Archivo | Para que |
|---|---|
| `app/docker-compose.yml` | Base: front + API, **sin puertos** en el host, red `ENV_NETWORK` (default `petuniverse-net`) |
| `app/docker-compose.ports.yml` | Opcional: publica `ENV_HOST_API_PORT` / `ENV_HOST_WEB_PORT` (proxy en el host) |
| `app/docker-compose.db-network.yml` | Opcional: une la API a `ENV_DB_NETWORK` cuando la BD esta en otra red |
| `app/docker-compose.local.yml` | Desarrollo local: BD + API + front en una sola maquina |
| `app/Jenkinsfile` | Pipeline unico; elige los archivos compose segun el `.env` |
| `app/.env.example` | Todas las variables, con las dos opciones de red |
| `app/database/` | Dockerfile y compose de la BD MySQL (sin pipeline) |
| `app/infra/nginx/petstyle.conf.template` | Bloques nginx para un proxy en contenedor (opcion B) |
| `app/infra/duckdns/duck.sh` | Actualiza DuckDNS (dominio y token fuera del repo) |

## Dos formas de exponer la app (se elige en el `.env`)

**Opcion A — proxy inverso en el host (configuracion original).**
Front, API y BD en la red `petuniverse-net`; se publican puertos para el nginx del host.

```
ENV_NETWORK=petuniverse-net      # o no la pongas: es el default
ENV_DB_HOST=petstyle-mysql
ENV_HOST_API_PORT=8089           # prod: 8090
ENV_HOST_WEB_PORT=5173           # prod: 5174
VITE_BASE_PATH=/petstyle-test/   # si el proxy sirve el front bajo una ruta
```

**Opcion B — proxy inverso en contenedor, sin puertos en el host (EC2 de pet-eco).**

```
ENV_NETWORK=environment_default  # red del contenedor nginx
ENV_DB_NETWORK=petstyle-test-net # red de la BD
ENV_DB_HOST=petstyle-db-test
# sin ENV_HOST_API_PORT / ENV_HOST_WEB_PORT
```

El Jenkinsfile aplica `docker-compose.ports.yml` solo si existen `ENV_HOST_API_PORT` y
`ENV_HOST_WEB_PORT`, y `docker-compose.db-network.yml` solo si `ENV_DB_NETWORK` es distinta de `ENV_NETWORK`.
Crea las redes si no existen y espera a que la BD responda en `ENV_DB_HOST:ENV_DB_PORT`.

## Jenkins

| Job | Rama | Script Path | Credencial (Secret file con el `.env`) |
|---|---|---|---|
| `petstyle-test` | `*/test` | `app/Jenkinsfile` | `petstyle_test_env` |
| `petstyle-prod` | `*/prod` | `app/Jenkinsfile` | `petstyle_prod_env` |

Tipo Pipeline from SCM con *GitHub hook trigger*; checkout con la credencial del token de GitHub.
Etapas: Resolver ambiente → Cargar .env → Preparar redes → Verificar BD → Pruebas API (`mvn test`) →
Construir imagenes → Desplegar (`docker compose -p petstyle-<env> ... up -d`) → Verificar.

Flujo de ramas: `main` (no se toca) → `develop` --PR--> `test` --PR--> `prod`.

## Base de datos (sin pipeline)

Con `app/database` y un `.env` propio de la BD (ver `app/database/.env.example`):

```bash
docker network create petstyle-test-net
docker compose -p petstyle-db-test -f app/database/docker-compose.yml --env-file <db_test.env> up -d
# prod (publica el 3306):
docker network create petstyle-prod-net
docker compose -p petstyle-db-prod -f app/database/docker-compose.yml -f app/database/docker-compose.prod.yml --env-file <db_prod.env> up -d
```

Para la opcion A usa la red `petuniverse-net` y nombra/alias la BD `petstyle-mysql`
(p. ej. `docker network connect --alias petstyle-mysql petuniverse-net petstyle-db-test`).

## Desarrollo local

```bash
cd app
docker compose -f docker-compose.local.yml up -d --build
# Front http://localhost:5173 · API http://localhost:8080/api · MySQL localhost:3307 (petstyle/petstyle)
docker compose -f docker-compose.local.yml down      # -v para borrar los datos
```

Puertos configurables con `LOCAL_WEB_PORT`, `LOCAL_API_PORT` y `LOCAL_DB_PORT`. Usuario sembrado:
`admin@petstyle.mx` / `admin123`.

## Proxy, HTTPS y dominio (opcion B)

```bash
cd ~/environment   # carpeta del nginx + certbot en contenedor
PETSTYLE_DOMAIN=midominio.duckdns.org PETSTYLE_TEST_DOMAIN=test.midominio.duckdns.org \
  envsubst '${PETSTYLE_DOMAIN} ${PETSTYLE_TEST_DOMAIN}' \
  < ~/PetStyle/app/infra/nginx/petstyle.conf.template >> nginx/default.conf
```

Primero emite el certificado (certbot webroot) para ambos dominios con solo el bloque del puerto 80,
luego agrega los bloques 443 y recarga: `docker exec nginx nginx -t && docker exec nginx nginx -s reload`.
DuckDNS: ver instrucciones dentro de `app/infra/duckdns/duck.sh`.

## Instalacion actual (EC2 pet-eco)

| Ambiente | Front | API |
|---|---|---|
| prod | https://pet-eco.duckdns.org | https://pet-eco.duckdns.org/api |
| test | https://test.pet-eco.duckdns.org | https://test.pet-eco.duckdns.org/api |

Opcion B; BD en `petstyle-db-test` / `petstyle-db-prod` (solo prod publica 3306).

```bash
curl -I https://pet-eco.duckdns.org && curl https://pet-eco.duckdns.org/api/health
curl -I https://test.pet-eco.duckdns.org && curl https://test.pet-eco.duckdns.org/api/health
```
