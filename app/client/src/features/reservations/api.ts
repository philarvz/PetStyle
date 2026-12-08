import { api } from '@/api/client';
import { emitQueueMessage, enqueueFromClient, requestFlush } from '@/pwa/offlineQueue';
import type {
  Reservation,
  ReservationBaseKind,
  ReservationStatus,
  Station,
  Stylist,
} from './types';

export type SaveReservationPayload = {
  petId: number;
  stationId: number;
  stylistId: number;
  baseKind: ReservationBaseKind;
  packageId?: number | null;
  serviceId?: number | null;
  startAt: string;
  notes?: string | null;
  addonServiceIds?: number[];
};

export async function listStations(onlyActive = true): Promise<Station[]> {
  const { data } = await api.get<{ data: Station[] }>('/stations', {
    params: { onlyActive },
  });
  return data.data;
}

export async function listStylists(onlyActive = true): Promise<Stylist[]> {
  const { data } = await api.get<{ data: Stylist[] }>('/stylists', {
    params: { onlyActive },
  });
  return data.data;
}

export async function listReservations(params: {
  date?: string;
  status?: ReservationStatus;
}): Promise<Reservation[]> {
  const query: Record<string, string> = {};
  if (params.date) query.date = params.date;
  if (params.status) query.status = params.status;
  const { data } = await api.get<{ data: Reservation[] }>('/reservations', {
    params: query,
  });
  return data.data;
}

export async function listReservationHistory(days = 30): Promise<Reservation[]> {
  const { data } = await api.get<{ data: Reservation[] }>('/reservations/history', {
    params: { days },
  });
  return data.data;
}

export async function getPendingCount(): Promise<number> {
  const { data } = await api.get<{ data: { count: number } }>('/reservations/pending-count');
  return data.data.count;
}

export async function getReservation(id: number): Promise<Reservation> {
  const { data } = await api.get<{ data: Reservation }>(`/reservations/${id}`);
  return data.data;
}

export type QueuedReservationResult = {
  status: 'queued';
  message: string;
  queuedAt: number;
};

export type CreateReservationOutcome =
  | { kind: 'confirmed'; data: Reservation }
  | { kind: 'queued'; data: QueuedReservationResult };

const NETWORK_TIMEOUT_MS = 15000;
const QUEUED_MESSAGE =
  'Guardamos la reservacion sin conexion. Se enviara automaticamente cuando vuelva la red; si el horario ya fue tomado al reintentar, te avisaremos.';

function reservationsUrl(): string {
  const base = (api.defaults.baseURL ?? '/api').replace(/\/$/, '');
  if (/^https?:\/\//i.test(base)) return `${base}/reservations`;
  return `${window.location.origin}${base}/reservations`;
}

function isNetworkError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { response?: unknown; code?: string; message?: string };
  if (e.response) return false;
  return (
    e.code === 'ECONNABORTED' ||
    e.code === 'ERR_NETWORK' ||
    e.message === 'Network Error' ||
    e.message?.includes('timeout') === true
  );
}

async function queueReservationLocally(
  payload: SaveReservationPayload,
): Promise<CreateReservationOutcome> {
  const token = localStorage.getItem('petstyle.token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const entry = await enqueueFromClient(reservationsUrl(), payload, headers);
  emitQueueMessage({ type: 'petstyle:queued-reservation', createdAt: entry.createdAt });
  void requestFlush();
  return {
    kind: 'queued',
    data: { status: 'queued', message: QUEUED_MESSAGE, queuedAt: entry.createdAt },
  };
}

/**
 * Crea una reservacion desde el panel. Patron espejo al del landing:
 *  - si `navigator.onLine === false` cuando se dispara el submit,
 *    encolamos en IndexedDB y resolvemos con `{ kind: 'queued' }` casi
 *    instante, en vez de dejar axios esperando sin red
 *  - si hay red pero el socket se cuelga, axios aborta a los 15s y
 *    tambien encolamos
 *  - si la red se cae **mientras** axios espera, un AbortController
 *    enganchado al evento global `offline` aborta la peticion al instante
 *    (algunos navegadores mantienen el XHR colgado hasta que la red
 *    regresa en lugar de fallarlo rapido)
 *  - errores con response HTTP (400 validacion, 409 conflicto de slot)
 *    se propagan al mutation.onError normal
 *
 * El drenado posterior puede fallar con 409 si el horario ya fue
 * tomado por otra persona cuando la red vuelve; el OfflineSyncManager
 * avisa con un snackbar warning.
 */
export async function createReservation(
  payload: SaveReservationPayload,
): Promise<CreateReservationOutcome> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return queueReservationLocally(payload);
  }

  // AbortController adicional al timeout de axios: el evento 'offline' nos
  // avisa en cuanto el navegador detecta corte de red, y abortamos sin
  // esperar los 15s del timeout — si no, algunos browsers (y la combinacion
  // nginx + reverse proxy) dejan el POST colgado hasta reconexion.
  const ctrl = new AbortController();
  const onOffline = () => ctrl.abort();
  window.addEventListener('offline', onOffline, { once: true });

  try {
    const res = await api.post<{ data: Reservation | QueuedReservationResult }>(
      '/reservations',
      payload,
      { timeout: NETWORK_TIMEOUT_MS, signal: ctrl.signal },
    );
    const body = res.data?.data;
    const queued =
      res.status === 202 ||
      (body as QueuedReservationResult | undefined)?.status === 'queued';
    if (queued) {
      return { kind: 'queued', data: body as QueuedReservationResult };
    }
    return { kind: 'confirmed', data: body as Reservation };
  } catch (err) {
    // Si el abort fue porque se fue la red o axios timeouteo sin respuesta,
    // encolamos localmente. Un cancel voluntario del AbortController fuera
    // de este flujo no existe aqui, asi que CanceledError tambien lo
    // tratamos como corte de red.
    if (isNetworkError(err) || isAbortError(err)) {
      return queueReservationLocally(payload);
    }
    throw err;
  } finally {
    window.removeEventListener('offline', onOffline);
  }
}

function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: string; message?: string };
  return (
    e.name === 'CanceledError' ||
    e.name === 'AbortError' ||
    e.code === 'ERR_CANCELED' ||
    (typeof e.message === 'string' && e.message.toLowerCase().includes('canceled'))
  );
}

export async function updateReservation(
  id: number,
  payload: SaveReservationPayload,
): Promise<Reservation> {
  const { data } = await api.put<{ data: Reservation }>(`/reservations/${id}`, payload);
  return data.data;
}

export async function changeReservationStatus(
  id: number,
  status: ReservationStatus,
): Promise<Reservation> {
  const { data } = await api.patch<{ data: Reservation }>(
    `/reservations/${id}/status`,
    {},
    { params: { value: status } },
  );
  return data.data;
}

export async function confirmReservations(date?: string, ids?: number[]): Promise<number> {
  const { data } = await api.post<{ data: { updated: number } }>('/reservations/confirm', {
    date,
    ids,
  });
  return data.data.updated;
}

export async function deleteReservation(id: number): Promise<void> {
  await api.delete(`/reservations/${id}`);
}
