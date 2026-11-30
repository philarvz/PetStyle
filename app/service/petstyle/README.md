# PetStyle · API (Spring Boot)

Servicio REST + WebSocket del panel de estética y spa para mascotas.

## Ejecución local

Requiere Java 21 y Maven 3.9+.

```bash
cp ../../.env.example ../../.env
docker network create petstyle-net || true
docker compose -f ../../docker-compose.yml --env-file ../../.env up petstyle-db -d
./mvnw spring-boot:run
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
