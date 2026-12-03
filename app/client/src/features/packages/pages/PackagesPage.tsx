import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { usePermissions } from '@/auth/permissions';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  createPackage,
  listPackages,
  setPackageFeatured,
  updatePackage,
  type SavePackagePayload,
} from '../api';
import { PackageCard } from '../components/PackageCard';
import { AddonCard } from '../components/AddonCard';
import { PackageFormDialog } from '../components/PackageFormDialog';
import type { CatalogPackage } from '../types';
import { listServices } from '@/features/services/api';

export function PackagesPage() {
  const queryClient = useQueryClient();
  const perms = usePermissions();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogPackage | null>(null);

  const packagesQuery = useQuery({
    queryKey: ['packages'],
    queryFn: () => listPackages({ size: 50 }),
  });

  const addonsQuery = useQuery({
    queryKey: ['services', { kind: 'ADDON', size: 50 }],
    queryFn: () => listServices({ kind: 'ADDON', size: 50 }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: SavePackagePayload) =>
      editing ? updatePackage(editing.id, payload) : createPackage(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['packages'] }),
  });

  const featuredMutation = useMutation({
    mutationFn: ({ id, featured }: { id: number; featured: boolean }) =>
      setPackageFeatured(id, featured),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['packages'] }),
  });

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
          <Typography variant="h4">Paquetes y servicios</Typography>
          <Typography variant="body2" color="text.secondary">
            Configura tarifas, duración por raza y servicios adicionales disponibles para reserva.
          </Typography>
        </Box>
        {perms.canManageCatalog ? (
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" color="primary" disabled>
              Nuevo servicio
            </Button>
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddRoundedIcon />}
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              Crear paquete
            </Button>
          </Stack>
        ) : null}
      </Stack>

      {packagesQuery.isLoading && (
        <Stack alignItems="center" sx={{ py: 6 }}>
          <CircularProgress />
        </Stack>
      )}

      {packagesQuery.isError && (
        <Alert severity="error">No fue posible cargar los paquetes.</Alert>
      )}

      {packagesQuery.data && (
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
          }}
        >
          {packagesQuery.data.content.map((p) => (
            <PackageCard
              key={p.id}
              package_={p}
              onEdit={
                perms.canManageCatalog
                  ? (pkg) => {
                      setEditing(pkg);
                      setDialogOpen(true);
                    }
                  : undefined
              }
              onToggleFeatured={
                perms.canManageCatalog
                  ? (pkg) =>
                      featuredMutation.mutate({ id: pkg.id, featured: !pkg.featured })
                  : undefined
              }
            />
          ))}
          {packagesQuery.data.content.length === 0 && (
            <Alert severity="info" sx={{ gridColumn: '1 / -1' }}>
              Aún no hay paquetes. Crea uno con el botón superior.
            </Alert>
          )}
        </Box>
      )}

      <Box sx={{ mt: 5 }}>
        <Stack
          direction="row"
          alignItems="baseline"
          justifyContent="space-between"
          sx={{ mb: 2 }}
        >
          <Typography variant="h5">Servicios adicionales</Typography>
          <Typography variant="body2" color="text.secondary">
            Se agregan a una reservación o paquete.
          </Typography>
        </Stack>

        {addonsQuery.isLoading && <CircularProgress size={24} />}

        {addonsQuery.data && (
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(4, 1fr)',
              },
            }}
          >
            {addonsQuery.data.content.map((a) => (
              <AddonCard key={a.id} addon={a} />
            ))}
          </Box>
        )}
      </Box>

      <PackageFormDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => setDialogOpen(false)}
        onSubmit={(payload) => saveMutation.mutateAsync(payload).then(() => undefined)}
      />
    </Box>
  );
}
