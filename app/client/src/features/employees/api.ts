import { api } from '@/api/client';
import type { Stylist, Station } from '@/features/reservations/types';

export type SaveStylistPayload = {
  name: string;
  photoUrl?: string | null;
  userId?: number | null;
  active?: boolean;
  account?: {
    email?: string;
    role?: 'ESTILISTA' | 'ESTILISTA_LIDER' | 'RECEPCION';
    resetPassword?: boolean;
  };
};

export type StylistSavedResponse = {
  stylist: Stylist;
  temporaryPassword: string | null;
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

export async function createStylist(payload: SaveStylistPayload): Promise<StylistSavedResponse> {
  const { data } = await api.post<{ data: StylistSavedResponse }>('/stylists', payload);
  return data.data;
}

export async function updateStylist(id: number, payload: SaveStylistPayload): Promise<StylistSavedResponse> {
  const { data } = await api.put<{ data: StylistSavedResponse }>(`/stylists/${id}`, payload);
  return data.data;
}

export async function setStylistActive(id: number, active: boolean): Promise<Stylist> {
  const { data } = await api.patch<{ data: Stylist }>(`/stylists/${id}/active`, null, {
    params: { value: active },
  });
  return data.data;
}

export async function assignStationStylist(
  stationId: number,
  stylistId: number | null,
): Promise<Station> {
  const params = stylistId == null ? {} : { value: stylistId };
  const { data } = await api.patch<{ data: Station }>(`/stations/${stationId}/stylist`, null, {
    params,
  });
  return data.data;
}
