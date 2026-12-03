# PetStyle

Panel de estética y spa para mascotas. Monorepo con dos proyectos:

- `service/petstyle/` — API REST + WebSocket con **Spring Boot 3 (Java 21)** y **PostgreSQL**.
- `client/` — SPA con **React 18 + TypeScript + Vite + Material UI**.

La estructura y el flujo de despliegue siguen el patrón del proyecto de referencia `pmng`.

---

## Requisitos locales

- Docker y Docker Compose (es lo único obligatorio).
- Opcional para desarrollo rápido: Node 20+ (client) y JDK 21 + Maven 3.9+ (service).

---

## Primer arranque

```bash
cp .env.example .env
docker network create petstyle-net || true
docker compose --env-file .env up -d --build
```

- API:   `http://localhost:8089/api/health`
- Swagger: `http://localhost:8089/api/swagger-ui.html`
- Web:   `http://localhost:5173`
- DB:    `localhost:5433` (usuario/clave del `.env`)

Para desarrollo con hot-reload usa el override:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml --env-file .env up
```

---

## Flujo de ramas

```
main    ── releases estables (esqueleto inicial vive aquí)
develop ── integración diaria (toda PR termina aquí)
test    ── despliegue de QA mientras hay desarrollo activo
prod    ── despliegue productivo
```

Nunca se mergea directo a `main` o `prod`.

---

## Convenciones

- **Endpoints REST:** `/api/...` (sin versionar).
- **Realtime:** 100% HTTP. Las vistas "en vivo" usan *polling* de TanStack Query (`refetchInterval` 15 s). Sin WebSocket.
- **IDs de requerimientos:** los PRs y commits referencian `RF-*`, `RN-*` o `RNF-*` del documento `PetStyle_Requerimientos.md`.

---

## Estructura

```
app/
├── docker-compose.yml            # front + API por ambiente (sin puertos; red por .env)
├── docker-compose.ports.yml      # opcional: publica puertos para un proxy en el host
├── docker-compose.db-network.yml # opcional: une la API a la red de la BD
├── docker-compose.local.yml      # desarrollo local: BD + API + front
├── Jenkinsfile                   # pipeline test/prod (front + API)
├── .env.example
├── DEPLOY.md                     # guia de despliegue
├── database/                     # MySQL 8 (Dockerfile + compose, sin pipeline)
├── infra/
│   ├── nginx/petstyle.conf.template  # bloques del proxy inverso (TLS, /api -> API)
│   └── duckdns/duck.sh
├── service/
│   ├── Dockerfile
│   └── petstyle/                 # proyecto Spring Boot
└── client/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
```

Para correrlo local: `cd app && docker compose -f docker-compose.local.yml up -d --build`
(ver `DEPLOY.md`).

Ver documento técnico (`PetStyle_Requerimientos.md`) para los requerimientos funcionales y el design system.
