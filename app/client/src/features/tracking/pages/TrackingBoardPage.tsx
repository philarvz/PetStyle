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
import {
  advanceReservation,
  checkInReservation,
  getBoard,
  notifyAllReady,
} from '../api';
import { BOARD_COLUMNS, type BoardColumnKey } from '../types';
import { TrackingColumn } from '../components/TrackingColumn';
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

  const byColumn = useMemo(() => {
    const map: Record<BoardColumnKey, Reservation[]> = {
      Recepcion: [],
      Bano: [],
      'Corte y Secado': [],
      'Listo para entrega': [],
    };
    for (const r of boardQuery.data ?? []) {
      map[columnOf(r)].push(r);
    }
    return map;
  }, [boardQuery.data]);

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
      'Bano',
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

  const openDetail = (code: string) => navigate(`/seguimiento/${code}`);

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
          <Button
            variant="outlined"
            color="primary"
            startIcon={<CheckCircleOutlineRoundedIcon />}
            onClick={() => notifyReadyMutation.mutate()}
            disabled={readyUnnotified === 0 || notifyReadyMutation.isPending}
          >
            Avisar entregas
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddRoundedIcon />}
            onClick={() => navigate('/reservaciones')}
          >
            Registrar ingreso
          </Button>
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
          onChange={(e) => setDate(e.target.value)}
          InputLabelProps={{ shrink: true }}
        />
        <IconButton size="small" onClick={() => setDate((d) => shiftIso(d, 1))}>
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
              gap: 2.5,
              overflowX: 'auto',
              overflowY: 'hidden',
              pb: 2,
              alignItems: 'stretch',
              scrollSnapType: { md: 'x mandatory' },
              '& > *': { scrollSnapAlign: 'start' },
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
