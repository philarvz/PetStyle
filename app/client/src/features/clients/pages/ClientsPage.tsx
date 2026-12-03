import {
  Alert,
  Avatar,
  Box,
  Button,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import PetsRoundedIcon from '@mui/icons-material/PetsRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
} from '@mui/x-data-grid';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { palette } from '@/theme';
import {
  createTutor,
  deleteTutor,
  listTutors,
  updateTutor,
  type SaveTutorPayload,
} from '../api';
import { MembershipChip } from '../components/MembershipChip';
import { TutorFormDialog } from '../components/TutorFormDialog';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useConfirm } from '@/components/useConfirm';
import { usePermissions } from '@/auth/permissions';
import { useMediaQuery, useTheme } from '@mui/material';
import { downloadCsv, tutorsToCsv } from '../lib/csv';
import type { Tutor } from '../types';

type Row = {
  id: number;
  tutor: Tutor;
  petName: string;
  petBreed: string;
  petSpecies: string;
  tutorName: string;
  habitualPlan: string;
  lastVisit: string;
  membership: Tutor['membership'];
};

export function ClientsPage() {
  const queryClient = useQueryClient();
  const perms = usePermissions();
  const confirm = useConfirm();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Tutor | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['tutors', search],
    queryFn: () => listTutors({ search, size: 100 }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: SaveTutorPayload) =>
      editing ? updateTutor(editing.id, payload) : createTutor(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tutors'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteTutor(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tutors'] }),
  });

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    for (const t of data?.content ?? []) {
      if (t.pets.length === 0) {
        out.push({
          id: t.id * 1000,
          tutor: t,
          petName: '—',
          petBreed: '',
          petSpecies: '',
          tutorName: t.name,
          habitualPlan: t.habitualPackageName ?? '—',
          lastVisit: '—',
          membership: t.membership,
        });
      } else {
        for (const p of t.pets) {
          out.push({
            id: t.id * 1000 + (p.id ?? 0),
            tutor: t,
            petName: p.name,
            petBreed: p.breed ?? '',
            petSpecies: p.species,
            tutorName: t.name,
            habitualPlan: t.habitualPackageName ?? '—',
            lastVisit: '—',
            membership: t.membership,
          });
        }
      }
    }
    return out;
  }, [data]);

  const columns: GridColDef<Row>[] = [
    {
      field: 'pet',
      headerName: 'Mascota',
      flex: 1.3,
      minWidth: 200,
      sortable: false,
      renderCell: (params: GridRenderCellParams<Row>) => (
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar sx={{ bgcolor: palette.pinkContainer, color: palette.ink }}>
            <PetsRoundedIcon fontSize="small" />
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.3 }} noWrap>
              {params.row.petName}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {params.row.petBreed}
              {params.row.petSpecies && params.row.petBreed ? ' · ' : ''}
              {params.row.petSpecies}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    { field: 'tutorName', headerName: 'Tutor', flex: 1, minWidth: 160 },
    { field: 'habitualPlan', headerName: 'Plan habitual', flex: 1, minWidth: 140 },
    {
      field: 'lastVisit',
      headerName: 'Última visita',
      flex: 0.8,
      minWidth: 120,
      renderCell: (p: GridRenderCellParams<Row>) => (
        <Typography variant="body2" sx={{ fontFamily: 'Red Hat Mono, monospace' }}>
          {p.row.lastVisit}
        </Typography>
      ),
    },
    {
      field: 'membership',
      headerName: 'Membresía',
      flex: 0.8,
      minWidth: 140,
      renderCell: (p: GridRenderCellParams<Row>) => <MembershipChip value={p.row.membership} />,
    },
    ...(perms.canManageClients
      ? [
          {
            field: 'actions',
            headerName: 'Acción',
            flex: 0.8,
            minWidth: 180,
            sortable: false,
            renderCell: (p: GridRenderCellParams<Row>) => (
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  variant="outlined"
                  color="primary"
                  onClick={() => {
                    setEditing(p.row.tutor);
                    setDialogOpen(true);
                  }}
                >
                  Editar
                </Button>
                <Button
                  size="small"
                  color="error"
                  onClick={() =>
                    confirm.ask({
                      title: `Eliminar a ${p.row.tutor.name}`,
                      description:
                        'Se borrará el tutor con todas sus mascotas y su historial. Esta acción no se puede deshacer.',
                      confirmLabel: 'Eliminar cliente',
                      tone: 'danger',
                      onAccept: () => deleteMutation.mutateAsync(p.row.tutor.id),
                    })
                  }
                >
                  Eliminar
                </Button>
              </Stack>
            ),
          } as GridColDef<Row>,
        ]
      : []),
  ];

  const handleExport = () => {
    const csv = tutorsToCsv(data?.content ?? []);
    downloadCsv(`petstyle-clientes-${new Date().toISOString().slice(0, 10)}.csv`, csv);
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
          <Typography variant="h4">Directorio de clientes</Typography>
          <Typography variant="body2" color="text.secondary">
            Tutores frecuentes, preferencias de corte por mascota y membresías activas.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            color="primary"
            startIcon={<DownloadRoundedIcon />}
            onClick={handleExport}
            disabled={!data || data.content.length === 0}
          >
            Exportar lista
          </Button>
          {perms.canManageClients ? (
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddRoundedIcon />}
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              Nuevo cliente
            </Button>
          ) : null}
        </Stack>
      </Stack>

      <TextField
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar cliente, correo…"
        size="small"
        sx={{ mb: 2, minWidth: 320 }}
        InputProps={{
          startAdornment: <SearchRoundedIcon fontSize="small" sx={{ mr: 1, color: palette.outline }} />,
        }}
      />

      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          No fue posible cargar los clientes.
        </Alert>
      )}

      <Box sx={{ width: '100%', bgcolor: 'background.paper', borderRadius: 2 }}>
        <DataGrid
          rows={rows}
          columns={columns}
          loading={isLoading}
          autoHeight
          getRowHeight={() => 'auto'}
          columnHeaderHeight={56}
          disableRowSelectionOnClick
          pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
          columnVisibilityModel={
            isDesktop
              ? {}
              : { habitualPlan: false, lastVisit: false, membership: false }
          }
          slots={{
            noRowsOverlay: () => (
              <EmptyState
                icon={<PetsRoundedIcon />}
                title="Aún no hay clientes"
                description="Da de alta un tutor con sus mascotas para empezar a agendar citas."
                action={{
                  label: '+ Nuevo cliente',
                  onClick: () => {
                    setEditing(null);
                    setDialogOpen(true);
                  },
                }}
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
              minHeight: 80,
              py: 1.5,
              px: 2,
            },
            '& .MuiDataGrid-row:hover': { bgcolor: palette.sidebarBg },
            '& .MuiDataGrid-overlayWrapper': { minHeight: 280 },
          }}
        />
      </Box>

      <TutorFormDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => setDialogOpen(false)}
        onSubmit={(payload) => saveMutation.mutateAsync(payload).then(() => undefined)}
      />

      {confirm.request ? (
        <ConfirmDialog
          open={confirm.open}
          loading={confirm.loading}
          title={confirm.request.title}
          description={confirm.request.description}
          confirmLabel={confirm.request.confirmLabel}
          cancelLabel={confirm.request.cancelLabel}
          tone={confirm.request.tone}
          onConfirm={confirm.confirm}
          onCancel={confirm.cancel}
        />
      ) : null}
    </Box>
  );
}
