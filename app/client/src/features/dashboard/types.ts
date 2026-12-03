import type { ReservationStatus } from '@/features/reservations/types';

export type PackageLabel = 'ESENCIAL' | 'POPULAR' | 'DOBLE_CAPA' | 'PREMIUM';

export type PopularPackageRow = {
  packageId: number;
  name: string;
  label: PackageLabel | null;
  reservationCount: number;
  revenueCents: number;
};

export type DashboardReservationRow = {
  id: number;
  code: string;
  petName: string;
  tutorName: string;
  stationName: string;
  stylistName: string;
  baseName: string;
  startAt: string;
  endAt: string;
  status: ReservationStatus;
  totalCents: number;
  progressPct: number | null;
  currentStageName: string | null;
};

export type WeeklyKpi = {
  thisWeekReservations: number;
  lastWeekReservations: number;
  thisWeekRevenueCents: number;
  lastWeekRevenueCents: number;
  reservationDeltaPct: number | null;
  revenueDeltaPct: number | null;
};

export type DashboardSummary = {
  date: string;
  reservationsTotal: number;
  pendingCount: number;
  inProgressCount: number;
  readyCount: number;
  deliveredCount: number;
  canceledCount: number;
  revenueCents: number;
  occupancyPct: number;
  avgProgressPct: number;
  weekly: WeeklyKpi;
  tracking: DashboardReservationRow[];
  popularPackages: PopularPackageRow[];
};
