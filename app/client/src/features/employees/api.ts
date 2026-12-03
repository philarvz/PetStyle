import { api } from '@/api/client';
import type { Stylist, Station } from '@/features/reservations/types';

export type SaveStylistPayload = {
  name: string;
  photoUrl?: string | null;
  userId?: number | null;
  active?: boolean;
  account?: {
    email?: string;
    password?: string;
    role?: 'ESTILISTA' | 'ESTILISTA_LIDER' | 'RECEPCION';
  };
};

export async function listStylists(onlyActive = false): Promise<Stylist[]> {
  const { data } = await api.get<{ data: Stylist[] }>('/stylists', {
    params: { onlyActive },
  });
  return data.data;
}

export async function listStations(onlyActive = false): Promise<Station[]> {
  const { data } = await api.get<{ data: Station[] }>('/stations', {
    params: { onlyActive },
  });
  return data.data;
}

export async function createStylist(payload: SaveStylistPayload): Promise<Stylist> {
  const { data } = await api.post<{ data: Stylist }>('/stylists', payload);
  return data.data;
}

export async function updateStylist(id: number, payload: SaveStylistPayload): Promise<Stylist> {
  const { data } = await api.put<{ data: Stylist }>(`/stylists/${id}`, payload);
  return data.data;
}

export async function setStylistActive(id: number, active: boolean): Promise<Stylist> {
  const { data } = await api.patch<{ data: Stylist }>(`/stylists/${id}/active`, null, {
    params: { value: active },
  });
  return data.data;
}
