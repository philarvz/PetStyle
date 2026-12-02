import { Chip } from '@mui/material';
import { palette, stateColors } from '@/theme';
import { STATUS_LABEL, type ReservationStatus } from '../types';

const BG: Record<ReservationStatus, string> = {
  PENDIENTE: stateColors.drying.container,
  CONFIRMADA: stateColors.inProgress.container,
  EN_CURSO: stateColors.cutDry.container,
  LISTA: stateColors.ready.container,
  ENTREGADA: palette.surface,
  CANCELADA: palette.surface,
  NO_SHOW: palette.surface,
};

const FG: Record<ReservationStatus, string> = {
  PENDIENTE: stateColors.drying.main,
  CONFIRMADA: stateColors.inProgress.main,
  EN_CURSO: stateColors.cutDry.main,
  LISTA: stateColors.ready.main,
  ENTREGADA: palette.outline,
  CANCELADA: palette.outline,
  NO_SHOW: palette.outline,
};

export function StatusChip({ status }: { status: ReservationStatus }) {
  return (
    <Chip
      size="small"
      label={STATUS_LABEL[status]}
      sx={{
        bgcolor: BG[status],
        color: FG[status],
        border: 'none',
      }}
    />
  );
}
