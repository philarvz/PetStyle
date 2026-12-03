import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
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
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'ESTILISTA' | 'ESTILISTA_LIDER' | 'RECEPCION'>('ESTILISTA');
  const [resetPassword, setResetPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const editing = !!initial;
  const hasAccount = !!initial?.userEmail;

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setEmail(initial?.userEmail ?? '');
    setRole('ESTILISTA');
    setResetPassword(false);
    setError(null);
    setSubmitting(false);
  }, [open, initial]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: SaveStylistPayload = {
      name: name.trim(),
    };

    if (!editing) {
      // Alta: correo obligatorio; password se genera en backend y se envia por correo.
      if (!email.trim()) {
        setError('El correo es obligatorio: ahí recibirá sus credenciales.');
        return;
      }
      payload.account = { email: email.trim(), role };
    } else if (editing && !hasAccount && email.trim()) {
      payload.account = { email: email.trim(), role };
    } else if (editing && hasAccount) {
      const trimmedEmail = email.trim();
      const changed = trimmedEmail && trimmedEmail.toLowerCase() !== (initial!.userEmail ?? '').toLowerCase();
      if (changed || resetPassword) {
        payload.account = {};
        if (changed) payload.account.email = trimmedEmail;
        if (resetPassword) payload.account.resetPassword = true;
      }
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (ex: any) {
      setError(ex?.response?.data?.message ?? 'No se pudo guardar. Revisa los datos.');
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

            <Box
              sx={{
                mt: 1,
                p: 2.5,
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
                <Stack spacing={1.5}>
                  <TextField
                    label="Correo"
                    type="email"
                    fullWidth
                    size="small"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    helperText="Si lo cambias, el nuevo correo será el que use para iniciar sesión."
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={resetPassword}
                        onChange={(_, v) => setResetPassword(v)}
                        color="primary"
                      />
                    }
                    label="Generar una nueva contraseña y enviársela por correo"
                    sx={{ color: palette.inkMuted }}
                  />
                </Stack>
              ) : (
                <Stack spacing={1.5}>
                  <TextField
                    label="Correo"
                    type="email"
                    required={!editing}
                    fullWidth
                    size="small"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    helperText="Recibirá un correo con sus credenciales de acceso. Al entrar por primera vez deberá cambiar la contraseña."
                  />
                  <TextField
                    select
                    label="Rol en el sistema"
                    size="small"
                    fullWidth
                    value={role}
                    onChange={(e) =>
                      setRole(
                        e.target.value as 'ESTILISTA' | 'ESTILISTA_LIDER' | 'RECEPCION',
                      )
                    }
                  >
                    {ROLES.map((r) => (
                      <MenuItem key={r.value} value={r.value}>
                        {r.label}
                      </MenuItem>
                    ))}
                  </TextField>
                </Stack>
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
