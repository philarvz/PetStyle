import { api } from '@/api/client';
import type { Reservation } from '@/features/reservations/types';

export async function getBoard(date?: string): Promise<Reservation[]> {
  const params: Record<string, string> = {};
  if (date) params.date = date;
  const { data } = await api.get<{ data: Reservation[] }>('/tracking/board', { params });
  return data.data;
}

export async function checkInReservation(id: number): Promise<Reservation> {
  const { data } = await api.post<{ data: Reservation }>(`/tracking/reservations/${id}/check-in`);
  return data.data;
}

export async function advanceReservation(id: number): Promise<Reservation> {
  const { data } = await api.post<{ data: Reservation }>(`/tracking/reservations/${id}/advance`);
  return data.data;
}

export async function notifyTutor(id: number): Promise<Reservation> {
  const { data } = await api.post<{ data: Reservation }>(`/tracking/reservations/${id}/notify`);
  return data.data;
}

export async function deliverReservation(id: number): Promise<Reservation> {
  const { data } = await api.post<{ data: Reservation }>(`/tracking/reservations/${id}/deliver`);
  return data.data;
}

export async function notifyAllReady(date?: string): Promise<number> {
  const params: Record<string, string> = {};
  if (date) params.date = date;
  const { data } = await api.post<{ data: { notified: number } }>(
    '/tracking/notify-ready',
    null,
    { params },
  );
  return data.data.notified;
}

export async function updateStageNotes(stageId: number, notes: string): Promise<Reservation> {
  const { data } = await api.patch<{ data: Reservation }>(
    `/tracking/stages/${stageId}/notes`,
    { notes },
  );
  return data.data;
}
