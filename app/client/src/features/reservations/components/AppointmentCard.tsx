import { Box, Stack, Typography } from '@mui/material';
import { palette, stateColors } from '@/theme';
import { formatTime24 } from '@/lib/formatters';
import type { Reservation } from '../types';
import { StatusChip } from './StatusChip';

type Props = {
  reservation: Reservation;
  onClick?: (r: Reservation) => void;
};

const ACTIVE_STATUSES: Reservation['status'][] = [
  'PENDIENTE',
  'CONFIRMADA',
  'EN_CURSO',
  'LISTA',
];

export function AppointmentCard({ reservation: r, onClick }: Props) {
  const highlight = r.status === 'EN_CURSO';
  const addonCount = r.addons.length;

  return (
    <Box
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : -1}
      onClick={() => onClick?.(r)}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) onClick(r);
      }}
      sx={{
        p: 1.5,
        borderRadius: 2,
        bgcolor: highlight ? stateColors.cutDry.container : palette.white,
        border: `1px solid ${highlight ? palette.primary : palette.sidebarBorder}`,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 120ms',
        opacity: ACTIVE_STATUSES.includes(r.status) ? 1 : 0.65,
        '&:hover': onClick ? { transform: 'translateY(-1px)', boxShadow: 2 } : undefined,
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Typography
          sx={{
            fontFamily: 'Red Hat Mono, monospace',
            fontSize: 13,
            fontWeight: 600,
            color: palette.ink,
          }}
        >
          {formatTime24(r.startAt)} – {formatTime24(r.endAt)}
        </Typography>
        <StatusChip status={r.status} />
      </Stack>
      <Typography variant="subtitle2" sx={{ mt: 0.75, fontWeight: 700 }}>
        {r.petName}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {r.baseName}
        {addonCount > 0 ? ` · +${addonCount} adicional${addonCount === 1 ? '' : 'es'}` : ''}
      </Typography>
      <Typography
        variant="caption"
        display="block"
        color="text.secondary"
        sx={{ fontFamily: 'Red Hat Mono, monospace', mt: 0.25 }}
      >
        {r.code} · {r.tutorName}
      </Typography>
    </Box>
  );
}
