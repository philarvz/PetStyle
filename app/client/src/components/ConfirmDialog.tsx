import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Stack,
  Typography,
} from '@mui/material';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import DeleteSweepRoundedIcon from '@mui/icons-material/DeleteSweepRounded';
import type { ReactNode } from 'react';
import { palette } from '@/theme';

export type ConfirmRequest = {
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
};

type Props = ConfirmRequest & {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'default',
  onConfirm,
  onCancel,
  loading = false,
}: Props) {
  const isDanger = tone === 'danger';
  const accentBg = isDanger ? palette.primaryContainer : palette.surfaceContainer;
  const accentColor = isDanger ? palette.primary : palette.ink;

  return (
    <Dialog open={open} onClose={onCancel} fullWidth maxWidth="xs">
      <DialogContent sx={{ pt: 4 }}>
        <Stack alignItems="center" spacing={2}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 999,
              bgcolor: accentBg,
              color: accentColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isDanger ? (
              <DeleteSweepRoundedIcon fontSize="large" />
            ) : (
              <WarningAmberRoundedIcon fontSize="large" />
            )}
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, textAlign: 'center' }}>
            {title}
          </Typography>
          {description ? (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
              {description}
            </Typography>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
        <Button fullWidth onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button
          fullWidth
          variant="contained"
          color={isDanger ? 'error' : 'primary'}
          onClick={onConfirm}
          disabled={loading}
          sx={{ fontWeight: 700 }}
        >
          {loading ? 'Procesando…' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
