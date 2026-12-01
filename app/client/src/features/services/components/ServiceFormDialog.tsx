import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { AxiosError } from 'axios';
import {
  CATEGORY_LABEL,
  SERVICE_CATEGORIES,
  STATUS_LABEL,
  type CatalogService,
  type ServiceKind,
  type ServiceStatus,
} from '../types';

const schema = z.object({
  name: z.string().min(1, 'Requerido').max(120),
  description: z.string().max(400).optional().or(z.literal('')),
  category: z.enum(['HIGIENE', 'ESTILISMO', 'MANTO', 'CUIDADO', 'SPA', 'BASICO']),
  kind: z.enum(['INDIVIDUAL', 'ADDON']),
  status: z.enum(['ACTIVE', 'INACTIVE', 'PROMO']),
  priceMxn: z.coerce.number().min(0, 'Debe ser positivo'),
  durationMin: z.coerce.number().int().min(5, 'Minimo 5 min'),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  open: boolean;
  initial?: CatalogService | null;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    description: string | null;
    category: FormValues['category'];
    kind: ServiceKind;
    status: ServiceStatus;
    priceCents: number;
    durationMin: number;
  }) => Promise<void>;
};

export function ServiceFormDialog({ open, initial, onClose, onSubmit }: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      category: 'HIGIENE',
      kind: 'INDIVIDUAL',
      status: 'ACTIVE',
      priceMxn: 0,
      durationMin: 30,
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
              category: initial.category,
              kind: initial.kind,
              status: initial.status,
              priceMxn: initial.priceCents / 100,
              durationMin: initial.durationMin,
            }
          : {
              name: '',
              description: '',
              category: 'HIGIENE',
              kind: 'INDIVIDUAL',
              status: 'ACTIVE',
              priceMxn: 0,
              durationMin: 30,
            },
      );
    }
  }, [open, initial, reset]);

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await onSubmit({
        name: values.name.trim(),
        description: values.description ? values.description : null,
        category: values.category,
        kind: values.kind,
        status: values.status,
        priceCents: Math.round(values.priceMxn * 100),
        durationMin: values.durationMin,
      });
      onClose();
    } catch (err) {
      const ax = err as AxiosError<{ message?: string }>;
      setSubmitError(ax.response?.data?.message ?? 'No fue posible guardar el servicio.');
    }
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{initial ? 'Editar servicio' : 'Nuevo servicio'}</DialogTitle>
      <DialogContent>
        <Stack component="form" spacing={2} sx={{ mt: 1 }}>
          {submitError && <Alert severity="error">{submitError}</Alert>}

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
              name="category"
              render={({ field }) => (
                <TextField {...field} select label="Categoría" fullWidth>
                  {SERVICE_CATEGORIES.map((c) => (
                    <MenuItem key={c} value={c}>
                      {CATEGORY_LABEL[c]}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <Controller
              control={control}
              name="kind"
              render={({ field }) => (
                <TextField {...field} select label="Tipo" fullWidth>
                  <MenuItem value="INDIVIDUAL">Servicio individual</MenuItem>
                  <MenuItem value="ADDON">Add-on</MenuItem>
                </TextField>
              )}
            />
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Controller
              control={control}
              name="priceMxn"
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Precio (MXN)"
                  type="number"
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
                  label="Duración (min)"
                  type="number"
                  fullWidth
                  required
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                  inputProps={{ step: 5, min: 5 }}
                />
              )}
            />
          </Stack>

          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <TextField {...field} select label="Estado" fullWidth>
                <MenuItem value="ACTIVE">{STATUS_LABEL.ACTIVE}</MenuItem>
                <MenuItem value="PROMO">{STATUS_LABEL.PROMO}</MenuItem>
                <MenuItem value="INACTIVE">{STATUS_LABEL.INACTIVE}</MenuItem>
              </TextField>
            )}
          />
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
