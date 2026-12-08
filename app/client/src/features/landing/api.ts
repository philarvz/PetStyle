import { api } from '@/api/client';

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

export async function createPublicReservation(
  payload: PublicReservationPayload,
): Promise<ReservationOutcome> {
  const res = await api.post<{ data: PublicReservationResult | QueuedReservationResult }>(
    '/public/reservations',
    payload,
  );
  // El service worker responde con 202 cuando guardo el payload en la
  // cola offline (IndexedDB). Lo distinguimos del 201 real del backend.
  const queued =
    res.status === 202 || (res.data?.data as QueuedReservationResult | undefined)?.status === 'queued';
  if (queued) {
    return { kind: 'queued', data: res.data.data as QueuedReservationResult };
  }
  return { kind: 'confirmed', data: res.data.data as PublicReservationResult };
}
