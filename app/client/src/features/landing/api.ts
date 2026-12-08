import { api } from '@/api/client';
import { clientDrainQueue, emitQueueMessage, enqueueFromClient, requestFlush } from '@/pwa/offlineQueue';

export type PublicService = {
  id: number;
  name: string;
  description: string | null;
  category: 'HIGIENE' | 'ESTILISMO' | 'MANTO' | 'CUIDADO' | 'SPA' | 'BASICO';
  priceCents: number;
  durationMin: number;
};

export type PublicReservationPayload = {
  tutorName: string;
  phone: string;
  email?: string;
  petName: string;
  species: 'DOG' | 'CAT' | 'OTHER';
  breed?: string;
  serviceId: number;
  startAt: string;
  notes?: string;
  saveAsClient: boolean;
};

export type PublicReservationResult = {
  code: string;
  startAt: string;
  endAt: string;
  serviceName: string;
  totalCents: number;
  savedAsClient: boolean;
};

/**
 * Cuando no hay red, el service worker intercepta el POST, lo guarda en
 * IndexedDB y responde con un `202 Accepted` + payload `queued`. El
 * cliente debe mostrar un mensaje de "quedo pendiente, se envia solo
 * cuando vuelva la red".
 */
export type QueuedReservationResult = {
  status: 'queued';
  message: string;
  queuedAt: number;
};

export type ReservationOutcome =
  | { kind: 'confirmed'; data: PublicReservationResult }
  | { kind: 'queued'; data: QueuedReservationResult };

export async function listPublicServices(): Promise<PublicService[]> {
  const { data } = await api.get<{ data: PublicService[] }>('/public/services');
  return data.data;
}

const QUEUED_MESSAGE =
  'Guardamos tu reserva sin conexion. Se enviara en automatico en cuanto vuelva la red; puedes cerrar la app, el envio se hace solo.';

// Timeout corto para el POST. Si el navegador dice que esta online pero el
// socket se cuelga (p. ej. red capturada por el portal del hotel), axios no
// tiene timeout por default y el usuario se queda con el boton "Reservando..."
// para siempre. Con 15s abortamos y caemos a la cola offline.
const NETWORK_TIMEOUT_MS = 15000;

function fullReservationUrl(): string {
  // Reconstruimos la URL absoluta para persistirla en la cola: cuando el SW
  // la reenvie mas tarde, baseURL podria haber cambiado.
  const base = (api.defaults.baseURL ?? '/api').replace(/\/$/, '');
  if (/^https?:\/\//i.test(base)) return `${base}/public/reservations`;
  return `${window.location.origin}${base}/public/reservations`;
}

function queuedOutcome(queuedAt: number): ReservationOutcome {
  return {
    kind: 'queued',
    data: { status: 'queued', message: QUEUED_MESSAGE, queuedAt },
  };
}

async function queueLocallyAndNotify(
  payload: PublicReservationPayload,
): Promise<ReservationOutcome> {
  const entry = await enqueueFromClient(fullReservationUrl(), payload);
  // Avisamos al OfflineSyncManager para que pinte el toast / contador.
  emitQueueMessage({ type: 'petstyle:queued-reservation', createdAt: entry.createdAt });
  // Por si la red vuelve enseguida: pedimos al SW que drene; si el SW no
  // esta registrado (dev, o deploy donde aun no esta), drenamos desde el
  // cliente cuando regrese la conexion (OfflineSyncManager lo coordina).
  void requestFlush();
  return queuedOutcome(entry.createdAt);
}

function isNetworkError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { response?: unknown; code?: string; message?: string };
  if (e.response) return false; // hubo respuesta HTTP, no es un corte de red
  return (
    e.code === 'ECONNABORTED' ||
    e.code === 'ERR_NETWORK' ||
    e.message === 'Network Error' ||
    e.message?.includes('timeout') === true
  );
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

export async function createPublicReservation(
  payload: PublicReservationPayload,
): Promise<ReservationOutcome> {
  // Si el navegador ya reporta offline, no tiene sentido intentar la red:
  // encolamos de una y respondemos rapido. Antes axios se colgaba (sin
  // timeout por default) y la UI quedaba en "Reservando..." para siempre.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return queueLocallyAndNotify(payload);
  }

  // AbortController extra al timeout de axios: si la red se cae a la mitad
  // de la peticion, el evento 'offline' aborta inmediatamente — algunos
  // browsers dejan el XHR colgado hasta reconexion si no lo forzamos.
  const ctrl = new AbortController();
  const onOffline = () => ctrl.abort();
  window.addEventListener('offline', onOffline, { once: true });

  try {
    const res = await api.post<{ data: PublicReservationResult | QueuedReservationResult }>(
      '/public/reservations',
      payload,
      { timeout: NETWORK_TIMEOUT_MS, signal: ctrl.signal },
    );
    // El service worker responde con 202 cuando guardo el payload en la
    // cola offline (IndexedDB). Lo distinguimos del 201 real del backend.
    const body = res.data?.data as (QueuedReservationResult | PublicReservationResult) | undefined;
    const queued =
      res.status === 202 ||
      (body as QueuedReservationResult | undefined)?.status === 'queued';
    if (queued) {
      return { kind: 'queued', data: body as QueuedReservationResult };
    }
    return { kind: 'confirmed', data: body as PublicReservationResult };
  } catch (err) {
    if (isNetworkError(err) || isAbortError(err)) {
      // No pudimos alcanzar el server (offline mid-flight o SW no activo
      // aun). Encolamos localmente para no perder la reserva.
      return queueLocallyAndNotify(payload);
    }
    throw err;
  } finally {
    window.removeEventListener('offline', onOffline);
  }
}

// Re-export util para el OfflineSyncManager cuando el SW no esta disponible.
export { clientDrainQueue };
