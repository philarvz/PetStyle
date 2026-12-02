import { Avatar, Box, Stack, Typography } from '@mui/material';
import { palette } from '@/theme';
import { buildStationTimeline } from '../lib/slots';
import type { Reservation, Station } from '../types';
import { AppointmentCard } from './AppointmentCard';
import { FreeSlot } from './FreeSlot';

type Props = {
  station: Station;
  reservations: Reservation[];
  onCreateInSlot: (stationId: number, startMin: number) => void;
  onOpenReservation?: (r: Reservation) => void;
};

export function StationColumn({ station, reservations, onCreateInSlot, onOpenReservation }: Props) {
  const timeline = buildStationTimeline(station, reservations);
  const stylistName = station.defaultStylist?.name ?? '— Sin estilista —';

  return (
    <Box
      sx={{
        minWidth: 280,
        flex: '0 0 280px',
        bgcolor: palette.surface,
        borderRadius: 3,
        p: 2,
        border: `1px solid ${palette.sidebarBorder}`,
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
        <Avatar
          sx={{ bgcolor: palette.primaryContainer, color: palette.ink, width: 36, height: 36 }}
        >
          {stylistName.slice(0, 1)}
        </Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1 }}>
            {station.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {stylistName}
          </Typography>
        </Box>
        <Typography
          variant="caption"
          sx={{ fontFamily: 'Red Hat Mono, monospace', color: palette.outline }}
        >
          {station.openingTime.slice(0, 5)}–{station.closingTime.slice(0, 5)}
        </Typography>
      </Stack>

      <Stack spacing={1.25}>
        {timeline.length === 0 && (
          <FreeSlot
            startMin={9 * 60}
            endMin={19 * 60}
            onClick={() => onCreateInSlot(station.id, 9 * 60)}
          />
        )}
        {timeline.map((item, idx) =>
          item.kind === 'reservation' ? (
            <AppointmentCard
              key={`r-${item.reservation.id}`}
              reservation={item.reservation}
              onClick={onOpenReservation}
            />
          ) : (
            <FreeSlot
              key={`f-${idx}-${item.startMin}`}
              startMin={item.startMin}
              endMin={item.endMin}
              onClick={() => onCreateInSlot(station.id, item.startMin)}
            />
          ),
        )}
      </Stack>
    </Box>
  );
}
