import { Box } from '@mui/material';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import PlayCircleRoundedIcon from '@mui/icons-material/PlayCircleRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { palette } from '@/theme';
import type { DashboardSummary } from '../types';
import { KpiCard } from './KpiCard';

type Props = {
  summary: DashboardSummary;
};

export function PersonalKpiGrid({ summary }: Props) {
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
        title="Mis citas"
        value={String(summary.reservationsTotal)}
        caption="En tu agenda del día"
        icon={<CalendarMonthRoundedIcon />}
        accent={palette.primaryContainer}
      />
      <KpiCard
        title="En curso"
        value={String(summary.inProgressCount)}
        caption="Atendiendo ahora"
        icon={<PlayCircleRoundedIcon />}
        accent={palette.lavenderContainer}
      />
      <KpiCard
        title="Entregadas"
        value={String(summary.deliveredCount)}
        caption={`${summary.readyCount} listas para recoger`}
        icon={<CheckCircleRoundedIcon />}
        accent={palette.tertiaryContainer}
      />
      <KpiCard
        title="Avance promedio"
        value={`${summary.avgProgressPct}%`}
        caption="Etapas completadas de tus citas"
        icon={<TrendingUpRoundedIcon />}
        accent={palette.secondaryContainer}
      />
    </Box>
  );
}
