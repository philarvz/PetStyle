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

export function TrackingColumn({ columnKey, label, reservations, highlight, onOpen }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: `col:${columnKey}` });

  return (
    <Box
      ref={setNodeRef}
      sx={{
        minWidth: 260,
        flex: '0 0 260px',
        bgcolor: isOver ? palette.primaryContainer : palette.surface,
        borderRadius: 3,
        p: 1.5,
        border: `1px solid ${highlight ? palette.primary : palette.sidebarBorder}`,
        transition: 'background 160ms',
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          {label}
        </Typography>
        <Chip
          size="small"
          label={reservations.length}
          sx={{ bgcolor: palette.primaryContainer, fontWeight: 700 }}
        />
      </Stack>

      <SortableContext
        items={reservations.map((r) => r.id)}
        strategy={verticalListSortingStrategy}
      >
        <Stack spacing={1.25}>
          {reservations.length === 0 ? (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ textAlign: 'center', py: 2 }}
            >
              Sin mascotas en esta etapa.
            </Typography>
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
