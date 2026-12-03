import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  IconButton,
  Snackbar,
  Stack,
  Switch,
  Tooltip,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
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

  const handleNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const handleEdit = (s: Stylist) => {
    setEditing(s);
    setDialogOpen(true);
  };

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
      ) : list.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<BadgeRoundedIcon />}
              title="Aún no hay miembros en el equipo"
              description="Agrega al equipo de estilistas para poder asignarlos a estaciones."
              action={{ label: '+ Agregar miembro', onClick: handleNew }}
            />
          </CardContent>
        </Card>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              lg: 'repeat(3, 1fr)',
            },
          }}
        >
          {list.map((s) => {
            const stations = stationsByStylistId.get(s.id) ?? [];
            return (
              <Card
                key={s.id}
                sx={{
                  opacity: s.active ? 1 : 0.6,
                  transition: 'transform 160ms ease',
                  '&:hover': { transform: 'translateY(-2px)' },
                }}
              >
                <CardContent>
                  <Stack direction="row" spacing={2} alignItems="flex-start">
                    <Avatar
                      src={s.photoUrl ?? undefined}
                      sx={{
                        width: 56,
                        height: 56,
                        bgcolor: palette.primaryContainer,
                        color: palette.primary,
                        fontWeight: 700,
                      }}
                    >
                      {initialsOf(s.name)}
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
                        {s.name}
                      </Typography>
                      <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.5 }}>
                        <PersonRoundedIcon
                          sx={{ fontSize: 14, color: palette.inkMuted }}
                        />
                        <Typography variant="caption" color="text.secondary" noWrap>
                          {s.userEmail ?? 'Sin cuenta vinculada'}
                        </Typography>
                      </Stack>
                    </Box>
                    <Tooltip title="Editar">
                      <IconButton size="small" onClick={() => handleEdit(s)}>
                        <EditRoundedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>

                  <Box
                    sx={{
                      mt: 2,
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: palette.sidebarBg,
                      border: `1px solid ${palette.sidebarBorder}`,
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <StorefrontRoundedIcon
                        sx={{ fontSize: 16, color: palette.inkMuted }}
                      />
                      <Typography
                        variant="caption"
                        sx={{ color: palette.inkMuted, fontWeight: 700, letterSpacing: 0.4 }}
                      >
                        ESTACIONES ASIGNADAS
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={0.75} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 0.75 }}>
                      {stations.length === 0 ? (
                        <Typography variant="caption" color="text.secondary">
                          Sin asignar como titular.
                        </Typography>
                      ) : (
                        stations.map((n) => (
                          <Chip
                            key={n}
                            label={n}
                            size="small"
                            sx={{ bgcolor: palette.white }}
                          />
                        ))
                      )}
                    </Stack>
                  </Box>

                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ mt: 2 }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      {s.active ? 'Activo en el equipo' : 'Fuera del equipo'}
                    </Typography>
                    <Switch
                      checked={s.active}
                      onChange={(_, value) => toggle.mutate({ id: s.id, active: value })}
                      color="primary"
                    />
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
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
