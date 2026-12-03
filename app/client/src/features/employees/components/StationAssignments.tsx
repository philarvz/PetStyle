import {
  Box,
  Card,
  CardContent,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { palette } from '@/theme';
import type { Station, Stylist } from '@/features/reservations/types';
import { assignStationStylist } from '../api';

type Props = {
  stations: Station[];
  stylists: Stylist[];
  onError?: (msg: string) => void;
};

export function StationAssignments({ stations, stylists, onError }: Props) {
  const qc = useQueryClient();

  const assign = useMutation({
    mutationFn: ({ stationId, stylistId }: { stationId: number; stylistId: number | null }) =>
      assignStationStylist(stationId, stylistId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stations'] });
      qc.invalidateQueries({ queryKey: ['stylists'] });
    },
    onError: (e: any) =>
      onError?.(e?.response?.data?.message ?? 'No se pudo asignar al titular.'),
  });

  const active = stylists.filter((s) => s.active);

  if (!stations.length) return null;

  return (
    <Box sx={{ mt: 4 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <StorefrontRoundedIcon sx={{ color: palette.primary }} />
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Estaciones del centro
        </Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Cada estación tiene una silla de corte, por lo que atiende un estilista a la vez. Aquí
        defines quién la ocupa por defecto; al agendar una cita se puede cambiar a cualquier otro
        miembro del equipo.
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
        }}
      >
        {stations
          .slice()
          .sort((a, b) => a.position - b.position)
          .map((s) => (
            <Card key={s.id}>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {s.name}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      fontFamily: 'Red Hat Mono, monospace',
                      color: palette.inkMuted,
                    }}
                  >
                    {s.openingTime?.slice(0, 5)}–{s.closingTime?.slice(0, 5)}
                  </Typography>
                </Stack>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Estilista por defecto"
                  helperText="Se puede reasignar cita por cita"
                  value={s.defaultStylist?.id ?? ''}
                  onChange={(e) =>
                    assign.mutate({
                      stationId: s.id,
                      stylistId: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  sx={{ mt: 2 }}
                >
                  <MenuItem value="">— Sin titular —</MenuItem>
                  {active.map((st) => (
                    <MenuItem key={st.id} value={st.id}>
                      {st.name}
                    </MenuItem>
                  ))}
                </TextField>
              </CardContent>
            </Card>
          ))}
      </Box>
    </Box>
  );
}
