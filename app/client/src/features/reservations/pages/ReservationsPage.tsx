import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { palette } from '@/theme';
import { REALTIME_POLL_INTERVAL_MS } from '@/api/queryClient';
import { useAuth } from '@/auth/AuthContext';
import { usePermissions } from '@/auth/permissions';
import {
  confirmReservations,
  createReservation,
  listReservations,
  listStations,
  listStylists,
} from '../api';
import { StationColumn } from '../components/StationColumn';
import { NewAppointmentDialog } from '../components/NewAppointmentDialog';
import { HistoryPanel } from '../components/HistoryPanel';
import { PendingReservationsBanner } from '../components/PendingReservationsBanner';
import { Tab, Tabs } from '@mui/material';
import { toLocalIso } from '../lib/slots';
import { listTutors } from '@/features/clients/api';
import { listPackages } from '@/features/packages/api';
import { listServices } from '@/features/services/api';
import { usePendingReservations } from '@/pwa/usePendingReservations';

function todayIso(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function shiftIso(dateIso: string, deltaDays: number): string {
  const d = new Date(`${dateIso}T00:00:00`);
  d.setDate(d.getDate() + deltaDays);
  return toIsoDate(d);
}

function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('es-MX', {
  weekday: 'long',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

export function ReservationsPage() {
  const queryClient = useQueryClient();
  const perms = usePermissions();
  const { user } = useAuth();
  const [tab, setTab] = useState<'today' | 'history'>('today');
  const [date, setDate] = useState<string>(todayIso());

  const viewingToday = date === todayIso();
  const nowMin = (() => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  })();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogDefaults, setDialogDefaults] =
    useState<{ stationId?: number; startAt?: string } | undefined>(undefined);
  const [toast, setToast] = useState<{ msg: string; severity: 'success' | 'error' } | null>(null);

  const stationsQuery = useQuery({
    queryKey: ['stations'],
    queryFn: () => listStations(true),
  });

  const stylistsQuery = useQuery({
    queryKey: ['stylists'],
    queryFn: () => listStylists(true),
  });

  // Catalogos usados por el banner de pendientes para resolver los IDs
  // crudos del payload offline a nombres (mascota, estacion, servicio...).
  // staleTime generoso: casi nunca cambian.
  const pendingTutorsQuery = useQuery({
    queryKey: ['tutors', 'for-pending-banner'],
    queryFn: () => listTutors({ size: 200 }),
    staleTime: 60_000,
  });
  const pendingPackagesQuery = useQuery({
    queryKey: ['packages', 'for-pending-banner'],
    queryFn: () => listPackages({ size: 200 }),
    staleTime: 60_000,
  });
  const pendingServicesQuery = useQuery({
    queryKey: ['services', 'for-pending-banner'],
    queryFn: () => listServices({ size: 200 }),
    staleTime: 60_000,
  });

  const pendingOfflineReservations = usePendingReservations('/api/reservations');

  const reservationsQuery = useQuery({
    queryKey: ['reservations', date],
    queryFn: () => listReservations({ date }),
    refetchInterval: REALTIME_POLL_INTERVAL_MS,
  });

  const createMutation = useMutation({
    mutationFn: createReservation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      queryClient.invalidateQueries({ queryKey: ['reservations', 'pending-count'] });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: () => confirmReservations(date),
    onSuccess: (updated) => {
      setToast({
        msg:
          updated === 0
            ? 'No había reservaciones pendientes para confirmar.'
            : `${updated} reservación${updated === 1 ? '' : 'es'} confirmada${
                updated === 1 ? '' : 's'
              }.`,
        severity: 'success',
      });
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      queryClient.invalidateQueries({ queryKey: ['reservations', 'pending-count'] });
    },
    onError: () => setToast({ msg: 'Error al confirmar reservaciones.', severity: 'error' }),
  });

  const reservations = reservationsQuery.data ?? [];
  const allStations = useMemo(
    () => (stationsQuery.data ?? []).slice().sort((a, b) => a.position - b.position),
    [stationsQuery.data],
  );
  // Para un estilista, el backend ya oculta al titular de estaciones
  // ajenas (defaultStylist=null). Filtramos las columnas a mostrar: las
  // mias por titularidad + aquellas donde tengo al menos una cita ese
  // dia. Asi no pinta un wall de estaciones vacias ajenas, pero si ve
  // sus citas puntuales cuando se las asignaron en otra estacion.
  const stations = useMemo(() => {
    if (!perms.isFloorStaff) return allStations;
    const myStationIds = new Set(reservations.map((r) => r.stationId));
    return allStations.filter((s) => s.defaultStylist != null || myStationIds.has(s.id));
  }, [allStations, perms.isFloorStaff, reservations]);
  const stylists = stylistsQuery.data ?? [];

  // Un ESTILISTA_LIDER sin estacion asignada queda en modo observador:
  // no puede confirmar citas ajenas ni crear nuevas desde /reservaciones
  // porque no hay un perimetro operativo claro. ADMIN sigue con control
  // total (puede confirmar/crear en cualquier estacion) y el lider con
  // al menos una estacion titular mantiene sus acciones.
  const isLeaderOnStandby =
    user?.role === 'ESTILISTA_LIDER' &&
    !allStations.some((s) => s.defaultStylist?.userEmail === user?.email);
  const canConfirm = perms.canViewRevenueData && !isLeaderOnStandby;
  const canCreate = perms.canManageReservations && !isLeaderOnStandby;

  const pendingCount = reservations.filter((r) => r.status === 'PENDIENTE').length;

  const reservationsByStation = useMemo(() => {
    const map = new Map<number, typeof reservations>();
    for (const r of reservations) {
      if (!map.has(r.stationId)) map.set(r.stationId, []);
      map.get(r.stationId)!.push(r);
    }
    return map;
  }, [reservations]);

  const openCreateInSlot = (stationId: number, startMin: number) => {
    const startAt = toLocalIso(date, startMin);
    setDialogDefaults({ stationId, startAt });
    setDialogOpen(true);
  };

  const openCreateFresh = () => {
    setDialogDefaults(undefined);
    setDialogOpen(true);
  };

  const subtitle = (() => {
    const d = new Date(`${date}T00:00:00`);
    const pretty = DATE_FORMATTER.format(d).replace(/^./, (c) => c.toUpperCase());
    return `${pretty} · Disponibilidad de mesas de estética y citas confirmadas`;
  })();

  const loading = stationsQuery.isLoading || reservationsQuery.isLoading;
  const errorMsg =
    stationsQuery.isError
      ? 'No se pudieron cargar las estaciones.'
      : reservationsQuery.isError
      ? 'No se pudieron cargar las reservaciones.'
      : null;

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
          <Typography variant="h4">Reservaciones por estación</Typography>
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Chip
            label={`${pendingCount} pendiente${pendingCount === 1 ? '' : 's'}`}
            sx={{
              bgcolor: palette.secondaryContainer,
              color: palette.ink,
              fontWeight: 700,
            }}
          />
          {canConfirm ? (
            <Button
              variant="outlined"
              color="primary"
              startIcon={<CheckCircleOutlineRoundedIcon />}
              onClick={() => confirmMutation.mutate()}
              disabled={pendingCount === 0 || confirmMutation.isPending}
            >
              Confirmar citas
            </Button>
          ) : null}
          {canCreate ? (
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddRoundedIcon />}
              onClick={openCreateFresh}
            >
              Nueva cita
            </Button>
          ) : null}
        </Stack>
      </Stack>

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v as 'today' | 'history')}
        sx={{
          mb: 2,
          borderBottom: `1px solid ${palette.sidebarBorder}`,
        }}
      >
        <Tab value="today" label="Agenda del día" />
        <Tab value="history" label="Historial" />
      </Tabs>

      {tab === 'history' ? (
        <HistoryPanel />
      ) : (
        <>
          <PendingReservationsBanner
            entries={pendingOfflineReservations}
            stations={stationsQuery.data ?? []}
            stylists={stylistsQuery.data ?? []}
            packages={(pendingPackagesQuery.data?.content ?? []).map((p) => ({ id: p.id, name: p.name }))}
            services={(pendingServicesQuery.data?.content ?? []).map((s) => ({ id: s.id, name: s.name }))}
            tutors={pendingTutorsQuery.data ?? undefined}
            online={typeof navigator !== 'undefined' ? navigator.onLine : true}
          />
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
            <IconButton onClick={() => setDate((d) => shiftIso(d, -1))} size="small">
              <ChevronLeftRoundedIcon />
            </IconButton>
            <TextField
              type="date"
              size="small"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <IconButton onClick={() => setDate((d) => shiftIso(d, 1))} size="small">
              <ChevronRightRoundedIcon />
            </IconButton>
            <Button
              size="small"
              onClick={() => setDate(todayIso())}
              sx={{ textTransform: 'none' }}
            >
              Hoy
            </Button>
          </Stack>

          {errorMsg && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorMsg}
            </Alert>
          )}

          {loading ? (
            <Stack alignItems="center" sx={{ py: 6 }}>
              <CircularProgress />
            </Stack>
          ) : (
            <Box
              sx={{
                display: 'flex',
                gap: 2,
                overflowX: 'auto',
                pb: 2,
                alignItems: 'flex-start',
                scrollSnapType: { xs: 'x mandatory', md: 'none' },
                '& > *': {
                  scrollSnapAlign: { xs: 'start', md: 'none' },
                  minWidth: { xs: '85%', sm: 320 },
                  flexShrink: 0,
                },
              }}
            >
              {stations.map((s) => (
                <StationColumn
                  key={s.id}
                  station={s}
                  reservations={reservationsByStation.get(s.id) ?? []}
                  onCreateInSlot={openCreateInSlot}
                  nowMin={viewingToday ? nowMin : null}
                  isPastDay={date < todayIso()}
                />
              ))}
              {stations.length === 0 && (
                <Alert severity="info">No hay estaciones activas configuradas.</Alert>
              )}
            </Box>
          )}
        </>
      )}

      <NewAppointmentDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={() => {
          // El OfflineSyncManager muestra el toast ("Reserva guardada..."
          // o "Reserva confirmada en el servidor") segun el estado de la
          // red, asi que aqui solo cerramos el modal para no duplicar.
          setDialogOpen(false);
        }}
        stations={stations}
        stylists={stylists}
        defaults={dialogDefaults}
        onSubmit={async (payload) => {
          await createMutation.mutateAsync(payload);
          return { queued: true };
        }}
      />

      <Snackbar
        open={!!toast}
        autoHideDuration={4000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {toast ? <Alert severity={toast.severity}>{toast.msg}</Alert> : <div />}
      </Snackbar>
    </Box>
  );
}
