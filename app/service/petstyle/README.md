# PetStyle · API (Spring Boot)

Servicio REST + WebSocket del panel de estética y spa para mascotas.

## Ejecución local

Requiere Java 21+ y un Postgres corriendo en `localhost:5433` con la BD `petstyle` (en este proyecto se usa el contenedor `citalis-postgres`).

> **Importante:** corre desde esta carpeta (`app/service/petstyle/`), donde vive el `pom.xml`. Si estás en otra, el `mvn spring-boot:run` falla con *"No plugin found for prefix 'spring-boot'"*.

Tres formas de arrancar:

```bash
# 1. CLI con el wrapper + perfil 'local' (no necesita env vars):
./mvnw spring-boot:run -Dspring-boot.run.profiles=local

# 2. CLI con el perfil 'dev' y env vars (modo prod-like):
export DC_DB_HOST=localhost DC_DB_PORT=5433 DC_DB_NAME=petstyle \
       DC_DB_USER=citalis DC_DB_PASS=citalis_dev \
       DC_SERVER_PORT=8080 DC_SPRING_PROFILE=dev \
       DC_JWT_SECRET=dev-secret-change-me-pretty-long-not-for-prod-at-least-32-chars \
       DC_JWT_EXPIRATION_MS=900000 DC_JWT_REFRESH_EXPIRATION_MS=604800000 \
       DC_CORS_ALLOWED_ORIGINS=http://localhost:5173
./mvnw spring-boot:run

# 3. VS Code: F5 → "PetStyle API (local)" (ver app/.vscode/launch.json).
```

- `GET /api/health` → health check.
- `GET /swagger-ui.html` → documentación interactiva.
- `WS  /ws` → endpoint STOMP (SockJS habilitado como fallback de transporte).

## Estructura

```
src/main/java/mx/petstyle/
├── PetStyleApplication.java
├── config/            SecurityConfig, WebSocketConfig, OpenApiConfig, CorsConfig, DBConnection
├── kernel/            ApiResponse, PageResponse, ApiException, GlobalExceptionHandler
├── security/          JwtService, JwtAuthFilter, AuthController (/api/auth/**)
├── health/            HealthController (/api/health)
├── audit/             (Fase 9)
└── modules/
    ├── user/          (Fase 2)
    ├── tutor/         (Fase 4, "Cliente" del requerimiento)
    ├── pet/
    ├── station/
    ├── stylist/
    ├── catalog/       (Fase 3: services + packages + addons)
    ├── membership/
    ├── reservation/   (Fase 5)
    ├── stage/         (Fase 6)
    ├── notification/  (Fase 8)
    ├── dashboard/     (Fase 7)
    └── tracking/      (Fase 6, broadcaster STOMP)
```

## Convenciones

- Todos los endpoints bajo `/api/...` sin versionar.
- Respuesta estándar: `ApiResponse { message, data, error, status }`.
- Migraciones Flyway en `src/main/resources/db/migration` (`V{n}__descripcion.sql`).
- Realtime: STOMP sobre `/ws` con SockJS activo → fallback automático a HTTP si WS no está permitido. El cliente además mantiene polling como plan C (`VITE_REALTIME_MODE=polling`).
