import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CloudOffRoundedIcon from '@mui/icons-material/CloudOffRounded';
import { palette } from '@/theme';
import { formatMxn } from '@/lib/formatters';
import type { PublicReservationResult, QueuedReservationResult } from '../api';

type Props = {
  open: boolean;
  result?: PublicReservationResult | null;
  queued?: QueuedReservationResult | null;
  onClose: () => void;
};

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('es-MX', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ConfirmationDialog({ open, result, queued, onClose }: Props) {
  if (queued) {
    return (
      <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
        <DialogTitle sx={{ textAlign: 'center', pt: 4 }}>
          <Stack alignItems="center" spacing={1.5}>
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                bgcolor: palette.pinkContainer,
                display: 'grid',
                placeItems: 'center',
                color: palette.primary,
              }}
            >
              <CloudOffRoundedIcon sx={{ fontSize: 36 }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              Reserva guardada sin conexion
            </Typography>
          </Stack>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {queued.message}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Puedes cerrar la app. En cuanto el telefono recupere internet, la reservacion se
            registrara sola en nuestra base. Te avisamos aqui mismo cuando se confirme.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 1 }}>
          <Button variant="contained" fullWidth onClick={onClose} sx={{ bgcolor: palette.primary }}>
            Entendido
          </Button>
        </DialogActions>
      </Dialog>
    );
  }

  if (!result) return null;
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ textAlign: 'center', pt: 4 }}>
        <Stack alignItems="center" spacing={1.5}>
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              bgcolor: palette.tertiaryContainer,
              display: 'grid',
              placeItems: 'center',
              color: palette.tertiary,
            }}
          >
            <CheckCircleRoundedIcon sx={{ fontSize: 40 }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            ¡Cita recibida!
          </Typography>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          En cuanto el equipo confirme el espacio te avisaremos por WhatsApp. Guarda este código por si necesitas referencia.
        </Typography>
        <Box
          sx={{
            display: 'inline-block',
            px: 3,
            py: 1.5,
            borderRadius: 3,
            bgcolor: palette.primaryContainer,
            fontFamily: 'Red Hat Mono, monospace',
            fontWeight: 700,
            fontSize: 22,
            color: palette.primary,
            mb: 2.5,
          }}
        >
          {result.code}
        </Box>
        <Stack spacing={1} sx={{ textAlign: 'left', bgcolor: palette.surface, p: 2, borderRadius: 2 }}>
          <Row label="Servicio" value={result.serviceName} />
          <Row label="Fecha y hora" value={formatWhen(result.startAt)} />
          <Row label="Total estimado" value={formatMxn(result.totalCents)} />
          <Row
            label="Datos guardados"
            value={result.savedAsClient ? 'Sí, quedaste en nuestro directorio' : 'No, solo para esta cita'}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3, pt: 1 }}>
        <Button variant="contained" fullWidth onClick={onClose} sx={{ bgcolor: palette.primary }}>
          Entendido
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
        {label}
      </Typography>
      <Typography variant="caption" sx={{ fontWeight: 700, textAlign: 'right' }}>
        {value}
      </Typography>
    </Stack>
  );
}
