import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { palette } from '@/theme';
import { listTutors } from '@/features/clients/api';
import { listPackages } from '@/features/packages/api';
import { listServices } from '@/features/services/api';
import { formatMxn } from '@/lib/formatters';
import { emitQueueMessage } from '@/pwa/offlineQueue';
import type { SaveReservationPayload } from '../api';
import type { Station, Stylist } from '../types';

const schema = z.object({
  tutorId: z.coerce.number().int().positive({ message: 'Selecciona un tutor' }),
  petId: z.coerce.number().int().positive({ message: 'Selecciona una mascota' }),
  stationId: z.coerce.number().int().positive(),
  stylistId: z.coerce.number().int().positive(),
  baseKind: z.enum(['PACKAGE', 'SERVICE']),
  packageId: z.number().int().positive().nullable(),
  serviceId: z.number().int().positive().nullable(),
  startAt: z.string().min(1, 'Requerido'),
  notes: z.string().max(400).optional().or(z.literal('')),
  addonServiceIds: z.array(z.number().int().positive()),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (queued: boolean) => void;
  stations: Station[];
  stylists: Stylist[];
  defaults?: { stationId?: number; startAt?: string };
  onSubmit: (payload: SaveReservationPayload) => Promise<{ queued: boolean }>;
};

export function NewAppointmentDialog({
  open,
  onClose,
  onCreated,
  stations,
  stylists,
  defaults,
  onSubmit,
}: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const tutorsQuery = useQuery({
    queryKey: ['tutors', 'for-reservation'],
    queryFn: () => listTutors({ size: 200 }),
    enabled: open,
  });

  const packagesQuery = useQuery({
    queryKey: ['packages', 'for-reservation'],
    queryFn: () => listPackages({ size: 200 }),
    enabled: open,
  });

  const servicesIndividualQuery = useQuery({
    queryKey: ['services', 'individual-for-reservation'],
    queryFn: () => listServices({ kind: 'INDIVIDUAL', size: 200 }),
    enabled: open,
  });

  const servicesAddonQuery = useQuery({
    queryKey: ['services', 'addon-for-reservation'],
    queryFn: () => listServices({ kind: 'ADDON', size: 200 }),
    enabled: open,
  });

  const {
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      tutorId: 0,
      petId: 0,
      stationId: defaults?.stationId ?? 0,
      stylistId: 0,
      baseKind: 'PACKAGE',
      packageId: null,
      serviceId: null,
      startAt: defaults?.startAt ?? '',
      notes: '',
      addonServiceIds: [],
    },
  });

  useEffect(() => {
    if (open) {
      const station = defaults?.stationId
        ? stations.find((s) => s.id === defaults.stationId)
        : undefined;
      reset({
        tutorId: 0,
        petId: 0,
        stationId: defaults?.stationId ?? stations[0]?.id ?? 0,
        stylistId: station?.defaultStylist?.id ?? stylists[0]?.id ?? 0,
        baseKind: 'PACKAGE',
        packageId: null,
        serviceId: null,
        startAt: defaults?.startAt ?? '',
        notes: '',
        addonServiceIds: [],
      });
      setSubmitError(null);
    }
  }, [open, defaults, stations, stylists, reset]);

  const tutorId = watch('tutorId');
  const baseKind = watch('baseKind');
  const stationId = watch('stationId');

  const selectedTutor = useMemo(
    () => tutorsQuery.data?.content.find((t) => t.id === tutorId) ?? null,
    [tutorsQuery.data, tutorId],
  );

  useEffect(() => {
    // Al cambiar la estacion, preseleccionar su estilista default si el user
    // no eligio uno distinto todavia.
    const station = stations.find((s) => s.id === stationId);
    if (station?.defaultStylist) {
      setValue('stylistId', station.defaultStylist.id);
    }
  }, [stationId, stations, setValue]);

  const submit = handleSubmit((values) => {
    setSubmitError(null);
    const payload: SaveReservationPayload = {
      petId: values.petId,
      stationId: values.stationId,
      stylistId: values.stylistId,
      baseKind: values.baseKind,
      packageId: values.baseKind === 'PACKAGE' ? values.packageId ?? null : null,
      serviceId: values.baseKind === 'SERVICE' ? values.serviceId ?? null : null,
      startAt: values.startAt,
      notes: values.notes ? values.notes : null,
      addonServiceIds: values.addonServiceIds,
    };
    // Cerramos el modal YA y emitimos el toast en el MISMO frame — asi
    // el usuario ve el "Reserva guardada" al instante, aunque el
    // `enqueueFromClient` tarde algunos ms despues. Antes el toast se
    // disparaba desde dentro de `createReservation` (despues de IndexedDB),
    // lo que provocaba que si cualquier await del pipeline tardaba el
    // feedback llegaba tarde (p. ej. cuando regresaba la red).
    emitQueueMessage({ type: 'petstyle:queued-reservation', createdAt: Date.now() });
    onCreated(true);
    // Fire-and-forget: disparamos la mutation (que llama a createReservation
    // -> enqueueFromClient + requestFlush). Los errores imposibles de surface
    // en UI (IndexedDB sin permisos, cuota llena) los logeamos a consola.
    onSubmit(payload).catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[reservations] fallo al guardar la reserva localmente:', err);
    });
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ pb: 0 }}>
        <Typography variant="h5">Nueva cita</Typography>
        <Typography variant="body2" color="text.secondary">
          Tutor, mascota, servicio base y estación. La hora de fin se calcula con la duración.
        </Typography>
      </DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        {submitError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {submitError}
          </Alert>
        )}
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
          }}
        >
          {/* Tutor */}
          <Controller
            control={control}
            name="tutorId"
            render={({ field }) => (
              <Autocomplete
                options={tutorsQuery.data?.content ?? []}
                getOptionLabel={(o) => o.name}
                loading={tutorsQuery.isLoading}
                value={selectedTutor}
                onChange={(_, val) => {
                  field.onChange(val?.id ?? 0);
                  setValue('petId', 0);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Tutor"
                    required
                    error={!!errors.tutorId}
                    helperText={errors.tutorId?.message}
                  />
                )}
              />
            )}
          />

          {/* Pet (cascade) */}
          <Controller
            control={control}
            name="petId"
            render={({ field }) => (
              <TextField
                select
                required
                label="Mascota"
                value={field.value || ''}
                onChange={(e) => field.onChange(Number(e.target.value))}
                disabled={!selectedTutor}
                error={!!errors.petId}
                helperText={
                  errors.petId?.message ??
                  (!selectedTutor ? 'Selecciona un tutor primero' : undefined)
                }
              >
                {(selectedTutor?.pets ?? []).map((p) => (
                  <MenuItem key={p.id ?? p.name} value={p.id ?? 0}>
                    {p.name}
                    {p.breed ? ` · ${p.breed}` : ''}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />

          {/* Base kind */}
          <Controller
            control={control}
            name="baseKind"
            render={({ field }) => (
              <TextField
                select
                required
                label="Tipo"
                value={field.value}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  setValue('packageId', null);
                  setValue('serviceId', null);
                }}
              >
                <MenuItem value="PACKAGE">Paquete</MenuItem>
                <MenuItem value="SERVICE">Servicio individual</MenuItem>
              </TextField>
            )}
          />

          {/* Base (package or service) */}
          {baseKind === 'PACKAGE' ? (
            <Controller
              control={control}
              name="packageId"
              render={({ field }) => (
                <TextField
                  select
                  required
                  label="Paquete"
                  value={field.value ?? ''}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  error={!!errors.packageId}
                  helperText={errors.packageId?.message}
                >
                  {(packagesQuery.data?.content ?? []).map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name} · {formatMxn(p.priceCents)} · {p.durationMin} min
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          ) : (
            <Controller
              control={control}
              name="serviceId"
              render={({ field }) => (
                <TextField
                  select
                  required
                  label="Servicio"
                  value={field.value ?? ''}
                  onChange={(e) => field.onChange(Number(e.target.value))}
                  error={!!errors.serviceId}
                  helperText={errors.serviceId?.message}
                >
                  {(servicesIndividualQuery.data?.content ?? []).map((s) => (
                    <MenuItem key={s.id} value={s.id}>
                      {s.name} · {formatMxn(s.priceCents)} · {s.durationMin} min
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          )}

          {/* Station */}
          <Controller
            control={control}
            name="stationId"
            render={({ field }) => (
              <TextField
                select
                required
                label="Estación"
                value={field.value || ''}
                onChange={(e) => field.onChange(Number(e.target.value))}
              >
                {stations.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.name} · {s.defaultStylist?.name ?? '—'}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />

          {/* Stylist */}
          <Controller
            control={control}
            name="stylistId"
            render={({ field }) => (
              <TextField
                select
                required
                label="Estilista"
                value={field.value || ''}
                onChange={(e) => field.onChange(Number(e.target.value))}
              >
                {stylists.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.name}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />

          {/* StartAt */}
          <Controller
            control={control}
            name="startAt"
            render={({ field }) => (
              <TextField
                type="datetime-local"
                required
                label="Inicio"
                InputLabelProps={{ shrink: true }}
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                error={!!errors.startAt}
                helperText={errors.startAt?.message}
              />
            )}
          />

          {/* Addons */}
          <Controller
            control={control}
            name="addonServiceIds"
            render={({ field }) => {
              const addons = servicesAddonQuery.data?.content ?? [];
              const selected = addons.filter((a) => field.value.includes(a.id));
              return (
                <Autocomplete
                  multiple
                  options={addons}
                  getOptionLabel={(o) => `${o.name} · ${formatMxn(o.priceCents)}`}
                  value={selected}
                  onChange={(_, val) => field.onChange(val.map((v) => v.id))}
                  renderTags={(value, getTagProps) =>
                    value.map((option, index) => (
                      <Chip
                        {...getTagProps({ index })}
                        key={option.id}
                        label={option.name}
                        size="small"
                        sx={{ bgcolor: palette.primaryContainer }}
                      />
                    ))
                  }
                  renderInput={(params) => (
                    <TextField {...params} label="Servicios adicionales (opcional)" />
                  )}
                />
              );
            }}
          />

          {/* Notes */}
          <Controller
            control={control}
            name="notes"
            render={({ field }) => (
              <TextField
                multiline
                minRows={2}
                label="Notas"
                sx={{ gridColumn: { md: '1 / -1' } }}
                value={field.value ?? ''}
                onChange={(e) => field.onChange(e.target.value)}
              />
            )}
          />
        </Box>

        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{ mt: 2, color: palette.outline }}
        >
          <Typography variant="caption">
            RN-02 aplica: el fin se calcula como inicio + duración base + duración de adicionales.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" color="primary" onClick={submit} disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Crear cita'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
