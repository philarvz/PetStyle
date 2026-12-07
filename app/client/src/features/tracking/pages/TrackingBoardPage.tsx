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
import LoginRoundedIcon from '@mui/icons-material/LoginRounded';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { palette } from '@/theme';
import { REALTIME_POLL_INTERVAL_MS } from '@/api/queryClient';
import { useAuth } from '@/auth/AuthContext';
import { usePermissions } from '@/auth/permissions';
import { listStations } from '@/features/reservations/api';
import {
  advanceReservation,
  checkInReservation,
  getBoard,
  notifyAllReady,
} from '../api';
import { BOARD_COLUMNS, type BoardColumnKey } from '../types';
import { TrackingColumn } from '../components/TrackingColumn';
import { encodeTrackingSlug } from '../lib/slug';
import type { Reservation } from '@/features/reservations/types';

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

function columnOf(r: Reservation): BoardColumnKey {
  if (r.currentStage) return r.currentStage.name as BoardColumnKey;
  if (r.status === 'LISTA') return 'Listo para entrega';
  // Sin check-in todavia (PENDIENTE/CONFIRMADA): primera columna.
  return 'Recepcion';
}

export function TrackingBoardPage() {
  const navigate = useNavigate();
  const perms = usePermissions();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(todayIso());
  const [toast, setToast] = useState<{ msg: string; severity: 'success' | 'error' | 'info' } | null>(
    null,
  );

  const boardQuery = useQuery({
    queryKey: ['tracking-board', date],
    queryFn: () => getBoard(date),
    refetchInterval: REALTIME_POLL_INTERVAL_MS,
  });

  // Lider sin estacion asignada: modo observador (igual que en
  // /reservaciones). No deberia estar avisando tutores o registrando
  // ingresos de citas que no son de su perimetro operativo.
  const stationsQuery = useQuery({
    queryKey: ['stations'],
    queryFn: () => listStations(true),
  });
  const isLeaderOnStandby =
    user?.role === 'ESTILISTA_LIDER' &&
    !(stationsQuery.data ?? []).some((s) => s.defaultStylist?.userEmail === user?.email);

  const checkInMutation = useMutation({
    mutationFn: (id: number) => checkInReservation(id),
    onSuccess: () => invalidateAll(),
    onError: (e: any) =>
      setToast({ msg: e?.response?.data?.message ?? 'Error en check-in', severity: 'error' }),
  });

  const advanceMutation = useMutation({
    mutationFn: (id: number) => advanceReservation(id),
    onSuccess: () => invalidateAll(),
    onError: (e: any) =>
      setToast({ msg: e?.response?.data?.message ?? 'Error al avanzar', severity: 'error' }),
  });

  const notifyReadyMutation = useMutation({
    mutationFn: () => notifyAllReady(date),
    onSuccess: (n) => {
      setToast({
        msg:
          n === 0
            ? 'No había tutores pendientes de aviso.'
            : `${n} tutor${n === 1 ? '' : 'es'} avisado${n === 1 ? '' : 's'}.`,
        severity: 'success',
      });
      invalidateAll();
    },
    onError: () => setToast({ msg: 'Error al notificar', severity: 'error' }),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['tracking-board'] });
    queryClient.invalidateQueries({ queryKey: ['reservations'] });
    queryClient.invalidateQueries({ queryKey: ['reservations', 'pending-count'] });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
  );

  // Para la vista de hoy ocultamos las citas que todavia no deberian
  // mostrarse (status pendiente y hora futura) — esas aparecen abajo en
  // la banda "Próximas". Para vistas de fechas pasadas no filtramos.
  const now = new Date();
  const viewingToday = date === todayIso();

  const activeReservations = useMemo(
    () =>
      (boardQuery.data ?? []).filter((r) => {
        if (!viewingToday) return true;
        const started = r.status === 'EN_CURSO' || r.status === 'LISTA';
        if (started) return true;
        return new Date(r.startAt) <= now;
      }),
    [boardQuery.data, viewingToday, now],
  );

  const upcomingToday = useMemo(
    () =>
      viewingToday
        ? (boardQuery.data ?? []).filter(
            (r) =>
              (r.status === 'PENDIENTE' || r.status === 'CONFIRMADA') &&
              new Date(r.startAt) > now,
          )
        : [],
    [boardQuery.data, viewingToday, now],
  );

  const byColumn = useMemo(() => {
    const map: Record<BoardColumnKey, Reservation[]> = {
      Recepcion: [],
      'Baño': [],
      'Corte y Secado': [],
      'Listo para entrega': [],
    };
    for (const r of activeReservations) {
      map[columnOf(r)].push(r);
    }
    return map;
  }, [activeReservations]);

  const readyUnnotified = useMemo(
    () => (boardQuery.data ?? []).filter((r) => r.status === 'LISTA' && !r.notifiedAt).length,
    [boardQuery.data],
  );

  const handleDragEnd = (ev: DragEndEvent) => {
    const { active, over } = ev;
    if (!over) return;
    const overId = String(over.id);
    const r = (boardQuery.data ?? []).find((x) => x.id === active.id);
    if (!r) return;
    const targetKey = overId.startsWith('col:') ? (overId.slice(4) as BoardColumnKey) : null;
    if (!targetKey) return;

    const currentKey = columnOf(r);
    if (targetKey === currentKey) return;

    const positions: BoardColumnKey[] = [
      'Recepcion',
      'Baño',
      'Corte y Secado',
      'Listo para entrega',
    ];
    const curIdx = positions.indexOf(currentKey);
    const tgtIdx = positions.indexOf(targetKey);

    if (tgtIdx < curIdx) {
      setToast({ msg: 'No se puede retroceder una etapa.', severity: 'info' });
      return;
    }
    if (tgtIdx - curIdx > 1) {
      setToast({ msg: 'Solo se puede avanzar una etapa a la vez.', severity: 'info' });
      return;
    }
    // Avance de 1 etapa: si estaba sin check-in, hacer check-in (crea stages).
    if (!r.currentStage && r.status !== 'LISTA') {
      checkInMutation.mutate(r.id, {
        onSuccess: () => advanceMutation.mutate(r.id),
      });
    } else {
      advanceMutation.mutate(r.id);
    }
  };

  const openDetail = (id: number) => navigate(`/seguimiento/${encodeTrackingSlug(id)}`);

  // CheckIn rapido para reservaciones aun sin stages (confirmadas por confirmar hoy).
  const needCheckInCount = (boardQuery.data ?? []).filter(
    (r) => !r.currentStage && r.status !== 'LISTA' && r.status !== 'EN_CURSO',
  ).length;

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
          <Typography variant="h4">Listado de seguimientos</Typography>
          <Typography variant="body2" color="text.secondary">
            Tablero en vivo por estación de estética, tiempo restante y aviso de entrega a tutores.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Chip
            label={`${readyUnnotified} por avisar`}
            sx={{
              bgcolor: palette.secondaryContainer,
              color: palette.ink,
              fontWeight: 700,
            }}
          />
          {perms.canManageReservations && !isLeaderOnStandby ? (
            <Button
              variant="outlined"
              color="primary"
              startIcon={<CheckCircleOutlineRoundedIcon />}
              onClick={() => notifyReadyMutation.mutate()}
              disabled={readyUnnotified === 0 || notifyReadyMutation.isPending}
            >
              Avisar entregas
            </Button>
          ) : null}
          {perms.canManageReservations && !isLeaderOnStandby ? (
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddRoundedIcon />}
              onClick={() => navigate('/reservaciones')}
            >
              Registrar ingreso
            </Button>
          ) : null}
        </Stack>
      </Stack>

      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
        <IconButton size="small" onClick={() => setDate((d) => shiftIso(d, -1))}>
          <ChevronLeftRoundedIcon />
        </IconButton>
        <TextField
          type="date"
          size="small"
          value={date}
          onChange={(e) => {
            const t = todayIso();
            const v = e.target.value || t;
            setDate(v > t ? t : v);
          }}
          inputProps={{ max: todayIso() }}
          InputLabelProps={{ shrink: true }}
        />
        <IconButton
          size="small"
          disabled={date >= todayIso()}
          onClick={() => setDate((d) => shiftIso(d, 1))}
        >
          <ChevronRightRoundedIcon />
        </IconButton>
        <Button size="small" onClick={() => setDate(todayIso())} sx={{ textTransform: 'none' }}>
          Hoy
        </Button>
        {needCheckInCount > 0 && (
          <Chip
            icon={<LoginRoundedIcon />}
            label={`${needCheckInCount} por ingresar`}
            sx={{ bgcolor: palette.primaryContainer }}
          />
        )}
      </Stack>

      {boardQuery.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          No se pudo cargar el tablero.
        </Alert>
      )}

      {boardQuery.isLoading ? (
        <Stack alignItems="center" sx={{ py: 6 }}>
          <CircularProgress />
        </Stack>
      ) : (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <Box
            sx={{
              display: 'flex',
              gap: 2,
              pb: 2,
              alignItems: 'stretch',
              width: '100%',
              overflowX: { xs: 'auto', md: 'hidden' },
              scrollSnapType: { xs: 'x mandatory', md: 'none' },
            }}
          >
            {BOARD_COLUMNS.map((c) => (
              <TrackingColumn
                key={c.key}
                columnKey={c.key}
                label={c.label}
                reservations={byColumn[c.key]}
                onOpen={openDetail}
                highlight={c.key === 'Listo para entrega' && readyUnnotified > 0}
              />
            ))}
          </Box>
        </DndContext>
      )}

      {upcomingToday.length > 0 && (
        <Box
          sx={{
            mt: 3,
            p: 2.5,
            borderRadius: 3,
            bgcolor: palette.sidebarBg,
            border: `1px solid ${palette.sidebarBorder}`,
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
            <AccessTimeRoundedIcon sx={{ color: palette.inkMuted, fontSize: 18 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              Próximas citas del día
            </Typography>
            <Chip
              size="small"
              label={upcomingToday.length}
              sx={{ bgcolor: palette.white, fontWeight: 700 }}
            />
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
            Aparecerán en el tablero conforme llegue su horario.
          </Typography>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ overflowX: 'auto', pb: 0.5 }}
          >
            {upcomingToday
              .slice()
              .sort((a, b) => a.startAt.localeCompare(b.startAt))
              .map((r) => (
                <Box
                  key={r.id}
                  sx={{
                    minWidth: 220,
                    px: 2,
                    py: 1.5,
                    borderRadius: 2,
                    bgcolor: palette.white,
                    border: `1px solid ${palette.sidebarBorder}`,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ fontFamily: 'Red Hat Mono, monospace', fontWeight: 700 }}
                  >
                    {new Date(r.startAt).toLocaleTimeString('es-MX', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.25 }}>
                    {r.petName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {r.stationName} · {r.stylistName}
                  </Typography>
                </Box>
              ))}
          </Stack>
        </Box>
      )}

      <Snackbar
        open={!!toast}
        autoHideDuration={3500}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {toast ? <Alert severity={toast.severity}>{toast.msg}</Alert> : <div />}
      </Snackbar>
    </Box>
  );
}
