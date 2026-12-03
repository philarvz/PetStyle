import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { palette } from '@/theme';
import { resetPassword } from './api';
import { AuthShell } from './components/AuthShell';

export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state as { email?: string; code?: string } | null) ?? {};
  const email = state.email ?? '';
  const code = state.code ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!email || !code) {
      navigate('/olvide-contrasena', { replace: true });
    }
  }, [email, code, navigate]);

  const score = scorePassword(password);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email, code, password);
      navigate('/login', {
        replace: true,
        state: { info: 'Contraseña actualizada. Inicia sesión con tus nuevas credenciales.' },
      });
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message ?? 'No pudimos cambiar la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Nueva contraseña"
      subtitle="Elige una contraseña que recuerdes. Al guardarla, inicia sesión de nuevo con tus credenciales actualizadas."
    >
      <form onSubmit={onSubmit}>
        <Stack spacing={2.25}>
          <TextField
            label="Nueva contraseña"
            type={showPw ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            fullWidth
            autoFocus
            autoComplete="new-password"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockRoundedIcon fontSize="small" sx={{ color: palette.inkMuted }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setShowPw((v) => !v)}>
                    {showPw ? (
                      <VisibilityOffRoundedIcon fontSize="small" />
                    ) : (
                      <VisibilityRoundedIcon fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <PasswordStrength score={score} />
          <TextField
            label="Confirma la contraseña"
            type={showPw ? 'text' : 'password'}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            fullWidth
            autoComplete="new-password"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockRoundedIcon fontSize="small" sx={{ color: palette.inkMuted }} />
                </InputAdornment>
              ),
            }}
          />

          {error ? <Alert severity="error">{error}</Alert> : null}

          <Button
            type="submit"
            variant="contained"
            color="primary"
            size="large"
            disabled={loading || !password || !confirm}
            sx={{ py: 1.25, fontWeight: 700 }}
          >
            {loading ? 'Guardando…' : 'Guardar nueva contraseña'}
          </Button>
        </Stack>
      </form>
    </AuthShell>
  );
}

function scorePassword(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/\d/.test(pw)) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(s, 4);
}

function PasswordStrength({ score }: { score: number }) {
  const bars = [0, 1, 2, 3];
  const labels = ['débil', 'básica', 'fuerte', 'muy fuerte'];
  const color = score <= 1 ? palette.error : score === 2 ? palette.warning : palette.success;
  return (
    <Box>
      <Stack direction="row" spacing={0.75}>
        {bars.map((i) => (
          <Box
            key={i}
            sx={{
              flex: 1,
              height: 6,
              borderRadius: 999,
              bgcolor: i < score ? color : palette.sidebarBorder,
              transition: 'background-color 150ms',
            }}
          />
        ))}
      </Stack>
      <Typography variant="caption" sx={{ color: palette.inkMuted, mt: 0.5, display: 'block' }}>
        {score === 0 ? 'Escribe al menos 8 caracteres.' : `Seguridad: ${labels[Math.max(0, score - 1)]}.`}
      </Typography>
    </Box>
  );
}
