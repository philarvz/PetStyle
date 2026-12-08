import { useState } from 'react';
import {
  Alert,
  Box,
  Chip,
  Collapse,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import ExpandLessRoundedIcon from '@mui/icons-material/ExpandLessRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import CloudOffRoundedIcon from '@mui/icons-material/CloudOffRounded';
import SyncRoundedIcon from '@mui/icons-material/SyncRounded';
import { palette } from '@/theme';
import type { PendingReservationEntry } from '@/pwa/usePendingReservations';
import type { Station, Stylist } from '../types';

type PackageLike = { id: number; name: string };
type ServiceLike = { id: number; name: string };
type TutorPage = { content: Array<{ id: number; name: string; pets: Array<{ id?: number | null; name: string }> }> };

type Props = {
  entries: PendingReservationEntry[];
  stations: Station[];
  stylists: Stylist[];
  packages: PackageLike[];
  services: ServiceLike[];
  tutors?: TutorPage;
  online: boolean;
};

function formatWhen(iso: string | undefined): string {
  if (!iso) return 'Sin fecha';
  try {
    const d = new Date(iso);
    return d.toLocaleString('es-MX', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function resolvePetAndTutor(
  petId: number,
  tutors?: TutorPage,
): { pet: string; tutor: string } {
  if (!tutors) return { pet: `Mascota #${petId}`, tutor: '—' };
  for (const t of tutors.content ?? []) {
    const pet = t.pets.find((p) => p.id === petId);
    if (pet) return { pet: pet.name, tutor: t.name };
  }
  return { pet: `Mascota #${petId}`, tutor: '—' };
}

/**
 * Banner que lista las reservas pendientes de sincronizar que viven en
 * IndexedDB. Se muestra arriba de la agenda para que el usuario no sienta
 * que la cita que acaba de capturar "desaparecio" por no haber red: la ve
 * aqui marcada como pendiente, con los nombres resueltos (mascota,
 * estacion, servicio) cuando se puede, y cuando el drenado tenga exito
 * la entry sale de IndexedDB y automaticamente aparece en la agenda real.
 *
 * Es idempotente contra el servidor: solo lista lo que esta en IndexedDB,
 * y las entries desaparecen al sincronizarse — asi no se muestran como
 * duplicados de las que ya trajo `listReservations`.
 */
export function PendingReservationsBanner({
  entries,
  stations,
  stylists,
  packages,
  services,
  tutors,
  online,
}: Props) {
  const [open, setOpen] = useState(true);
  if (entries.length === 0) return null;

  return (
    <Alert
      icon={online ? <SyncRoundedIcon /> : <CloudOffRoundedIcon />}
      severity={online ? 'info' : 'warning'}
      sx={{
        mb: 2,
        bgcolor: online ? palette.primaryContainer : '#FFE9D6',
        color: palette.ink,
        '& .MuiAlert-icon': { color: palette.primary },
      }}
      action={
        <IconButton size="small" onClick={() => setOpen((v) => !v)} aria-label="Expandir pendientes">
          {open ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
        </IconButton>
      }
    >
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: open ? 1.5 : 0 }}>
        <Typography sx={{ fontWeight: 700 }}>
          {entries.length} reserva{entries.length === 1 ? '' : 's'} pendiente
          {entries.length === 1 ? '' : 's'} de sincronizar
        </Typography>
        <Chip
          size="small"
          label={online ? 'sincronizando...' : 'sin conexion'}
          sx={{
            bgcolor: online ? palette.white : '#FFE9D6',
            fontWeight: 600,
          }}
        />
      </Stack>

      <Collapse in={open}>
        <Stack spacing={1}>
          {entries.map((entry) => {
            const payload = entry.payload as Record<string, unknown>;
            const petId = Number(payload.petId ?? 0);
            const stationId = Number(payload.stationId ?? 0);
            const stylistId = Number(payload.stylistId ?? 0);
            const startAt = typeof payload.startAt === 'string' ? payload.startAt : undefined;
            const baseKind = payload.baseKind as 'PACKAGE' | 'SERVICE' | undefined;
            const packageId = payload.packageId != null ? Number(payload.packageId) : null;
            const serviceId = payload.serviceId != null ? Number(payload.serviceId) : null;

            const station = stations.find((s) => s.id === stationId);
            const stylist = stylists.find((s) => s.id === stylistId);
            const base =
              baseKind === 'PACKAGE'
                ? packages.find((p) => p.id === packageId)?.name
                : services.find((s) => s.id === serviceId)?.name;
            const { pet, tutor } = resolvePetAndTutor(petId, tutors);

            return (
              <Box
                key={entry.id}
                sx={{
                  border: `1px solid ${palette.sidebarBorder}`,
                  borderRadius: 2,
                  p: 1.25,
                  bgcolor: palette.white,
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 14 }}>
                    {pet} · {tutor}
                  </Typography>
                  <Chip
                    size="small"
                    label={baseKind === 'PACKAGE' ? 'Paquete' : 'Servicio'}
                    sx={{ height: 20, fontSize: 11 }}
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary" display="block">
                  {base ?? 'Servicio desconocido'} · {formatWhen(startAt)}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  {station?.name ?? `Estacion #${stationId}`} · {stylist?.name ?? `Estilista #${stylistId}`}
                </Typography>
              </Box>
            );
          })}
        </Stack>
      </Collapse>
    </Alert>
  );
}
