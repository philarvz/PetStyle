import { api } from '@/api/client';
import { enqueueFromClient, requestFlush } from '@/pwa/offlineQueue';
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

const QUEUED_MESSAGE =
  'Reserva guardada en tu dispositivo. Se envia al servidor en cuanto haya conexion; puedes seguir trabajando.';

function reservationsUrl(): string {
  const base = (api.defaults.baseURL ?? '/api').replace(/\/$/, '');
  if (/^https?:\/\//i.test(base)) return `${base}/reservations`;
  return `${window.location.origin}${base}/reservations`;
}

/**
 * Crea una reservacion desde el panel siguiendo el patron offline-first
 * de una PWA real:
 *
 *   1. Guardamos el payload en IndexedDB (cola de `petstyle-offline`).
 *   2. Avisamos al OfflineSyncManager para que la UI muestre el toast
 *      y actualice el contador de pendientes.
 *   3. Resolvemos con `{ kind: 'queued' }` **inmediatamente**: el modal
 *      puede cerrarse en milisegundos sin importar el estado de la red.
 *   4. Fire-and-forget: pedimos un flush al SW. Si hay red, drena en
 *      segundos y emite `petstyle:queued-reservation-synced`. Si no,
 *      la entry se queda viva en IndexedDB y el proximo `online` /
 *      `focus` vuelve a intentarlo. Tambien sobrevive cerrar la pestana
 *      porque Background Sync la retomara en cuanto el navegador vea red.
 *
 * Antes intentabamos primero la red (con timeout + AbortController + evento
 * offline) y encolabamos como fallback. En el deploy con nginx como reverse
 * proxy, el XHR quedaba "pendiente" (ni fallando ni respondiendo) hasta
 * recuperar la conexion, dejando el modal en "Guardando..." eterno — el
 * patron no era offline-first, era "online-con-fallback", que es lo que
 * el usuario reporto. Con este cambio el save local y el sync estan
 * completamente desacoplados.
 *
 * Trade-off conocido: si el backend responde 4xx (p. ej. 409 por conflicto
 * de slot) al drenar, la entry se descarta y el OfflineSyncManager muestra
 * un snackbar warning. El payload original se pierde; el usuario debe
 * volver a capturar la reserva con otro horario.
 */
export async function createReservation(
  payload: SaveReservationPayload,
): Promise<CreateReservationOutcome> {
  const token = localStorage.getItem('petstyle.token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const entry = await enqueueFromClient(reservationsUrl(), payload, headers);
  // Nota: el toast "Reserva guardada" ya se emitio desde el click del
  // dialog (NewAppointmentDialog) via emitQueueMessage, para que el
  // feedback aparezca en el mismo frame que el modal cierra. Aqui solo
  // disparamos el sync.

  // Disparamos el drain en background — SIN await. Si hay red, se envia en
  // segundos; si no, el OfflineSyncManager reintenta en cada `online`/`focus`.
  void requestFlush();

  return {
    kind: 'queued',
    data: { status: 'queued', message: QUEUED_MESSAGE, queuedAt: entry.createdAt },
  };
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
