import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import { useState } from 'react';
import { palette } from '@/theme';

type Props = {
  open: boolean;
  email: string;
  temporaryPassword: string;
  onClose: () => void;
};

export function CredentialsDialog({ open, email, temporaryPassword, onClose }: Props) {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* ignore clipboard errors */
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ fontWeight: 700 }}>Credenciales generadas</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Enviamos estas credenciales por correo. Si por alguna razón no llegan,
          cómpártelas con el miembro del equipo desde este diálogo (esta es la
          única vez que se mostrarán).
        </Typography>

        <Box
          sx={{
            p: 2,
            borderRadius: 2,
            bgcolor: palette.primaryContainer,
            border: `1px solid ${palette.sidebarBorder}`,
            mb: 2,
          }}
        >
          <CredentialRow
            label="Correo"
            value={email}
            copied={copied === 'email'}
            onCopy={() => copy(email, 'email')}
          />
          <Box sx={{ mt: 1.5 }}>
            <CredentialRow
              label="Contraseña temporal"
              value={temporaryPassword}
              mono
              copied={copied === 'password'}
              onCopy={() => copy(temporaryPassword, 'password')}
            />
          </Box>
        </Box>

        <Alert severity="info">
          Cuando inicie sesión, el sistema le pedirá establecer su propia contraseña.
          No podrá omitir ese paso.
        </Alert>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} variant="contained">
          Entendido
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function CredentialRow({
  label,
  value,
  mono,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  mono?: boolean;
  copied?: boolean;
  onCopy: () => void;
}) {
  return (
    <Stack>
      <Typography
        variant="caption"
        sx={{ color: palette.inkMuted, fontWeight: 700, letterSpacing: 0.6 }}
      >
        {label.toUpperCase()}
      </Typography>
      <Stack direction="row" spacing={1} alignItems="center">
        <Typography
          variant="body1"
          sx={{
            fontWeight: 700,
            fontFamily: mono ? 'Red Hat Mono, monospace' : undefined,
            color: palette.ink,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {value}
        </Typography>
        <Tooltip title={copied ? 'Copiado' : 'Copiar'}>
          <IconButton size="small" onClick={onCopy}>
            <ContentCopyRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    </Stack>
  );
}
