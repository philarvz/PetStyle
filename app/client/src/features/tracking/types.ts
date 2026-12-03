export type StageStatus = 'PENDIENTE' | 'EN_CURSO' | 'LISTO';

export type Stage = {
  id: number;
  position: number;
  name: string;
  status: StageStatus;
  plannedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  notes: string | null;
};

export const STAGE_STATUS_LABEL: Record<StageStatus, string> = {
  PENDIENTE: 'Pendiente',
  EN_CURSO: 'En curso',
  LISTO: 'Listo',
};

/**
 * Columnas del tablero Kanban. Alineadas con las etapas default del
 * TrackingService y el estado final "Lista" (LISTA) de la reservacion.
 * La ultima columna agrupa las reservaciones que ya terminaron todas sus
 * etapas y estan en espera de entrega (RF-TRK-05).
 */
export const BOARD_COLUMNS = [
  { key: 'Recepcion', label: 'Recepción' },
  { key: 'Baño', label: 'Baño' },
  { key: 'Corte y Secado', label: 'Corte y Secado' },
  { key: 'Listo para entrega', label: 'Listo para entrega' },
] as const;

export type BoardColumnKey = typeof BOARD_COLUMNS[number]['key'];
