import {
  Box,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { palette } from '@/theme';
import type { ReservationStatus } from '@/features/reservations/types';
import type { DashboardReservationRow } from '../types';

type Props = {
  rows: DashboardReservationRow[];
};

type TabKey = 'all' | 'in_progress' | 'ready' | 'pending';

const TABS: { key: TabKey; label: string; match: (status: ReservationStatus) => boolean }[] = [
  { key: 'all', label: 'Todas', match: () => true },
  { key: 'in_progress', label: 'En curso', match: (s) => s === 'EN_CURSO' },
  { key: 'ready', label: 'Listas', match: (s) => s === 'LISTA' },
  { key: 'pending', label: 'Pendientes', match: (s) => s === 'PENDIENTE' || s === 'CONFIRMADA' },
];

const STATUS_STYLES: Record<ReservationStatus, { label: string; bg: string }> = {
  PENDIENTE: { label: 'Pendiente', bg: palette.surfaceContainer },
  CONFIRMADA: { label: 'Confirmada', bg: palette.secondaryContainer },
  EN_CURSO: { label: 'En curso', bg: palette.lavenderContainer },
  LISTA: { label: 'Lista', bg: palette.tertiaryContainer },
  ENTREGADA: { label: 'Entregada', bg: palette.primaryContainer },
  CANCELADA: { label: 'Cancelada', bg: palette.sidebarBorder },
  NO_SHOW: { label: 'No asistio', bg: palette.sidebarBorder },
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}

export function TrackingTable({ rows }: Props) {
  const [tab, setTab] = useState<TabKey>('all');

  const filtered = useMemo(() => {
    const t = TABS.find((x) => x.key === tab);
    return t ? rows.filter((r) => t.match(r.status)) : rows;
  }, [rows, tab]);

  return (
    <Card>
      <CardContent sx={{ p: 0 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2.5, pt: 2 }}>
          <Typography variant="h6">Seguimiento del dia</Typography>
          <Typography variant="caption" color="text.secondary">
            {filtered.length} de {rows.length}
          </Typography>
        </Stack>

        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v as TabKey)}
          variant="scrollable"
          sx={{ px: 2.5, borderBottom: `1px solid ${palette.sidebarBorder}` }}
        >
          {TABS.map((t) => (
            <Tab key={t.key} value={t.key} label={t.label} />
          ))}
        </Tabs>

        {filtered.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              No hay reservaciones para esta vista.
            </Typography>
          </Box>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Reservacion</TableCell>
                <TableCell>Mascota</TableCell>
                <TableCell>Estacion</TableCell>
                <TableCell>Horario</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell sx={{ minWidth: 160 }}>Avance</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((r) => {
                const style = STATUS_STYLES[r.status];
                return (
                  <TableRow key={r.id} hover>
                    <TableCell>
                      <Stack>
                        <Typography variant="body2" sx={{ fontFamily: 'Red Hat Mono', fontWeight: 600 }}>
                          {r.code}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {r.baseName}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack>
                        <Typography variant="body2">{r.petName}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {r.tutorName}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack>
                        <Typography variant="body2">{r.stationName}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {r.stylistName}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontFamily: 'Red Hat Mono' }}>
                        {formatTime(r.startAt)} – {formatTime(r.endAt)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={style.label}
                        sx={{ backgroundColor: style.bg, color: palette.ink, fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell>
                      {r.progressPct == null ? (
                        <Typography variant="caption" color="text.secondary">
                          sin seguimiento
                        </Typography>
                      ) : (
                        <Stack spacing={0.5}>
                          <LinearProgress
                            variant="determinate"
                            value={r.progressPct}
                            sx={{ height: 6, borderRadius: 3 }}
                          />
                          <Typography variant="caption" color="text.secondary">
                            {r.progressPct}% · {r.currentStageName ?? 'sin etapa activa'}
                          </Typography>
                        </Stack>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
