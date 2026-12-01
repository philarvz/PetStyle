import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { AxiosError } from 'axios';
import { listServices } from '@/features/services/api';
import { palette } from '@/theme';
import { formatMxn } from '@/lib/formatters';
import {
  PACKAGE_LABELS,
  PACKAGE_LABEL_TEXT,
  type CatalogPackage,
  type PackageLabel,
} from '../types';

const schema = z.object({
  name: z.string().min(1, 'Requerido').max(120),
  description: z.string().max(400).optional().or(z.literal('')),
  label: z.enum(['ESENCIAL', 'POPULAR', 'DOBLE_CAPA', 'PREMIUM']),
  status: z.enum(['ACTIVE', 'INACTIVE', 'PROMO']),
  priceMxn: z.coerce.number().min(0, 'Debe ser positivo'),
  durationMin: z.coerce.number().int().min(5, 'Mínimo 5 min'),
  featured: z.boolean(),
  serviceIds: z.array(z.number()).min(1, 'Selecciona al menos un servicio'),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  open: boolean;
  initial?: CatalogPackage | null;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    description: string | null;
    label: PackageLabel;
    status: 'ACTIVE' | 'INACTIVE' | 'PROMO';
    priceCents: number;
    durationMin: number;
    featured: boolean;
    items: { serviceId: number; quantity: number }[];
  }) => Promise<void>;
};

export function PackageFormDialog({ open, initial, onClose, onSubmit }: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { data: catalog } = useQuery({
    queryKey: ['services', 'picker'],
    queryFn: () => listServices({ kind: 'INDIVIDUAL', size: 100 }),
    enabled: open,
  });

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      label: 'ESENCIAL',
      status: 'ACTIVE',
      priceMxn: 0,
      durationMin: 30,
      featured: false,
      serviceIds: [],
    },
  });

  useEffect(() => {
    if (open) {
      setSubmitError(null);
      reset(
        initial
          ? {
              name: initial.name,
              description: initial.description ?? '',
              label: initial.label,
              status: initial.status,
              priceMxn: initial.priceCents / 100,
              durationMin: initial.durationMin,
              featured: initial.featured,
              serviceIds: initial.items.map((it) => it.serviceId),
            }
          : {
              name: '',
              description: '',
              label: 'ESENCIAL',
              status: 'ACTIVE',
              priceMxn: 0,
              durationMin: 30,
              featured: false,
              serviceIds: [],
            },
      );
    }
  }, [open, initial, reset]);

  const selectedIds = watch('serviceIds');

  const toggleService = (id: number) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((x) => x !== id)
      : [...selectedIds, id];
    setValue('serviceIds', next, { shouldValidate: true });
  };

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await onSubmit({
        name: values.name.trim(),
        description: values.description ? values.description : null,
        label: values.label,
        status: values.status,
        priceCents: Math.round(values.priceMxn * 100),
        durationMin: values.durationMin,
        featured: values.featured,
        items: values.serviceIds.map((serviceId) => ({ serviceId, quantity: 1 })),
      });
      onClose();
    } catch (err) {
      const ax = err as AxiosError<{ message?: string }>;
      setSubmitError(ax.response?.data?.message ?? 'No fue posible guardar el paquete.');
    }
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{initial ? 'Editar paquete' : 'Nuevo paquete'}</DialogTitle>
      <DialogContent>
        <Stack component="form" spacing={2} sx={{ mt: 1 }}>
          {submitError && <Alert severity="error">{submitError}</Alert>}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Controller
              control={control}
              name="name"
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Nombre"
                  fullWidth
                  required
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="label"
              render={({ field }) => (
                <TextField {...field} select label="Etiqueta" fullWidth>
                  {PACKAGE_LABELS.map((l) => (
                    <MenuItem key={l} value={l}>
                      {PACKAGE_LABEL_TEXT[l]}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          </Stack>

          <Controller
            control={control}
            name="description"
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label="Descripción"
                fullWidth
                multiline
                minRows={2}
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
              />
            )}
          />

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Controller
              control={control}
              name="priceMxn"
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  type="number"
                  label="Precio (MXN)"
                  fullWidth
                  required
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                  inputProps={{ step: 10, min: 0 }}
                />
              )}
            />
            <Controller
              control={control}
              name="durationMin"
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  type="number"
                  label="Duración (min)"
                  fullWidth
                  required
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                  inputProps={{ step: 5, min: 5 }}
                />
              )}
            />
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <TextField {...field} select label="Estado" fullWidth>
                  <MenuItem value="ACTIVE">Activo</MenuItem>
                  <MenuItem value="PROMO">Promo</MenuItem>
                  <MenuItem value="INACTIVE">Inactivo</MenuItem>
                </TextField>
              )}
            />
          </Stack>

          <Controller
            control={control}
            name="featured"
            render={({ field }) => (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={field.value}
                    onChange={(_, v) => field.onChange(v)}
                    sx={{
                      color: palette.primary,
                      '&.Mui-checked': { color: palette.primary },
                    }}
                  />
                }
                label="Marcar como paquete destacado"
              />
            )}
          />

          <Stack spacing={1}>
            <Typography variant="subtitle2">Servicios incluidos</Typography>
            {errors.serviceIds && (
              <Alert severity="warning">{errors.serviceIds.message as string}</Alert>
            )}
            <List
              dense
              sx={{
                maxHeight: 260,
                overflow: 'auto',
                border: `1px solid ${palette.sidebarBorder}`,
                borderRadius: 2,
              }}
            >
              {(catalog?.content ?? []).map((s) => {
                const checked = selectedIds.includes(s.id);
                return (
                  <ListItem
                    key={s.id}
                    disablePadding
                    secondaryAction={
                      <Typography
                        variant="body2"
                        sx={{
                          fontFamily: 'Red Hat Mono, monospace',
                          color: palette.brandMaroon,
                        }}
                      >
                        {formatMxn(s.priceCents)}
                      </Typography>
                    }
                  >
                    <FormControlLabel
                      sx={{ flex: 1, m: 0, pl: 1 }}
                      control={
                        <Checkbox
                          checked={checked}
                          onChange={() => toggleService(s.id)}
                          sx={{
                            color: palette.primary,
                            '&.Mui-checked': { color: palette.primary },
                          }}
                        />
                      }
                      label={<ListItemText primary={s.name} secondary={`${s.durationMin} min`} />}
                    />
                  </ListItem>
                );
              })}
              {catalog && catalog.content.length === 0 && (
                <ListItem>
                  <ListItemText primary="No hay servicios individuales en el catálogo." />
                </ListItem>
              )}
            </List>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button variant="contained" color="primary" onClick={submit} disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
