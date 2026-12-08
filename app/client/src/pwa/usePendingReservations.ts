import { useEffect, useState } from 'react';
import { listPending, onQueueMessage, subscribeQueueMessages, type QueueEntry } from './offlineQueue';

/**
 * Entry en la cola offline, parseada para consumo UI. El payload original
 * del POST va en `payload` (el shape depende del endpoint, aqui generico).
 */
export type PendingReservationEntry = {
  id: number;
  createdAt: number;
  url: string;
  idempotencyKey?: string;
  payload: Record<string, unknown>;
  drainingUntil?: number | null;
};

function toPendingEntry(e: QueueEntry): PendingReservationEntry | null {
  try {
    const parsed = e.body ? (JSON.parse(e.body) as Record<string, unknown>) : {};
    return {
      id: e.id,
      createdAt: e.createdAt,
      url: e.url,
      idempotencyKey: e.idempotencyKey,
      payload: parsed,
      drainingUntil: e.drainingUntil,
    };
  } catch {
    return null;
  }
}

/**
 * Hook que expone los POST pendientes a un endpoint del panel
 * (`/api/reservations`) o del landing (`/api/public/reservations`),
 * filtrando por el patron de URL. Se refresca al montar y cada vez que
 * el OfflineSyncManager emite un mensaje de cola (nueva, sincronizada,
 * rechazada). No deduplica contra el server — eso lo hace el caller
 * fusionando este listado con el `listReservations` del backend; como
 * una entry sale de la cola apenas se sincroniza, no hay duplicado real.
 */
export function usePendingReservations(urlSubstring: string): PendingReservationEntry[] {
  const [entries, setEntries] = useState<PendingReservationEntry[]>([]);

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      const raw = await listPending();
      if (cancelled) return;
      const filtered = raw
        .filter((e) => e.url.includes(urlSubstring))
        .map(toPendingEntry)
        .filter((e): e is PendingReservationEntry => !!e)
        .sort((a, b) => a.createdAt - b.createdAt);
      setEntries(filtered);
    };

    void refresh();

    const onAny = () => {
      void refresh();
    };
    const unsubSw = onQueueMessage(onAny);
    const unsubClient = subscribeQueueMessages(onAny);

    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      cancelled = true;
      unsubSw();
      unsubClient();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [urlSubstring]);

  return entries;
}
