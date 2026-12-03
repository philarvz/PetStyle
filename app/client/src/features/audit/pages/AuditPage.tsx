import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  MenuItem,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  DataGrid,
  type GridColDef,
  type GridPaginationModel,
  type GridRenderCellParams,
} from '@mui/x-data-grid';
import FilterAltOffRoundedIcon from '@mui/icons-material/FilterAltOffRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { palette } from '@/theme';
import { EmptyState } from '@/components/EmptyState';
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
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');
  const [actorEmail, setActorEmail] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({
    page: 0,
    pageSize: 25,
  });

  const filters = useMemo(
    () => ({
      entityType,
      action,
      actorEmail,
      from,
      to,
      page: paginationModel.page,
      size: paginationModel.pageSize,
    }),
    [entityType, action, actorEmail, from, to, paginationModel],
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
    setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
  };

  const columns: GridColDef<AuditEvent>[] = [
    {
      field: 'occurredAt',
      headerName: 'Cuando',
      flex: 1,
      minWidth: 170,
      sortable: false,
      renderCell: (p: GridRenderCellParams<AuditEvent>) => (
        <Typography variant="body2" sx={{ fontFamily: 'Red Hat Mono, monospace' }}>
          {formatDateTime(p.row.occurredAt)}
        </Typography>
      ),
    },
    {
      field: 'actor',
      headerName: 'Actor',
      flex: 1,
      minWidth: 200,
      sortable: false,
      renderCell: (p: GridRenderCellParams<AuditEvent>) => (
        <Stack sx={{ minWidth: 0 }}>
          <Typography variant="body2" noWrap>
            {p.row.actorName ?? p.row.actorEmail ?? '—'}
          </Typography>
          {p.row.actorName && p.row.actorEmail ? (
            <Typography variant="caption" color="text.secondary" noWrap>
              {p.row.actorEmail}
            </Typography>
          ) : null}
        </Stack>
      ),
    },
    {
      field: 'action',
      headerName: 'Acción',
      flex: 1.1,
      minWidth: 220,
      sortable: false,
      renderCell: (p: GridRenderCellParams<AuditEvent>) => (
        <Chip
          size="small"
          label={p.row.action}
          sx={{
            backgroundColor: actionChipColor(p.row.action),
            color: palette.ink,
            fontWeight: 600,
            fontFamily: 'Red Hat Mono, monospace',
          }}
        />
      ),
    },
    {
      field: 'entity',
      headerName: 'Entidad',
      flex: 0.7,
      minWidth: 120,
      sortable: false,
      renderCell: (p: GridRenderCellParams<AuditEvent>) => (
        <Typography variant="body2">
          {p.row.entityType}
          {p.row.entityId != null ? ` #${p.row.entityId}` : ''}
        </Typography>
      ),
    },
    {
      field: 'detail',
      headerName: 'Detalle',
      flex: 1.4,
      minWidth: 260,
      sortable: false,
      renderCell: (p: GridRenderCellParams<AuditEvent>) => (
        <Stack sx={{ minWidth: 0 }}>
          <Typography variant="body2" noWrap>
            {p.row.summary ?? '—'}
          </Typography>
          {p.row.metadata ? (
            <Typography
              variant="caption"
              color="text.secondary"
              noWrap
              sx={{ fontFamily: 'Red Hat Mono, monospace' }}
            >
              {p.row.metadata}
            </Typography>
          ) : null}
        </Stack>
      ),
    },
  ];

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
            sx={{ flexWrap: 'wrap', rowGap: 2 }}
          >
            <TextField
              select
              label="Tipo"
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value);
                setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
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
                setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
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
                setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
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
                setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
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
                setPaginationModel({ page: 0, pageSize: paginationModel.pageSize });
              }}
              size="small"
              InputLabelProps={{ shrink: true }}
            />
            <Button variant="outlined" onClick={clear} startIcon={<FilterAltOffRoundedIcon />}>
              Limpiar
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {query.isError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          No se pudo cargar la bitácora.
        </Alert>
      ) : null}

      <Box sx={{ width: '100%', bgcolor: 'background.paper', borderRadius: 2 }}>
        <DataGrid
          rows={query.data?.content ?? []}
          columns={columns}
          loading={query.isPending}
          autoHeight
          getRowHeight={() => 'auto'}
          columnHeaderHeight={56}
          disableRowSelectionOnClick
          paginationMode="server"
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          rowCount={query.data?.totalElements ?? 0}
          pageSizeOptions={[10, 25, 50]}
          columnVisibilityModel={
            isDesktop ? {} : { actor: false, entity: false }
          }
          slots={{
            noRowsOverlay: () => (
              <EmptyState
                icon={<HistoryRoundedIcon />}
                title="Sin eventos para los filtros elegidos"
                description="Ajusta las fechas o la acción para ver más registros."
              />
            ),
          }}
          sx={{
            border: `1px solid ${palette.sidebarBorder}`,
            '& .MuiDataGrid-columnHeaders': {
              bgcolor: palette.surface,
              borderBottom: `1px solid ${palette.sidebarBorder}`,
            },
            '& .MuiDataGrid-cell': {
              display: 'flex',
              alignItems: 'center',
              borderBottom: `1px solid ${palette.sidebarBorder}`,
              minHeight: 64,
              py: 1,
              px: 2,
            },
            '& .MuiDataGrid-row:hover': { bgcolor: palette.sidebarBg },
            '& .MuiDataGrid-overlayWrapper': { minHeight: 280 },
          }}
        />
      </Box>
    </Box>
  );
}
