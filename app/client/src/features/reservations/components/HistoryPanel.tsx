import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { palette } from '@/theme';
import { EmptyState } from '@/components/EmptyState';
import { RESERVATION_STATUS_LABEL } from '@/i18n/es';
import { listReservationHistory } from '../api';
import type { Reservation, ReservationStatus } from '../types';

const RANGE_OPTIONS = [
  { value: 7, label: 'Última semana' },
  { value: 15, label: 'Últimos 15 días' },
  { value: 30, label: 'Últimos 30 días' },
  { value: 60, label: 'Últimos 60 días' },
];

const FILTER_STATUSES: (ReservationStatus | 'ALL')[] = [
  'ALL',
  'ENTREGADA',
  'CANCELADA',
  'NO_SHOW',
];

function formatMoney(cents: number) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(Math.round(cents / 100));
}

function dayKey(iso: string) {
  return iso.slice(0, 10);
}

function labelForDay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('es-MX', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

const STATUS_BG: Record<ReservationStatus, string> = {
  PENDIENTE: palette.surfaceContainer,
  CONFIRMADA: palette.secondaryContainer,
  EN_CURSO: palette.lavenderContainer,
  LISTA: palette.tertiaryContainer,
  ENTREGADA: palette.primaryContainer,
  CANCELADA: palette.sidebarBorder,
  NO_SHOW: palette.sidebarBorder,
};

export function HistoryPanel() {
  const [days, setDays] = useState(30);
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReservationStatus>('ALL');

  const historyQuery = useQuery({
    queryKey: ['reservations-history', days],
    queryFn: () => listReservationHistory(days),
  });

  const filtered = useMemo(() => {
    if (!historyQuery.data) return [];
    const list = historyQuery.data;
    if (statusFilter === 'ALL') return list;
    return list.filter((r) => r.status === statusFilter);
  }, [historyQuery.data, statusFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, Reservation[]>();
    filtered.forEach((r) => {
      const k = dayKey(r.startAt);
      const arr = map.get(k) ?? [];
      arr.push(r);
      map.set(k, arr);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        alignItems={{ sm: 'center' }}
        sx={{ mb: 2 }}
      >
        <TextField
          select
          size="small"
          label="Rango"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          sx={{ minWidth: 200 }}
        >
          {RANGE_OPTIONS.map((r) => (
            <MenuItem key={r.value} value={r.value}>
              {r.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Estado"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'ALL' | ReservationStatus)
          }
          sx={{ minWidth: 200 }}
        >
          {FILTER_STATUSES.map((s) => (
            <MenuItem key={s} value={s}>
              {s === 'ALL' ? 'Todos' : RESERVATION_STATUS_LABEL[s as ReservationStatus]}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {historyQuery.isPending ? (
        <Stack alignItems="center" sx={{ py: 10 }}>
          <CircularProgress />
        </Stack>
      ) : historyQuery.isError ? (
        <Alert severity="error">No se pudo cargar el historial.</Alert>
      ) : grouped.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<HistoryRoundedIcon />}
              title="Sin reservaciones en este rango"
              description="Amplía el rango o cambia el filtro de estado para ver más registros."
            />
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2}>
          {grouped.map(([day, list]) => (
            <Card key={day}>
              <CardContent sx={{ p: 0 }}>
                <Box
                  sx={{
                    px: 2.5,
                    pt: 2,
                    pb: 1,
                    borderBottom: `1px solid ${palette.sidebarBorder}`,
                  }}
                >
                  <Typography variant="overline" sx={{ color: palette.inkMuted }}>
                    {labelForDay(day)}
                  </Typography>
                  <Typography variant="caption" sx={{ ml: 1, color: palette.inkMuted }}>
                    · {list.length} cita{list.length === 1 ? '' : 's'}
                  </Typography>
                </Box>
                <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 720 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Reservación</TableCell>
                      <TableCell>Mascota / Tutor</TableCell>
                      <TableCell>Estación</TableCell>
                      <TableCell>Horario</TableCell>
                      <TableCell>Estado</TableCell>
                      <TableCell align="right">Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {list.map((r) => (
                      <TableRow key={r.id} hover>
                        <TableCell>
                          <Typography
                            variant="body2"
                            sx={{ fontFamily: 'Red Hat Mono, monospace', fontWeight: 700 }}
                          >
                            {r.code}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {r.baseName}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{r.petName}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {r.tutorName}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{r.stationName}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {r.stylistName}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ fontFamily: 'Red Hat Mono, monospace' }}>
                          {new Date(r.startAt).toLocaleTimeString('es-MX', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {' – '}
                          {new Date(r.endAt).toLocaleTimeString('es-MX', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={RESERVATION_STATUS_LABEL[r.status]}
                            sx={{
                              bgcolor: STATUS_BG[r.status],
                              color: palette.ink,
                              fontWeight: 600,
                            }}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          {formatMoney(r.totalCents)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Box>
  );
}
