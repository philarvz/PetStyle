export type MembershipType = 'NONE' | 'ACTIVA' | 'MENSUAL_VIP' | 'QUINCENAL';
export type PetSpecies = 'DOG' | 'CAT' | 'OTHER';

export const MEMBERSHIP_LABEL: Record<MembershipType, string> = {
  NONE: 'Sin membresía',
  ACTIVA: 'Activa',
  MENSUAL_VIP: 'Mensual VIP',
  QUINCENAL: 'Quincenal',
};

export const MEMBERSHIP_OPTIONS: MembershipType[] = ['NONE', 'ACTIVA', 'MENSUAL_VIP', 'QUINCENAL'];

export const SPECIES_LABEL: Record<PetSpecies, string> = {
  DOG: 'Perro',
  CAT: 'Gato',
  OTHER: 'Otro',
};

export type Pet = {
  id: number | null;
  name: string;
  species: PetSpecies;
  breed: string | null;
  birthDate: string | null;
  photoUrl: string | null;
  careNotes: string | null;
  groomingPrefs: string | null;
};

export type Tutor = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  membership: MembershipType;
  habitualPackageId: number | null;
  habitualPackageName: string | null;
  pets: Pet[];
};

export type TutorPage = {
  content: Tutor[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
