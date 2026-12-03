import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  MenuItem,
  Pagination,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import FilterAltOffRoundedIcon from '@mui/icons-material/FilterAltOffRounded';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { palette } from '@/theme';
import { searchAudit } from '../api';
import type { AuditEvent } from '../types';

const ENTITY_TYPES = ['', 'Reservation', 'User'] as const;
const ACTIONS = [
  '',
  'RESERVATION_CREATED',
  'RESERVATION_UPDATED',
  'TRACKING_CHECK_IN',
  'TRACKING_STAGE_ADVANCED',
  'TRACKING_NOTIFIED',
  'TRACKING_DELIVERED',
  'AUTH_LOGIN',
  'AUTH_LOGIN_FAILED',
  'AUTH_LOGIN_DENIED',
] as const;

const PAGE_SIZE = 25;

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function actionChipColor(action: string): string {
  if (action.startsWith('AUTH_LOGIN_')) return palette.primaryContainer;
  if (action.startsWith('AUTH_')) return palette.tertiaryContainer;
  if (action.startsWith('TRACKING_')) return palette.lavenderContainer;
  if (action.startsWith('RESERVATION_')) return palette.secondaryContainer;
  return palette.surfaceContainer;
}

export function AuditPage() {
  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');
  const [actorEmail, setActorEmail] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);

  const filters = useMemo(
    () => ({ entityType, action, actorEmail, from, to, page, size: PAGE_SIZE }),
    [entityType, action, actorEmail, from, to, page],
  );

  const query = useQuery({
    queryKey: ['audit', filters],
    queryFn: () => searchAudit(filters),
  });

  const clear = () => {
    setEntityType('');
    setAction('');
    setActorEmail('');
    setFrom('');
    setTo('');
    setPage(0);
  };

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
          <Typography variant="h4">Bitácora de actividad</Typography>
          <Typography variant="body2" color="text.secondary">
            Quién hizo qué, cuándo y sobre qué reservación o usuario.
          </Typography>
        </Box>
      </Stack>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            alignItems={{ md: 'flex-end' }}
          >
            <TextField
              select
              label="Tipo"
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value);
                setPage(0);
              }}
              size="small"
              sx={{ minWidth: 160 }}
            >
              {ENTITY_TYPES.map((t) => (
                <MenuItem key={t || 'all'} value={t}>
                  {t || 'Todos'}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Acción"
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(0);
              }}
              size="small"
              sx={{ minWidth: 220 }}
            >
              {ACTIONS.map((a) => (
                <MenuItem key={a || 'all'} value={a}>
                  {a || 'Todas'}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Correo del actor"
              value={actorEmail}
              onChange={(e) => {
                setActorEmail(e.target.value);
                setPage(0);
              }}
              size="small"
              sx={{ minWidth: 220 }}
            />
            <TextField
              type="date"
              label="Desde"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(0);
              }}
              size="small"
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              type="date"
              label="Hasta"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(0);
              }}
              size="small"
              InputLabelProps={{ shrink: true }}
            />
            <Button
              variant="outlined"
              onClick={clear}
              startIcon={<FilterAltOffRoundedIcon />}
            >
              Limpiar
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: 0 }}>
          {query.isPending ? (
            <Stack alignItems="center" sx={{ py: 10 }}>
              <CircularProgress />
            </Stack>
          ) : query.isError ? (
            <Alert severity="error" sx={{ m: 2 }}>
              No se pudo cargar la bitacora.
            </Alert>
          ) : query.data.content.length === 0 ? (
            <Box sx={{ py: 8, textAlign: 'center' }}>
              <Typography variant="h6" color="text.secondary">
                Sin eventos para los filtros elegidos
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Ajusta las fechas o la acción para ver más registros.
              </Typography>
            </Box>
          ) : (
            <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 760 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Cuando</TableCell>
                  <TableCell>Actor</TableCell>
                  <TableCell>Acción</TableCell>
                  <TableCell>Entidad</TableCell>
                  <TableCell>Detalle</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {query.data.content.map((e: AuditEvent) => (
                  <TableRow key={e.id} hover>
                    <TableCell sx={{ fontFamily: 'Red Hat Mono' }}>
                      {formatDateTime(e.occurredAt)}
                    </TableCell>
                    <TableCell>
                      <Stack>
                        <Typography variant="body2">
                          {e.actorName ?? e.actorEmail ?? '—'}
                        </Typography>
                        {e.actorName && e.actorEmail ? (
                          <Typography variant="caption" color="text.secondary">
                            {e.actorEmail}
                          </Typography>
                        ) : null}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={e.action}
                        sx={{
                          backgroundColor: actionChipColor(e.action),
                          color: palette.ink,
                          fontWeight: 600,
                          fontFamily: 'Red Hat Mono',
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {e.entityType}
                        {e.entityId != null ? ` #${e.entityId}` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{e.summary ?? '—'}</Typography>
                      {e.metadata ? (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ fontFamily: 'Red Hat Mono' }}
                        >
                          {e.metadata}
                        </Typography>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </Box>
          )}
        </CardContent>
      </Card>

      {query.data && query.data.totalPages > 1 ? (
        <Stack direction="row" justifyContent="center" sx={{ mt: 2 }}>
          <Pagination
            count={query.data.totalPages}
            page={page + 1}
            onChange={(_, p) => setPage(p - 1)}
            color="primary"
          />
        </Stack>
      ) : null}
    </Box>
  );
}
