import { api } from '@/api/client';
import { clientDrainQueue, enqueueFromClient, requestFlush } from '@/pwa/offlineQueue';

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
  'Reserva guardada en tu dispositivo. La enviaremos en cuanto haya conexion; puedes cerrar la app, el envio se hace solo.';

function fullReservationUrl(): string {
  // Reconstruimos la URL absoluta para persistirla en la cola: cuando se
  // drene mas tarde (SW o cliente), la baseURL podria no estar disponible.
  const base = (api.defaults.baseURL ?? '/api').replace(/\/$/, '');
  if (/^https?:\/\//i.test(base)) return `${base}/public/reservations`;
  return `${window.location.origin}${base}/public/reservations`;
}

/**
 * Crea una reserva publica desde la landing. Flujo offline-first — igual
 * al de `createReservation` del panel:
 *
 *   1. Guardamos el payload en IndexedDB.
 *   2. Notificamos al OfflineSyncManager para el toast / contador.
 *   3. Resolvemos con `{ kind: 'queued' }` inmediatamente; el dialogo
 *      de confirmacion puede abrirse sin esperar a la red.
 *   4. Fire-and-forget: pedimos al SW que drene. Si hay red se sincroniza
 *      en segundos; si no, el proximo evento `online`/`focus` lo retoma,
 *      incluso si la pestana se cerro.
 *
 * Antes intentabamos primero la red (con timeout + AbortController + evento
 * `offline`), pero el XHR colgado por el reverse proxy nginx dejaba el
 * boton "Reservando..." eterno. El patron era online-con-fallback en vez
 * de offline-first. Ahora el save local y el sync estan desacoplados.
 */
export async function createPublicReservation(
  payload: PublicReservationPayload,
): Promise<ReservationOutcome> {
  const entry = await enqueueFromClient(fullReservationUrl(), payload);
  // Nota: el toast "Reserva guardada" ya se emitio desde el click del
  // formulario (BookingSection) via emitQueueMessage, para que el feedback
  // aparezca en el mismo frame que el boton se habilita de nuevo. Aqui
  // solo disparamos el sync.
  void requestFlush();
  return {
    kind: 'queued',
    data: { status: 'queued', message: QUEUED_MESSAGE, queuedAt: entry.createdAt },
  };
}

// Re-export util para el OfflineSyncManager cuando el SW no esta disponible.
export { clientDrainQueue };
