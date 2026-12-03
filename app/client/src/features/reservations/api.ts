import { api } from '@/api/client';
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

export async function createReservation(payload: SaveReservationPayload): Promise<Reservation> {
  const { data } = await api.post<{ data: Reservation }>('/reservations', payload);
  return data.data;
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
