import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { AxiosError } from 'axios';
import { listPackages } from '@/features/packages/api';
import { palette } from '@/theme';
import {
  MEMBERSHIP_LABEL,
  MEMBERSHIP_OPTIONS,
  SPECIES_LABEL,
  type MembershipType,
  type PetSpecies,
  type Tutor,
} from '../types';

const petSchema = z.object({
  id: z.number().nullable().optional(),
  name: z.string().min(1, 'Requerido').max(80),
  species: z.enum(['DOG', 'CAT', 'OTHER']),
  breed: z.string().max(80).optional().or(z.literal('')),
  birthDate: z.string().optional().or(z.literal('')),
  careNotes: z.string().max(500).optional().or(z.literal('')),
  groomingPrefs: z.string().max(400).optional().or(z.literal('')),
});

const schema = z.object({
  name: z.string().min(1, 'Requerido').max(120),
  phone: z.string().max(20).optional().or(z.literal('')),
  email: z.string().email('Correo inválido').max(160).optional().or(z.literal('')),
  membership: z.enum(['NONE', 'ACTIVA', 'MENSUAL_VIP', 'QUINCENAL']),
  habitualPackageId: z.coerce.number().int().positive().nullable(),
  pets: z.array(petSchema).min(1, 'Agrega al menos una mascota'),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  open: boolean;
  initial?: Tutor | null;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    phone: string | null;
    email: string | null;
    membership: MembershipType;
    habitualPackageId: number | null;
    pets: {
      id: number | null;
      name: string;
      species: PetSpecies;
      breed: string | null;
      birthDate: string | null;
      careNotes: string | null;
      groomingPrefs: string | null;
    }[];
  }) => Promise<void>;
};

export function TutorFormDialog({ open, initial, onClose, onSubmit }: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const packages = useQuery({
    queryKey: ['packages', 'picker'],
    queryFn: () => listPackages({ size: 50 }),
    enabled: open,
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      membership: 'NONE',
      habitualPackageId: null,
      pets: [{ id: null, name: '', species: 'DOG', breed: '', birthDate: '', careNotes: '', groomingPrefs: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'pets' });

  useEffect(() => {
    if (open) {
      setSubmitError(null);
      reset(
        initial
          ? {
              name: initial.name,
              phone: initial.phone ?? '',
              email: initial.email ?? '',
              membership: initial.membership,
              habitualPackageId: initial.habitualPackageId,
              pets: initial.pets.map((p) => ({
                id: p.id,
                name: p.name,
                species: p.species,
                breed: p.breed ?? '',
                birthDate: p.birthDate ?? '',
                careNotes: p.careNotes ?? '',
                groomingPrefs: p.groomingPrefs ?? '',
              })),
            }
          : {
              name: '',
              phone: '',
              email: '',
              membership: 'NONE',
              habitualPackageId: null,
              pets: [
                { id: null, name: '', species: 'DOG', breed: '', birthDate: '', careNotes: '', groomingPrefs: '' },
              ],
            },
      );
    }
  }, [open, initial, reset]);

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await onSubmit({
        name: values.name.trim(),
        phone: values.phone ? values.phone : null,
        email: values.email ? values.email : null,
        membership: values.membership,
        habitualPackageId: values.habitualPackageId ?? null,
        pets: values.pets.map((p) => ({
          id: p.id ?? null,
          name: p.name.trim(),
          species: p.species,
          breed: p.breed ? p.breed : null,
          birthDate: p.birthDate ? p.birthDate : null,
          careNotes: p.careNotes ? p.careNotes : null,
          groomingPrefs: p.groomingPrefs ? p.groomingPrefs : null,
        })),
      });
      onClose();
    } catch (err) {
      const ax = err as AxiosError<{ message?: string }>;
      setSubmitError(ax.response?.data?.message ?? 'No fue posible guardar el cliente.');
    }
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{initial ? 'Editar cliente' : 'Nuevo cliente'}</DialogTitle>
      <DialogContent>
        <Stack component="form" spacing={2.5} sx={{ mt: 1 }}>
          {submitError && <Alert severity="error">{submitError}</Alert>}

          <Typography variant="subtitle2">Tutor</Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Controller
              control={control}
              name="name"
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Nombre completo"
                  fullWidth
                  required
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="phone"
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Teléfono"
                  fullWidth
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
            />
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Controller
              control={control}
              name="email"
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Correo"
                  type="email"
                  fullWidth
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="membership"
              render={({ field }) => (
                <TextField {...field} select label="Membresía" fullWidth>
                  {MEMBERSHIP_OPTIONS.map((m) => (
                    <MenuItem key={m} value={m}>
                      {MEMBERSHIP_LABEL[m]}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          </Stack>

          <Controller
            control={control}
            name="habitualPackageId"
            render={({ field }) => (
              <TextField
                select
                label="Plan habitual"
                fullWidth
                value={field.value ?? ''}
                onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
              >
                <MenuItem value="">Sin plan asignado</MenuItem>
                {(packages.data?.content ?? []).map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />

          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle2">Mascotas</Typography>
            <Button
              size="small"
              startIcon={<AddRoundedIcon />}
              onClick={() =>
                append({
                  id: null,
                  name: '',
                  species: 'DOG',
                  breed: '',
                  birthDate: '',
                  careNotes: '',
                  groomingPrefs: '',
                })
              }
            >
              Agregar mascota
            </Button>
          </Stack>

          {errors.pets?.message && <Alert severity="warning">{errors.pets.message as string}</Alert>}

          {fields.map((f, idx) => (
            <Box
              key={f.id}
              sx={{ border: `1px solid ${palette.sidebarBorder}`, borderRadius: 2, p: 2 }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  Mascota #{idx + 1}
                </Typography>
                {fields.length > 1 && (
                  <IconButton size="small" onClick={() => remove(idx)}>
                    <DeleteRoundedIcon fontSize="small" />
                  </IconButton>
                )}
              </Stack>
              <Stack spacing={2}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    control={control}
                    name={`pets.${idx}.name`}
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
                    name={`pets.${idx}.species`}
                    render={({ field }) => (
                      <TextField {...field} select label="Especie" fullWidth>
                        <MenuItem value="DOG">{SPECIES_LABEL.DOG}</MenuItem>
                        <MenuItem value="CAT">{SPECIES_LABEL.CAT}</MenuItem>
                        <MenuItem value="OTHER">{SPECIES_LABEL.OTHER}</MenuItem>
                      </TextField>
                    )}
                  />
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Controller
                    control={control}
                    name={`pets.${idx}.breed`}
                    render={({ field }) => <TextField {...field} label="Raza" fullWidth />}
                  />
                  <Controller
                    control={control}
                    name={`pets.${idx}.birthDate`}
                    render={({ field }) => (
                      <TextField {...field} type="date" label="Fecha de nacimiento" fullWidth InputLabelProps={{ shrink: true }} />
                    )}
                  />
                </Stack>
                <Controller
                  control={control}
                  name={`pets.${idx}.careNotes`}
                  render={({ field }) => (
                    <TextField {...field} label="Notas de cuidado" fullWidth multiline minRows={1} />
                  )}
                />
                <Controller
                  control={control}
                  name={`pets.${idx}.groomingPrefs`}
                  render={({ field }) => (
                    <TextField {...field} label="Preferencias de corte" fullWidth multiline minRows={1} />
                  )}
                />
              </Stack>
            </Box>
          ))}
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
