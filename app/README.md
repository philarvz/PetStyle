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
- **Realtime:** WebSocket STOMP + SockJS como fallback de transporte, y *polling* de TanStack Query (`refetchInterval` 15 s) como baseline por si WS no está disponible.
- **IDs de requerimientos:** los PRs y commits referencian `RF-*`, `RN-*` o `RNF-*` del documento `PetStyle_Requerimientos.md`.

---

## Estructura

```
app/
├── docker-compose.yml           # orquesta api + db + web
├── docker-compose.dev.yml       # override para hot reload
├── Jenkinsfile                  # pipeline (down → build --no-cache → up)
├── .env.example
├── infra/
│   └── nginx/petstyle.conf      # reverse proxy en EC2 (TLS, /api → :8080, /ws upgrade)
├── service/
│   ├── Dockerfile
│   └── petstyle/                # proyecto Spring Boot
└── client/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
```

Ver documento técnico (`PetStyle_Requerimientos.md`) para los requerimientos funcionales y el design system.
