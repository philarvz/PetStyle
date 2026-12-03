import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { palette } from '@/theme';
import type { Stylist } from '@/features/reservations/types';
import type { SaveStylistPayload } from '../api';

type Props = {
  open: boolean;
  initial: Stylist | null;
  onClose: () => void;
  onSubmit: (payload: SaveStylistPayload) => Promise<void>;
};

const ROLES = [
  { value: 'ESTILISTA', label: 'Estilista' },
  { value: 'ESTILISTA_LIDER', label: 'Estilista líder' },
  { value: 'RECEPCION', label: 'Recepción' },
];

export function StylistFormDialog({ open, initial, onClose, onSubmit }: Props) {
  const [name, setName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'ESTILISTA' | 'ESTILISTA_LIDER' | 'RECEPCION'>('ESTILISTA');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const editing = !!initial;
  const hasAccount = !!initial?.userEmail;

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setPhotoUrl(initial?.photoUrl ?? '');
    setEmail('');
    setPassword('');
    setRole('ESTILISTA');
    setError(null);
    setSubmitting(false);
  }, [open, initial]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing && email.trim() && password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (editing && !hasAccount && email.trim() && password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (editing && hasAccount && password && password.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setError(null);
    setSubmitting(true);

    const payload: SaveStylistPayload = {
      name: name.trim(),
      photoUrl: photoUrl.trim() || null,
    };

    if (!editing && email.trim()) {
      payload.account = {
        email: email.trim(),
        password,
        role,
      };
    } else if (editing && !hasAccount && email.trim()) {
      payload.account = {
        email: email.trim(),
        password,
        role,
      };
    } else if (editing && hasAccount && password) {
      payload.account = { password };
    }

    try {
      await onSubmit(payload);
      onClose();
    } catch (ex: any) {
      setError(
        ex?.response?.data?.message ?? 'No se pudo guardar. Revisa los datos.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editing ? 'Editar miembro del equipo' : 'Agregar miembro al equipo'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {error ? <Alert severity="error">{error}</Alert> : null}

            <TextField
              label="Nombre"
              fullWidth
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField
              label="URL de foto (opcional)"
              fullWidth
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://..."
            />

            <Box
              sx={{
                mt: 1,
                p: 2,
                borderRadius: 2,
                bgcolor: palette.sidebarBg,
                border: `1px solid ${palette.sidebarBorder}`,
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  color: palette.inkMuted,
                  fontWeight: 700,
                  letterSpacing: 0.6,
                  display: 'block',
                  mb: 1.5,
                }}
              >
                CUENTA DE ACCESO
              </Typography>

              {editing && hasAccount ? (
                <>
                  <TextField
                    label="Correo"
                    fullWidth
                    value={initial!.userEmail ?? ''}
                    disabled
                    size="small"
                    sx={{ mb: 1.5 }}
                  />
                  <TextField
                    label="Nueva contraseña (opcional)"
                    type="password"
                    fullWidth
                    size="small"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    helperText="Déjalo en blanco para no cambiarla. Si la cambias, avisa al estilista."
                  />
                </>
              ) : (
                <>
                  <TextField
                    label="Correo (opcional)"
                    type="email"
                    fullWidth
                    size="small"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    helperText="Si lo capturas, se creará la cuenta con la que iniciará sesión."
                    sx={{ mb: 1.5 }}
                  />
                  <Stack direction="row" spacing={1.5}>
                    <TextField
                      label="Contraseña"
                      type="password"
                      size="small"
                      fullWidth
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={!email.trim()}
                    />
                    <TextField
                      select
                      label="Rol"
                      size="small"
                      fullWidth
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'ESTILISTA' | 'ESTILISTA_LIDER' | 'RECEPCION')}
                      disabled={!email.trim()}
                    >
                      {ROLES.map((r) => (
                        <MenuItem key={r.value} value={r.value}>
                          {r.label}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Stack>
                </>
              )}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={submitting || !name.trim()}>
            {submitting ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
