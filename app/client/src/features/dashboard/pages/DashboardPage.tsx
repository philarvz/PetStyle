import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { REALTIME_POLL_INTERVAL_MS } from '@/api/queryClient';
import { getDashboardSummary } from '../api';
import { KpiGrid } from '../components/KpiGrid';
import { PopularPackages } from '../components/PopularPackages';
import { TrackingTable } from '../components/TrackingTable';

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

function shiftIso(iso: string, delta: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + delta);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

function formatHuman(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('es-MX', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [date, setDate] = useState<string>(todayIso());

  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', date],
    queryFn: () => getDashboardSummary(date),
    refetchInterval: REALTIME_POLL_INTERVAL_MS,
  });

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ md: 'flex-end' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4">Panel de estética y spa</Typography>
          <Typography variant="body2" color="text.secondary">
            Reservaciones, ingresos y avance del día en tiempo casi real.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} alignItems="center">
          <Stack direction="row" spacing={0.5} alignItems="center">
            <IconButton size="small" onClick={() => setDate((d) => shiftIso(d, -1))}>
              <ChevronLeftRoundedIcon />
            </IconButton>
            <TextField
              type="date"
              size="small"
              value={date}
              onChange={(e) => setDate(e.target.value || todayIso())}
              sx={{ minWidth: 160 }}
            />
            <IconButton size="small" onClick={() => setDate((d) => shiftIso(d, 1))}>
              <ChevronRightRoundedIcon />
            </IconButton>
          </Stack>
          <Button variant="outlined" onClick={() => navigate('/paquetes')}>
            Crear paquete
          </Button>
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={() => navigate('/reservaciones')}
          >
            Agendar cita
          </Button>

        </Stack>
      </Stack>

      <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 0.6 }}>
        {formatHuman(date)}
      </Typography>

      {summaryQuery.isPending ? (
        <Stack alignItems="center" sx={{ py: 10 }}>
          <CircularProgress />
        </Stack>
      ) : summaryQuery.isError ? (
        <Alert severity="error" sx={{ mt: 2 }}>
          No se pudo cargar el resumen. Intenta recargar.
        </Alert>
      ) : (
        <Stack spacing={3} sx={{ mt: 2 }}>
          <KpiGrid summary={summaryQuery.data} />

          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' },
            }}
          >
            <TrackingTable rows={summaryQuery.data.tracking} />
            <PopularPackages packages={summaryQuery.data.popularPackages} />
          </Box>
        </Stack>
      )}
    </Box>
  );
}
