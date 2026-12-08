import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import { forwardRef, useEffect, useMemo, useState } from 'react';
import { palette } from '@/theme';
import { formatMxn } from '@/lib/formatters';
import { emitQueueMessage } from '@/pwa/offlineQueue';
import type { PublicReservationPayload, PublicService } from '../api';

type Props = {
  services: PublicService[];
  preselectedServiceId: number | null;
  submitting: boolean;
  error: string | null;
  onSubmit: (payload: PublicReservationPayload) => void;
};

const SPECIES = [
  { value: 'DOG', label: 'Perro' },
  { value: 'CAT', label: 'Gato' },
  { value: 'OTHER', label: 'Otro' },
] as const;

function tomorrowNoonIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(12, 0, 0, 0);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export const BookingSection = forwardRef<HTMLElement, Props>(function BookingSection(
  { services, preselectedServiceId, submitting, error, onSubmit },
  ref,
) {
  const [tutorName, setTutorName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [petName, setPetName] = useState('');
  const [species, setSpecies] = useState<'DOG' | 'CAT' | 'OTHER'>('DOG');
  const [breed, setBreed] = useState('');
  const [serviceId, setServiceId] = useState<number | ''>('');
  const [startAt, setStartAt] = useState<string>(tomorrowNoonIso());
  const [notes, setNotes] = useState('');
  const [saveAsClient, setSaveAsClient] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedServiceId != null) setServiceId(preselectedServiceId);
  }, [preselectedServiceId]);

  useEffect(() => {
    if (serviceId === '' && services.length > 0) {
      setServiceId(services[0].id);
    }
  }, [services, serviceId]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) ?? null,
    [services, serviceId],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!tutorName.trim() || !phone.trim() || !petName.trim() || serviceId === '') {
      setLocalError('Llena nombre, teléfono, nombre de la mascota y el servicio.');
      return;
    }
    // Emitimos el toast "Reserva guardada" en el mismo frame que el click,
    // sin esperar al write en IndexedDB — el feedback aparece al instante.
    emitQueueMessage({ type: 'petstyle:queued-reservation', createdAt: Date.now() });
    onSubmit({
      tutorName: tutorName.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      petName: petName.trim(),
      species,
      breed: breed.trim() || undefined,
      serviceId: Number(serviceId),
      startAt,
      notes: notes.trim() || undefined,
      saveAsClient,
    });
  };

  return (
    <Box
      component="section"
      id="agendar"
      ref={ref}
      sx={{
        px: { xs: 2, md: 6 },
        py: { xs: 6, md: 10 },
        background: `linear-gradient(180deg, ${palette.surface} 0%, ${palette.pinkContainer} 100%)`,
      }}
    >
      <Box sx={{ maxWidth: 820, mx: 'auto' }}>
        <Stack spacing={1} sx={{ mb: 4, textAlign: { md: 'center' } }}>
          <Typography variant="overline" sx={{ color: palette.primary, fontWeight: 700 }}>
            Agenda tu cita
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 400 }}>
            Déjanos consentir a tu mascota.
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Completa tus datos y elige fecha. Te confirmamos el espacio por WhatsApp.
          </Typography>
        </Stack>

        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            bgcolor: palette.white,
            borderRadius: 5,
            border: `1px solid ${palette.sidebarBorder}`,
            boxShadow: '0 20px 40px rgba(52, 48, 71, 0.08)',
            p: { xs: 3, md: 5 },
          }}
        >
          {error || localError ? (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error ?? localError}
            </Alert>
          ) : null}

          <Typography variant="overline" sx={{ color: palette.inkMuted, fontWeight: 700 }}>
            Tus datos
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2,
              mt: 1.5,
              mb: 3,
            }}
          >
            <TextField
              label="Tu nombre"
              required
              value={tutorName}
              onChange={(e) => setTutorName(e.target.value)}
            />
            <TextField
              label="Teléfono / WhatsApp"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <TextField
              label="Correo (opcional)"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              sx={{ gridColumn: { md: '1 / span 2' } }}
            />
          </Box>

          <Typography variant="overline" sx={{ color: palette.inkMuted, fontWeight: 700 }}>
            Tu mascota
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' },
              gap: 2,
              mt: 1.5,
              mb: 3,
            }}
          >
            <TextField
              label="Nombre"
              required
              value={petName}
              onChange={(e) => setPetName(e.target.value)}
            />
            <TextField
              select
              label="Especie"
              value={species}
              onChange={(e) =>
                setSpecies(e.target.value as 'DOG' | 'CAT' | 'OTHER')
              }
            >
              {SPECIES.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  {s.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Raza (opcional)"
              value={breed}
              onChange={(e) => setBreed(e.target.value)}
            />
          </Box>

          <Typography variant="overline" sx={{ color: palette.inkMuted, fontWeight: 700 }}>
            Servicio y horario
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2,
              mt: 1.5,
              mb: 3,
            }}
          >
            <TextField
              select
              label="Servicio"
              required
              value={serviceId}
              onChange={(e) => setServiceId(Number(e.target.value))}
            >
              {services.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  {s.name} · {formatMxn(s.priceCents)} ({s.durationMin} min)
                </MenuItem>
              ))}
            </TextField>
            <TextField
              type="datetime-local"
              label="Fecha y hora"
              required
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
              InputLabelProps={{ shrink: true }}
              InputProps={{
                endAdornment: (
                  <CalendarMonthRoundedIcon sx={{ color: palette.inkMuted, fontSize: 18 }} />
                ),
              }}
            />
            <TextField
              label="Notas (opcional)"
              multiline
              minRows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. es tímido con otros perros, alergias, preferencias de corte…"
              sx={{ gridColumn: { md: '1 / span 2' } }}
            />
          </Box>

          <Box
            sx={{
              bgcolor: palette.pinkContainer,
              borderRadius: 3,
              p: 2,
              mb: 3,
            }}
          >
            <FormControlLabel
              control={
                <Checkbox
                  checked={saveAsClient}
                  onChange={(_, v) => setSaveAsClient(v)}
                  sx={{ color: palette.primary, '&.Mui-checked': { color: palette.primary } }}
                />
              }
              label={
                <Box>
                  <Typography sx={{ fontWeight: 600 }}>
                    Guardar mis datos para futuras citas
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Opcional. Si no lo activas, solo usamos tus datos para esta cita.
                  </Typography>
                </Box>
              }
            />
          </Box>

          {selectedService ? (
            <Box
              sx={{
                mb: 3,
                p: 2,
                bgcolor: palette.surface,
                borderRadius: 2,
                border: `1px dashed ${palette.sidebarBorder}`,
              }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                RESUMEN
              </Typography>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ sm: 'center' }}
                sx={{ mt: 1 }}
              >
                <Typography sx={{ fontWeight: 600 }}>
                  {selectedService.name} · {selectedService.durationMin} min
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 700, color: palette.primary }}>
                  {formatMxn(selectedService.priceCents)}
                </Typography>
              </Stack>
            </Box>
          ) : null}

          <Button
            type="submit"
            fullWidth
            size="large"
            variant="contained"
            disabled={submitting}
            sx={{ bgcolor: palette.primary, py: 1.75, fontWeight: 700 }}
          >
            {submitting ? 'Reservando…' : 'Confirmar reserva'}
          </Button>
        </Box>
      </Box>
    </Box>
  );
});
