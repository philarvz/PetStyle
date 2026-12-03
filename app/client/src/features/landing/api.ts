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

export async function listPublicServices(): Promise<PublicService[]> {
  const { data } = await api.get<{ data: PublicService[] }>('/public/services');
  return data.data;
}

export async function createPublicReservation(
  payload: PublicReservationPayload,
): Promise<PublicReservationResult> {
  const { data } = await api.post<{ data: PublicReservationResult }>(
    '/public/reservations',
    payload,
  );
  return data.data;
}
