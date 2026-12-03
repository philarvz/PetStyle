import { Box } from '@mui/material';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import PaidRoundedIcon from '@mui/icons-material/PaidRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { palette } from '@/theme';
import type { DashboardSummary } from '../types';
import { KpiCard } from './KpiCard';

type Props = {
  summary: DashboardSummary;
};

function formatMoney(cents: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(Math.round(cents / 100));
}

export function KpiGrid({ summary }: Props) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        gridTemplateColumns: {
          xs: '1fr',
          sm: 'repeat(2, 1fr)',
          lg: 'repeat(4, 1fr)',
        },
      }}
    >
      <KpiCard
        title="Reservaciones del día"
        value={String(summary.reservationsTotal)}
        caption={`${summary.inProgressCount} en curso · ${summary.readyCount} listas`}
        icon={<CalendarMonthRoundedIcon />}
        accent={palette.primaryContainer}
      />
      <KpiCard
        title="Ingresos del día"
        value={formatMoney(summary.revenueCents)}
        deltaPct={summary.weekly.revenueDeltaPct}
        caption="vs semana previa"
        icon={<PaidRoundedIcon />}
        accent={palette.tertiaryContainer}
      />
      <KpiCard
        title="Ocupación"
        value={`${summary.occupancyPct}%`}
        caption="minutos agendados / operativos"
        icon={<StorefrontRoundedIcon />}
        accent={palette.secondaryContainer}
      />
      <KpiCard
        title="Avance promedio"
        value={`${summary.avgProgressPct}%`}
        deltaPct={summary.weekly.reservationDeltaPct}
        caption={`${summary.weekly.thisWeekReservations} reservas esta semana`}
        icon={<TrendingUpRoundedIcon />}
        accent={palette.lavenderContainer}
      />
    </Box>
  );
}
