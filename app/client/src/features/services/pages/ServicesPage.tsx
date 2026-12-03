import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { usePermissions } from '@/auth/permissions';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import {
  createService,
  listServices,
  updateService,
  type SaveServicePayload,
} from '../api';
import { ServiceCard } from '../components/ServiceCard';
import { ServiceFormDialog } from '../components/ServiceFormDialog';
import {
  CATEGORY_LABEL,
  SERVICE_CATEGORIES,
  type CatalogService,
  type ServiceCategory,
  type ServiceKind,
} from '../types';

type KindFilter = ServiceKind | 'ALL';

export function ServicesPage() {
  const queryClient = useQueryClient();
  const perms = usePermissions();
  const [kindFilter, setKindFilter] = useState<KindFilter>('INDIVIDUAL');
  const [categoryFilter, setCategoryFilter] = useState<ServiceCategory | 'ALL'>('ALL');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogService | null>(null);

  const queryKey = useMemo(
    () => ['services', { kindFilter, categoryFilter }] as const,
    [kindFilter, categoryFilter],
  );

  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: () =>
      listServices({
        kind: kindFilter === 'ALL' ? undefined : kindFilter,
        category: categoryFilter === 'ALL' ? undefined : categoryFilter,
        size: 50,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: SaveServicePayload) =>
      editing ? updateService(editing.id, payload) : createService(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['services'] }),
  });

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (s: CatalogService) => {
    setEditing(s);
    setDialogOpen(true);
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
          <Typography variant="h4">Catálogo de servicios</Typography>
          <Typography variant="body2" color="text.secondary">
            Servicios individuales de estética, higiene y spa disponibles para reserva.
          </Typography>
        </Box>
        {perms.canManageCatalog ? (
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" color="primary" disabled>
              Ajustar precios
            </Button>
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddRoundedIcon />}
              onClick={openCreate}
            >
              Agregar servicio
            </Button>
          </Stack>
        ) : null}
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <TextField
          select
          size="small"
          label="Tipo"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as KindFilter)}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="ALL">Todos</MenuItem>
          <MenuItem value="INDIVIDUAL">Servicios individuales</MenuItem>
          <MenuItem value="ADDON">Add-ons</MenuItem>
        </TextField>

        <TextField
          select
          size="small"
          label="Categoría"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as ServiceCategory | 'ALL')}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="ALL">Todas</MenuItem>
          {SERVICE_CATEGORIES.map((c) => (
            <MenuItem key={c} value={c}>
              {CATEGORY_LABEL[c]}
            </MenuItem>
          ))}
        </TextField>

        {data && (
          <Chip
            label={`Mostrando ${data.content.length} de ${data.totalElements}`}
            sx={{ alignSelf: 'center' }}
          />
        )}
      </Stack>

      {isLoading && (
        <Stack alignItems="center" sx={{ py: 6 }}>
          <CircularProgress />
        </Stack>
      )}

      {isError && (
        <Alert severity="error">No fue posible cargar el catálogo. Reintenta en un momento.</Alert>
      )}

      {data && (
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(3, 1fr)',
            },
          }}
        >
          {data.content.map((s) => (
            <ServiceCard key={s.id} service={s} onEdit={perms.canManageCatalog ? openEdit : undefined} />
          ))}
        </Box>
      )}

      {data && data.content.length === 0 && (
        <Alert severity="info">
          No hay servicios con esos filtros. Prueba a cambiar el tipo o la categoría.
        </Alert>
      )}

      <ServiceFormDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => setDialogOpen(false)}
        onSubmit={(payload) => saveMutation.mutateAsync(payload).then(() => undefined)}
      />
    </Box>
  );
}
