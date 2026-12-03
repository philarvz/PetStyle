import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Snackbar,
  Stack,
  Switch,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
} from '@mui/x-data-grid';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useMediaQuery, useTheme } from '@mui/material';
import { palette } from '@/theme';
import { EmptyState } from '@/components/EmptyState';
import type { Stylist } from '@/features/reservations/types';
import {
  createStylist,
  listStations,
  listStylists,
  setStylistActive,
  updateStylist,
  type SaveStylistPayload,
} from '../api';
import { StylistFormDialog } from '../components/StylistFormDialog';
import { CredentialsDialog } from '../components/CredentialsDialog';
import { StationAssignments } from '../components/StationAssignments';

type Row = {
  id: number;
  stylist: Stylist;
  stations: string[];
};

function initialsOf(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function EmployeesPage() {
  const qc = useQueryClient();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Stylist | null>(null);
  const [toast, setToast] = useState<{ msg: string; severity: 'success' | 'error' } | null>(null);
  const [credentials, setCredentials] = useState<{ email: string; tempPassword: string } | null>(null);

  const stylistsQuery = useQuery({
    queryKey: ['stylists', 'all'],
    queryFn: () => listStylists(false),
  });
  const stationsQuery = useQuery({
    queryKey: ['stations', 'all'],
    queryFn: () => listStations(false),
  });

  const stationsByStylistId = useMemo(() => {
    const map = new Map<number, string[]>();
    (stationsQuery.data ?? []).forEach((s) => {
      if (s.defaultStylist) {
        const arr = map.get(s.defaultStylist.id) ?? [];
        arr.push(s.name);
        map.set(s.defaultStylist.id, arr);
      }
    });
    return map;
  }, [stationsQuery.data]);

  const save = useMutation({
    mutationFn: (payload: { id?: number; body: SaveStylistPayload }) =>
      payload.id ? updateStylist(payload.id, payload.body) : createStylist(payload.body),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['stylists'] });
      qc.invalidateQueries({ queryKey: ['stations'] });
      if (data.temporaryPassword && data.stylist.userEmail) {
        setCredentials({
          email: data.stylist.userEmail,
          tempPassword: data.temporaryPassword,
        });
      } else {
        setToast({ msg: 'Guardado correctamente.', severity: 'success' });
      }
    },
    onError: (e: any) =>
      setToast({
        msg: e?.response?.data?.message ?? 'No se pudo guardar.',
        severity: 'error',
      }),
  });

  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      setStylistActive(id, active),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stylists'] });
      qc.invalidateQueries({ queryKey: ['stations'] });
    },
    onError: (e: any) =>
      setToast({
        msg: e?.response?.data?.message ?? 'No se pudo actualizar el estado.',
        severity: 'error',
      }),
  });

  const list = stylistsQuery.data ?? [];
  const activeCount = list.filter((s) => s.active).length;

  const rows: Row[] = useMemo(
    () =>
      list.map((s) => ({
        id: s.id,
        stylist: s,
        stations: stationsByStylistId.get(s.id) ?? [],
      })),
    [list, stationsByStylistId],
  );

  const handleNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const handleEdit = (s: Stylist) => {
    setEditing(s);
    setDialogOpen(true);
  };

  const columns: GridColDef<Row>[] = [
    {
      field: 'member',
      headerName: 'Miembro',
      flex: 1.2,
      minWidth: 220,
      sortable: false,
      renderCell: (p: GridRenderCellParams<Row>) => (
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar
            src={p.row.stylist.photoUrl ?? undefined}
            sx={{
              bgcolor: palette.primaryContainer,
              color: palette.primary,
              fontWeight: 700,
            }}
          >
            {initialsOf(p.row.stylist.name)}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="body2"
              sx={{ fontWeight: 600, lineHeight: 1.3 }}
              noWrap
            >
              {p.row.stylist.name}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {p.row.stylist.userEmail ?? 'Sin cuenta vinculada'}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      field: 'stations',
      headerName: 'Estaciones',
      flex: 1,
      minWidth: 180,
      sortable: false,
      renderCell: (p: GridRenderCellParams<Row>) =>
        p.row.stations.length === 0 ? (
          <Typography variant="caption" color="text.secondary">
            Sin asignar
          </Typography>
        ) : (
          <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
            {p.row.stations.map((n) => (
              <Chip key={n} label={n} size="small" sx={{ bgcolor: palette.white }} />
            ))}
          </Stack>
        ),
    },
    {
      field: 'active',
      headerName: 'Estado',
      flex: 0.8,
      minWidth: 160,
      sortable: false,
      renderCell: (p: GridRenderCellParams<Row>) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <Switch
            size="small"
            checked={p.row.stylist.active}
            onChange={(_, value) =>
              toggle.mutate({ id: p.row.stylist.id, active: value })
            }
            color="primary"
          />
          <Typography variant="caption" color="text.secondary">
            {p.row.stylist.active ? 'Activo' : 'Fuera'}
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'actions',
      headerName: 'Acción',
      flex: 0.6,
      minWidth: 120,
      sortable: false,
      renderCell: (p: GridRenderCellParams<Row>) => (
        <Tooltip title="Editar miembro">
          <IconButton size="small" onClick={() => handleEdit(p.row.stylist)}>
            <EditRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        justifyContent="space-between"
        alignItems={{ md: 'flex-end' }}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4">Equipo de trabajo</Typography>
          <Typography variant="body2" color="text.secondary">
            Administra quiénes atienden en las estaciones y vincula sus cuentas del sistema.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Chip
            icon={<PersonRoundedIcon />}
            label={`${activeCount} activos · ${list.length} total`}
            sx={{ bgcolor: palette.primaryContainer }}
          />
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddRoundedIcon />}
            onClick={handleNew}
          >
            Nuevo miembro
          </Button>
        </Stack>
      </Stack>

      {stylistsQuery.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          No se pudo cargar al equipo.
        </Alert>
      )}

      {stylistsQuery.isPending ? (
        <Stack alignItems="center" sx={{ py: 10 }}>
          <CircularProgress />
        </Stack>
      ) : (
        <Box sx={{ width: '100%', bgcolor: 'background.paper', borderRadius: 2 }}>
          <DataGrid
            rows={rows}
            columns={columns}
            autoHeight
            getRowHeight={() => 'auto'}
            columnHeaderHeight={56}
            disableRowSelectionOnClick
            pageSizeOptions={[10, 25, 50]}
            initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
            columnVisibilityModel={
              isDesktop ? {} : { stations: false, active: false }
            }
            slots={{
              noRowsOverlay: () => (
                <EmptyState
                  icon={<BadgeRoundedIcon />}
                  title="Aún no hay miembros en el equipo"
                  description="Agrega al equipo de estilistas para poder asignarlos a estaciones."
                  action={{ label: '+ Agregar miembro', onClick: handleNew }}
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
                minHeight: 72,
                py: 1,
                px: 2,
              },
              '& .MuiDataGrid-row:hover': { bgcolor: palette.sidebarBg },
              '& .MuiDataGrid-overlayWrapper': { minHeight: 280 },
            }}
          />
        </Box>
      )}

      <StationAssignments
        stations={stationsQuery.data ?? []}
        stylists={list}
        onError={(msg) => setToast({ msg, severity: 'error' })}
      />

      <StylistFormDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => setDialogOpen(false)}
        onSubmit={(body) => save.mutateAsync({ id: editing?.id, body }).then(() => undefined)}
      />

      {credentials ? (
        <CredentialsDialog
          open={true}
          email={credentials.email}
          temporaryPassword={credentials.tempPassword}
          onClose={() => setCredentials(null)}
        />
      ) : null}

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
