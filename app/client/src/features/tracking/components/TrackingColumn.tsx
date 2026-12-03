import { Box, Chip, Stack, Typography } from '@mui/material';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { palette } from '@/theme';
import type { Reservation } from '@/features/reservations/types';
import { TrackingCard } from './TrackingCard';

type Props = {
  columnKey: string;
  label: string;
  reservations: Reservation[];
  highlight?: boolean;
  onOpen: (code: string) => void;
};

const COLUMN_ACCENT: Record<string, { dot: string; bg: string }> = {
  Recepcion: { dot: palette.pink, bg: palette.pinkContainer },
  Bano: { dot: palette.tertiary, bg: palette.tertiaryContainer },
  'Corte y Secado': { dot: palette.primary, bg: palette.primaryContainer },
  'Listo para entrega': { dot: palette.secondary, bg: palette.secondaryContainer },
};

export function TrackingColumn({ columnKey, label, reservations, highlight, onOpen }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: `col:${columnKey}` });
  const accent = COLUMN_ACCENT[columnKey] ?? {
    dot: palette.primary,
    bg: palette.primaryContainer,
  };

  return (
    <Box
      ref={setNodeRef}
      sx={{
        flex: { xs: '0 0 85%', md: '1 1 0' },
        minWidth: { xs: 0, md: 0 },
        maxHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: isOver ? accent.bg : palette.sidebarBg,
        borderRadius: 4,
        p: 2,
        border: `1px solid ${highlight ? accent.dot : 'transparent'}`,
        transition: 'background-color 160ms, border-color 160ms',
        scrollSnapAlign: { xs: 'start', md: 'none' },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              bgcolor: accent.dot,
              flexShrink: 0,
            }}
          />
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            {label}
          </Typography>
        </Stack>
        <Chip
          size="small"
          label={reservations.length}
          sx={{
            bgcolor: palette.white,
            color: palette.ink,
            fontWeight: 700,
            minWidth: 32,
            border: `1px solid ${palette.sidebarBorder}`,
          }}
        />
      </Stack>

      <SortableContext
        items={reservations.map((r) => r.id)}
        strategy={verticalListSortingStrategy}
      >
        <Stack spacing={1.5} sx={{ overflowY: 'auto', pr: 0.5 }}>
          {reservations.length === 0 ? (
            <Box
              sx={{
                py: 4,
                textAlign: 'center',
                borderRadius: 3,
                border: `1px dashed ${palette.sidebarBorder}`,
                bgcolor: palette.white,
              }}
            >
              <Typography variant="caption" color="text.secondary">
                Aún nadie en esta etapa.
              </Typography>
            </Box>
          ) : (
            reservations.map((r) => (
              <TrackingCard key={r.id} reservation={r} onOpen={onOpen} />
            ))
          )}
        </Stack>
      </SortableContext>
    </Box>
  );
}
