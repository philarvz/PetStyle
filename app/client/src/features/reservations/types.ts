export type ReservationStatus =
  | 'PENDIENTE'
  | 'CONFIRMADA'
  | 'EN_CURSO'
  | 'LISTA'
  | 'ENTREGADA'
  | 'CANCELADA'
  | 'NO_SHOW';

export type ReservationBaseKind = 'PACKAGE' | 'SERVICE';

export type ReservationAddon = {
  id: number;
  serviceId: number;
  serviceName: string;
  priceCents: number;
  durationMin: number;
};

export type ReservationStageStatus = 'PENDIENTE' | 'EN_CURSO' | 'LISTO';

export type ReservationStage = {
  id: number;
  position: number;
  name: string;
  status: ReservationStageStatus;
  plannedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  notes: string | null;
};

export type Reservation = {
  id: number;
  code: string;
  petId: number;
  petName: string;
  petBreed: string | null;
  tutorId: number;
  tutorName: string;
  stationId: number;
  stationName: string;
  stylistId: number;
  stylistName: string;
  baseKind: ReservationBaseKind;
  baseId: number;
  baseName: string;
  basePriceCents: number;
  baseDurationMin: number;
  startAt: string;
  endAt: string;
  status: ReservationStatus;
  totalCents: number;
  totalDurationMin: number;
  notes: string | null;
  addons: ReservationAddon[];
  stages: ReservationStage[];
  currentStage: ReservationStage | null;
  progressPct: number | null;
  notifiedAt: string | null;
};

export type Stylist = {
  id: number;
  name: string;
  photoUrl: string | null;
  active: boolean;
  userId?: number | null;
  userEmail?: string | null;
};

export type Station = {
  id: number;
  name: string;
  position: number;
  active: boolean;
  openingTime: string;
  closingTime: string;
  defaultStylist: Stylist | null;
};

export const STATUS_LABEL: Record<ReservationStatus, string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmada',
  EN_CURSO: 'En curso',
  LISTA: 'Lista',
  ENTREGADA: 'Entregada',
  CANCELADA: 'Cancelada',
  NO_SHOW: 'No se presentó',
};
