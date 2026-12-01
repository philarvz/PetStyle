import { api } from '@/api/client';
import type { MembershipType, PetSpecies, Tutor, TutorPage } from './types';

export type SaveTutorPayload = {
  name: string;
  phone?: string | null;
  email?: string | null;
  membership: MembershipType;
  habitualPackageId: number | null;
  pets: {
    id?: number | null;
    name: string;
    species: PetSpecies;
    breed?: string | null;
    birthDate?: string | null;
    photoUrl?: string | null;
    careNotes?: string | null;
    groomingPrefs?: string | null;
  }[];
};

export async function listTutors(
  params: { search?: string; page?: number; size?: number } = {},
): Promise<TutorPage> {
  const q: Record<string, string | number> = {
    page: params.page ?? 0,
    size: params.size ?? 50,
  };
  if (params.search) q.search = params.search;
  const { data } = await api.get<{ data: TutorPage }>('/tutors', { params: q });
  return data.data;
}

export async function createTutor(payload: SaveTutorPayload): Promise<Tutor> {
  const { data } = await api.post<{ data: Tutor }>('/tutors', payload);
  return data.data;
}

export async function updateTutor(id: number, payload: SaveTutorPayload): Promise<Tutor> {
  const { data } = await api.put<{ data: Tutor }>(`/tutors/${id}`, payload);
  return data.data;
}

export async function deleteTutor(id: number): Promise<void> {
  await api.delete(`/tutors/${id}`);
}
