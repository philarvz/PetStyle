import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { useQuery } from '@tanstack/react-query';
import { REALTIME_POLL_INTERVAL_MS } from '@/api/queryClient';
import { palette } from '@/theme';
import {
  NOTIFICATION_CHANNEL_LABEL,
  NOTIFICATION_STATUS_LABEL,
} from '@/i18n/es';
import { listNotifications } from '../api';
import type { NotificationChannel, NotificationStatus } from '../types';

type Props = {
  reservationId: number;
};

const CHANNEL_ICON: Record<NotificationChannel, typeof EmailRoundedIcon> = {
  EMAIL: EmailRoundedIcon,
  WHATSAPP: WhatsAppIcon,
};

const STATUS_BG: Record<NotificationStatus, string> = {
  SENT: palette.tertiaryContainer,
  FAILED: palette.primaryContainer,
  SKIPPED: palette.surfaceContainer,
};

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationTimeline({ reservationId }: Props) {
  const query = useQuery({
    queryKey: ['notifications', reservationId],
    queryFn: () => listNotifications(reservationId),
    refetchInterval: REALTIME_POLL_INTERVAL_MS,
  });

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Avisos enviados
        </Typography>

        {query.isPending ? (
          <Stack alignItems="center" sx={{ py: 3 }}>
            <CircularProgress size={22} />
          </Stack>
        ) : query.isError ? (
          <Alert severity="error">No se pudo cargar el historial de avisos.</Alert>
        ) : query.data.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Aún no se ha notificado al tutor. El aviso se registra cuando la reservación
            está lista y se pulsa &quot;Notificar al tutor&quot;.
          </Typography>
        ) : (
          <Stack divider={<Divider flexItem />} spacing={1.5}>
            {query.data.map((n) => {
              const Icon = CHANNEL_ICON[n.channel];
              return (
                <Stack key={n.id} direction="row" spacing={1.5} alignItems="flex-start">
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: 999,
                      backgroundColor: palette.primaryContainer,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: palette.ink,
                      flexShrink: 0,
                    }}
                  >
                    <Icon fontSize="small" />
                  </Box>
                  <Stack sx={{ flex: 1 }} spacing={0.5}>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {NOTIFICATION_CHANNEL_LABEL[n.channel]}
                      </Typography>
                      <Chip
                        size="small"
                        label={NOTIFICATION_STATUS_LABEL[n.status]}
                        sx={{
                          backgroundColor: STATUS_BG[n.status],
                          color: palette.ink,
                          fontWeight: 600,
                        }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        {formatDateTime(n.sentAt)}
                      </Typography>
                    </Stack>
                    {n.target ? (
                      <Typography variant="caption" color="text.secondary">
                        a {n.target}
                      </Typography>
                    ) : null}
                    {n.body ? (
                      <Typography variant="body2" color="text.secondary">
                        {n.body}
                      </Typography>
                    ) : null}
                    {n.errorMessage ? (
                      <Typography variant="caption" color="error">
                        {n.errorMessage}
                      </Typography>
                    ) : null}
                  </Stack>
                </Stack>
              );
            })}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
