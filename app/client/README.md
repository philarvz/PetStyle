# PetStyle · Client (React + TS + MUI)

SPA del panel de estética y spa para mascotas.

## Ejecución local

```bash
cp .env.example .env
npm ci
npm run dev
```

- Dev server: `http://localhost:5173`
- Requiere el API arriba en `VITE_API_URL` (por defecto `http://localhost:8089/api`).

## Scripts

| Script | Descripción |
|---|---|
| `npm run dev` | Dev server Vite con HMR. |
| `npm run build` | Chequeo TS + build de producción a `dist/`. |
| `npm run preview` | Sirve el `dist/` localmente (igual que el contenedor nginx). |
| `npm run lint` | ESLint. |
| `npm run format` | Prettier. |
| `npm test` | Vitest unitarios. |
| `npm run e2e` | Playwright. |

## Estructura

```
src/
├── main.tsx / App.tsx / router.tsx
├── theme/              design system KoraPet Suite (tokens + MUI overrides)
├── api/
│   ├── client.ts       axios + interceptores JWT
│   ├── queryClient.ts  TanStack Query (polling fallback de 15 s)
│   └── websocket.ts    STOMP sobre SockJS con disparo de fallback
├── auth/               AuthContext + ProtectedRoute
├── layouts/AppShell/   Sidebar + Header (RF-GLB-01..07)
├── components/         componentes reutilizables
├── features/
│   ├── auth/
│   ├── dashboard/      RF-DSH §5.1
│   ├── reservations/   RF-RSV §5.2
│   ├── services/       RF-SRV §5.3
│   ├── packages/       RF-PKG §5.4
│   ├── tracking/       RF-TRK + RF-TRD §5.5-5.6
│   └── clients/        RF-CLI §5.7
└── lib/                formateadores es-MX (MXN, 24 h, es-MX)
```

## Realtime (plan B incluido)

El estado "en vivo" del tablero de seguimiento se sincroniza por dos vías simultáneas:

1. **STOMP + SockJS** sobre `/ws`. SockJS cae solo a HTTP si WebSocket no está disponible.
2. **Polling** de 15 s via `refetchInterval` de TanStack Query (RNF-04).

Si el deploy no permite WS en absoluto, cambia `VITE_REALTIME_MODE=polling` y la app funciona sólo con el polling.
