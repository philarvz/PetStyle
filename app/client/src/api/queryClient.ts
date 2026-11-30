import { QueryClient } from '@tanstack/react-query';

/**
 * Cliente global de TanStack Query.
 *
 * El refetchInterval se usa como PLAN B del realtime: si la conexion
 * WebSocket/SockJS no esta disponible, la UI sigue refrescando sola
 * cada 15 segundos (RNF-04 del documento de requerimientos).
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

export const REALTIME_REFETCH_INTERVAL_MS = 15_000;
