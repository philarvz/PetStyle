import { Box, Chip, Stack, Typography } from '@mui/material';
import PetsRoundedIcon from '@mui/icons-material/PetsRounded';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { palette, stateColors } from '@/theme';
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
      sx={{
        p: 1.5,
        borderRadius: 2,
        bgcolor: palette.white,
        border: `1px solid ${ready ? palette.tertiary : palette.sidebarBorder}`,
        boxShadow: ready ? `0 0 0 2px ${palette.tertiaryContainer}` : 'none',
        cursor: 'grab',
        '&:active': { cursor: 'grabbing' },
      }}
    >
      <Stack direction="row" spacing={1.25} alignItems="center">
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            bgcolor: palette.pinkContainer,
            display: 'grid',
            placeItems: 'center',
            color: palette.ink,
          }}
        >
          <PetsRoundedIcon fontSize="small" />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
            {r.petName}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {r.baseName}
          </Typography>
        </Box>
      </Stack>

      <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap' }}>
        <Chip
          size="small"
          label={`${formatTime24(r.endAt)}`}
          sx={{
            bgcolor: palette.surface,
            color: palette.ink,
            fontFamily: 'Red Hat Mono, monospace',
          }}
        />
        <Chip size="small" label={r.stationName} />
        <Chip size="small" label={r.stylistName} variant="outlined" />
      </Stack>

      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1 }}>
        <Typography
          variant="caption"
          sx={{ fontFamily: 'Red Hat Mono, monospace', color: palette.outline }}
          onClick={(e) => {
            e.stopPropagation();
            onOpen(r.code);
          }}
          role="button"
        >
          {r.code} · Ver
        </Typography>
        {ready && (
          <Chip
            size="small"
            label={notified ? 'Avisado' : 'Listo'}
            sx={{
              bgcolor: notified ? stateColors.ready.container : stateColors.drying.container,
              color: notified ? stateColors.ready.main : stateColors.drying.main,
              fontWeight: 700,
            }}
          />
        )}
      </Stack>
    </Box>
  );
}
