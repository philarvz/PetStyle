import {
  Alert,
  Avatar,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  LinearProgress,
  Link as MuiLink,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded';
import PetsRoundedIcon from '@mui/icons-material/PetsRounded';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { palette, stateColors } from '@/theme';
import { REALTIME_POLL_INTERVAL_MS } from '@/api/queryClient';
import { formatMxn, formatTime24 } from '@/lib/formatters';
import { listReservations } from '@/features/reservations/api';
import {
  advanceReservation,
  checkInReservation,
  deliverReservation,
  notifyTutor,
  updateStageNotes,
} from '../api';
import { NotificationTimeline } from '@/features/notifications/components/NotificationTimeline';
import { decodeTrackingSlug } from '../lib/slug';
import type { ReservationStage } from '@/features/reservations/types';

const STAGE_STATUS_LABEL: Record<ReservationStage['status'], string> = {
  PENDIENTE: 'Pendiente',
  EN_CURSO: 'En curso',
  LISTO: 'Listo',
};

const STAGE_STATUS_COLOR: Record<ReservationStage['status'], { bg: string; fg: string }> = {
  PENDIENTE: { bg: palette.surface, fg: palette.outline },
  EN_CURSO: { bg: stateColors.cutDry.container, fg: stateColors.cutDry.main },
  LISTO: { bg: stateColors.ready.container, fg: stateColors.ready.main },
};

function fmtTime(iso: string | null): string {
  if (!iso) return '—';
  return formatTime24(iso);
}

export function TrackingDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { slug } = useParams();
  const reservationId = decodeTrackingSlug(slug);
  const [toast, setToast] = useState<{ msg: string; severity: 'success' | 'error' | 'info' } | null>(
    null,
  );
  const [generalNote, setGeneralNote] = useState('');
  const [generalNoteStageId, setGeneralNoteStageId] = useState<number | null>(null);

  // El slug de la URL decodea al id numerico. Escaneamos ±3 dias para
  // encontrar la reservacion correspondiente (el listado va por fecha).
  const reservationQuery = useQuery({
    queryKey: ['tracking-detail', reservationId],
    queryFn: async () => {
      if (reservationId == null) return null;
      const today = new Date();
      for (let offset = -3; offset <= 3; offset++) {
        const d = new Date(today);
        d.setDate(d.getDate() + offset);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate(),
        ).padStart(2, '0')}`;
        const items = await listReservations({ date: iso });
        const match = items.find((r) => r.id === reservationId);
        if (match) return match;
      }
      return null;
    },
    refetchInterval: REALTIME_POLL_INTERVAL_MS,
    enabled: reservationId != null,
  });

  const r = reservationQuery.data;

  useEffect(() => {
    if (r) {
      const stage = r.stages.find((s) => s.status === 'EN_CURSO') ?? null;
      setGeneralNoteStageId(stage?.id ?? null);
      setGeneralNote(stage?.notes ?? '');
    }
  }, [r]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['tracking-detail'] });
    queryClient.invalidateQueries({ queryKey: ['tracking-board'] });
    queryClient.invalidateQueries({ queryKey: ['reservations'] });
    queryClient.invalidateQueries({ queryKey: ['reservations', 'pending-count'] });
    if (r) queryClient.invalidateQueries({ queryKey: ['notifications', r.id] });
  };

  const checkInMutation = useMutation({
    mutationFn: () => checkInReservation(r!.id),
    onSuccess: () => invalidate(),
    onError: (e: any) =>
      setToast({ msg: e?.response?.data?.message ?? 'Error en check-in', severity: 'error' }),
  });

  const advanceMutation = useMutation({
    mutationFn: () => advanceReservation(r!.id),
    onSuccess: () => invalidate(),
    onError: (e: any) =>
      setToast({ msg: e?.response?.data?.message ?? 'Error al avanzar', severity: 'error' }),
  });

  const notifyMutation = useMutation({
    mutationFn: () => notifyTutor(r!.id),
    onSuccess: () => {
      setToast({ msg: 'Tutor avisado.', severity: 'success' });
      invalidate();
    },
    onError: (e: any) =>
      setToast({ msg: e?.response?.data?.message ?? 'Error al avisar', severity: 'error' }),
  });

  const deliverMutation = useMutation({
    mutationFn: () => deliverReservation(r!.id),
    onSuccess: () => {
      setToast({ msg: 'Entregada.', severity: 'success' });
      invalidate();
      navigate('/seguimiento');
    },
    onError: (e: any) =>
      setToast({ msg: e?.response?.data?.message ?? 'Error al entregar', severity: 'error' }),
  });

  const saveNoteMutation = useMutation({
    mutationFn: () =>
      updateStageNotes(generalNoteStageId!, generalNote),
    onSuccess: () => {
      setToast({ msg: 'Notas guardadas.', severity: 'success' });
      invalidate();
    },
  });

  if (reservationQuery.isLoading) {
    return (
      <Stack alignItems="center" sx={{ py: 6 }}>
        <CircularProgress />
      </Stack>
    );
  }

  if (!r) {
    return (
      <Alert severity="info">
        No se encontró la reservación. Verifica el enlace o consulta el{' '}
        <MuiLink component={RouterLink} to="/seguimiento">
          tablero
        </MuiLink>
        .
      </Alert>
    );
  }

  const canAdvance =
    r.currentStage !== null || r.status === 'CONFIRMADA' || r.status === 'PENDIENTE';
  const canNotify = r.status === 'LISTA';
  const canDeliver = r.status === 'LISTA';
  const needCheckIn = r.stages.length === 0;

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 1 }}>
        <MuiLink component={RouterLink} to="/seguimiento" underline="hover">
          Seguimiento
        </MuiLink>
        <Typography color="text.primary">{r.code}</Typography>
      </Breadcrumbs>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ md: 'flex-end' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4">Seguimiento de cita — {r.petName}</Typography>
          <Typography variant="body2" color="text.secondary">
            {r.code} · {r.stationName} · {r.stylistName}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            color="primary"
            startIcon={<NotificationsActiveRoundedIcon />}
            disabled={!canNotify || notifyMutation.isPending}
            onClick={() => notifyMutation.mutate()}
          >
            Notificar al tutor
          </Button>
          <Button
            variant="outlined"
            color="success"
            startIcon={<LocalShippingRoundedIcon />}
            disabled={!canDeliver || deliverMutation.isPending}
            onClick={() => deliverMutation.mutate()}
          >
            Marcar entregada
          </Button>
          {needCheckIn ? (
            <Button
              variant="contained"
              color="primary"
              disabled={checkInMutation.isPending}
              onClick={() => checkInMutation.mutate()}
            >
              Registrar ingreso
            </Button>
          ) : (
            <Button
              variant="contained"
              color="primary"
              startIcon={<ArrowForwardRoundedIcon />}
              disabled={!canAdvance || advanceMutation.isPending}
              onClick={() => advanceMutation.mutate()}
            >
              Avanzar etapa
            </Button>
          )}
        </Stack>
      </Stack>

      {/* KPIs */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 3,
        }}
      >
        <Card>
          <CardContent>
            <Typography variant="caption" color="text.secondary">
              Progreso total
            </Typography>
            <Typography variant="h3" sx={{ my: 1 }}>
              {r.progressPct ?? 0}%
            </Typography>
            <LinearProgress
              variant="determinate"
              value={r.progressPct ?? 0}
              sx={{
                height: 8,
                borderRadius: 999,
                bgcolor: palette.surface,
                '& .MuiLinearProgress-bar': { bgcolor: palette.primary },
              }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              {r.currentStage
                ? `Etapa ${r.currentStage.position} de ${r.stages.length} en curso`
                : r.status === 'LISTA'
                ? 'Servicio terminado'
                : 'Aún sin ingresar'}
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="caption" color="text.secondary">
              Etapa actual
            </Typography>
            <Typography variant="h5" sx={{ my: 1 }}>
              {r.currentStage?.name ?? (r.status === 'LISTA' ? 'Listo para entrega' : '—')}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {r.stationName} · {r.stylistName}
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="caption" color="text.secondary">
              Entrega estimada
            </Typography>
            <Typography
              variant="h5"
              sx={{ my: 1, fontFamily: 'Red Hat Mono, monospace' }}
            >
              {formatTime24(r.endAt)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Status actual: {r.status}
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="caption" color="text.secondary">
              Total paquete
            </Typography>
            <Typography variant="h5" sx={{ my: 1 }}>
              {formatMxn(r.totalCents)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {r.baseName} · {r.totalDurationMin} min
            </Typography>
          </CardContent>
        </Card>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' },
          gap: 2,
        }}
      >
        {/* Stages table */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Etapas del servicio {r.baseName}
            </Typography>
            {r.stages.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Aún sin check-in. Al registrar el ingreso se generarán las etapas estándar.
              </Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Etapa</TableCell>
                    <TableCell>Inicio planeado</TableCell>
                    <TableCell>Inicio real</TableCell>
                    <TableCell>Fin real</TableCell>
                    <TableCell>Estado</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {r.stages.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>{s.name}</TableCell>
                      <TableCell sx={{ fontFamily: 'Red Hat Mono, monospace' }}>
                        {fmtTime(s.plannedAt)}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'Red Hat Mono, monospace' }}>
                        {fmtTime(s.startedAt)}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'Red Hat Mono, monospace' }}>
                        {fmtTime(s.completedAt)}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={STAGE_STATUS_LABEL[s.status]}
                          sx={{
                            bgcolor: STAGE_STATUS_COLOR[s.status].bg,
                            color: STAGE_STATUS_COLOR[s.status].fg,
                            fontWeight: 600,
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Pet + notes */}
        <Stack spacing={2}>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                <Avatar sx={{ bgcolor: palette.pinkContainer, color: palette.ink }}>
                  <PetsRoundedIcon />
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    {r.petName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {r.petBreed ?? '—'}
                  </Typography>
                </Box>
              </Stack>
              <Typography variant="caption" display="block" color="text.secondary">
                Tutor
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                {r.tutorName}
              </Typography>
              <Typography variant="caption" display="block" color="text.secondary">
                Reserva
              </Typography>
              <Typography variant="body2" sx={{ fontFamily: 'Red Hat Mono, monospace' }}>
                {r.code}
              </Typography>
              {r.notifiedAt && (
                <Chip
                  label={`Avisado ${new Date(r.notifiedAt).toLocaleTimeString('es-MX', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`}
                  size="small"
                  sx={{
                    mt: 1,
                    bgcolor: stateColors.ready.container,
                    color: stateColors.ready.main,
                    fontWeight: 600,
                  }}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Notas de la etapa en curso
              </Typography>
              {generalNoteStageId ? (
                <>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    value={generalNote}
                    onChange={(e) => setGeneralNote(e.target.value)}
                  />
                  <Button
                    fullWidth
                    variant="outlined"
                    sx={{ mt: 1 }}
                    onClick={() => saveNoteMutation.mutate()}
                    disabled={saveNoteMutation.isPending}
                  >
                    Guardar notas
                  </Button>
                </>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No hay una etapa en curso para anotar.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Stack>
      </Box>

      <Box sx={{ mt: 3 }}>
        <NotificationTimeline reservationId={r.id} />
      </Box>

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
