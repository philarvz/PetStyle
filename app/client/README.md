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
│   └── queryClient.ts  TanStack Query (polling 15 s para vistas en vivo)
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

## Realtime (HTTP-only)

PetStyle no usa WebSocket. Las vistas que necesitan datos en vivo (tablero de seguimiento, KPIs del dashboard) sondean la API con `refetchInterval` de TanStack Query. El baseline es 15 s (`REALTIME_POLL_INTERVAL_MS` en `api/queryClient.ts`).
