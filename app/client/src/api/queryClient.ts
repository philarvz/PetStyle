import { QueryClient } from '@tanstack/react-query';

/**
 * Cliente global de TanStack Query.
 *
 * Como PetStyle usa solo HTTP (sin WebSocket), las vistas que necesitan
 * datos "en vivo" (tablero de seguimiento, KPIs del dashboard) se refrescan
 * con polling via refetchInterval = REALTIME_POLL_INTERVAL_MS en el
 * useQuery correspondiente.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
    mutations: {
      retry: 0,
    },
  },
});

export const REALTIME_POLL_INTERVAL_MS = 15_000;
