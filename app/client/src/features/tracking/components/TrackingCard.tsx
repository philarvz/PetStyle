import { Box, Chip, Stack, Typography } from '@mui/material';
import PetsRoundedIcon from '@mui/icons-material/PetsRounded';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { palette } from '@/theme';
import { formatTime24 } from '@/lib/formatters';
import type { Reservation } from '@/features/reservations/types';

type Props = {
  reservation: Reservation;
  onOpen: (code: string) => void;
  dragging?: boolean;
};

export function TrackingCard({ reservation: r, onOpen, dragging }: Props) {
  const sortable = useSortable({ id: r.id, data: { reservation: r } });
  const style = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
    opacity: sortable.isDragging || dragging ? 0.45 : 1,
  };

  const ready = r.status === 'LISTA';
  const notified = !!r.notifiedAt;

  return (
    <Box
      ref={sortable.setNodeRef}
      style={style}
      {...sortable.attributes}
      {...sortable.listeners}
      onClick={() => onOpen(r.code)}
      sx={{
        p: 2,
        borderRadius: 3,
        bgcolor: palette.white,
        border: `1px solid ${ready ? palette.tertiary : palette.sidebarBorder}`,
        boxShadow: ready
          ? `0 0 0 3px ${palette.tertiaryContainer}`
          : '0 1px 2px rgba(52, 48, 71, 0.04)',
        cursor: 'grab',
        transition: 'box-shadow 160ms, transform 160ms',
        '&:hover': {
          transform: 'translateY(-1px)',
          boxShadow: '0 4px 10px rgba(52, 48, 71, 0.08)',
        },
        '&:active': { cursor: 'grabbing' },
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
        <Stack direction="row" spacing={0.75} alignItems="center">
          <AccessTimeRoundedIcon sx={{ fontSize: 16, color: palette.inkMuted }} />
          <Typography
            variant="subtitle1"
            sx={{ fontWeight: 700, fontFamily: 'Red Hat Mono, monospace', lineHeight: 1 }}
          >
            {formatTime24(r.startAt)} – {formatTime24(r.endAt)}
          </Typography>
        </Stack>
        {ready ? (
          <Chip
            size="small"
            icon={
              notified ? (
                <CheckCircleRoundedIcon sx={{ fontSize: 14 }} />
              ) : (
                <NotificationsActiveRoundedIcon sx={{ fontSize: 14 }} />
              )
            }
            label={notified ? 'Avisado' : 'Listo'}
            sx={{
              bgcolor: notified ? palette.tertiaryContainer : palette.secondaryContainer,
              color: palette.ink,
              fontWeight: 700,
            }}
          />
        ) : null}
      </Stack>

      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            bgcolor: palette.pinkContainer,
            display: 'grid',
            placeItems: 'center',
            color: palette.ink,
            flexShrink: 0,
          }}
        >
          <PetsRoundedIcon />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.1 }} noWrap>
            {r.petName}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {r.baseName}
          </Typography>
        </Box>
      </Stack>

      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{
          mt: 1.5,
          pt: 1.5,
          borderTop: `1px dashed ${palette.sidebarBorder}`,
        }}
      >
        <StorefrontRoundedIcon sx={{ fontSize: 16, color: palette.inkMuted }} />
        <Typography variant="caption" sx={{ fontWeight: 600 }} noWrap>
          {r.stationName}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }} noWrap>
          {r.stylistName}
        </Typography>
      </Stack>

      <Typography
        variant="caption"
        sx={{
          display: 'block',
          mt: 1,
          fontFamily: 'Red Hat Mono, monospace',
          color: palette.inkMuted,
          letterSpacing: 0.5,
        }}
      >
        {r.code}
      </Typography>
    </Box>
  );
}
