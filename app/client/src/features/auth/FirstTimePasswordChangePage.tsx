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
import ContentCutRoundedIcon from '@mui/icons-material/ContentCutRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { palette } from '@/theme';
import { useAuth } from '@/auth/AuthContext';
import { SessionExpiredGuard } from '@/auth/SessionExpiredGuard';
import { changePassword } from './api';

export function FirstTimePasswordChangePage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [current, setCurrent] = useState('');
  const [nextPw, setNextPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Bloqueo del boton atras del navegador: cualquier intento de salir
  // empuja de regreso a la pantalla.
  useEffect(() => {
    const push = () => window.history.pushState(null, '', window.location.href);
    push();
    const onPop = () => push();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (nextPw.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (nextPw === current) {
      setError('La nueva contraseña debe ser distinta a la temporal.');
      return;
    }
    if (nextPw !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
    try {
      await changePassword(current, nextPw);
      auth.markPasswordChanged();
      navigate('/', { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message ?? 'No pudimos cambiar la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: `linear-gradient(135deg, ${palette.primaryContainer} 0%, ${palette.pinkContainer} 55%, ${palette.secondaryContainer} 100%)`,
        p: 2,
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 520,
          bgcolor: palette.white,
          borderRadius: 4,
          border: `1px solid ${palette.sidebarBorder}`,
          boxShadow: '0 20px 40px rgba(52, 48, 71, 0.08)',
          p: { xs: 3, md: 5 },
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 999,
              bgcolor: palette.primaryContainer,
              color: palette.primary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ContentCutRoundedIcon />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1 }}>
              PetStyle
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Hola {auth.user?.name ?? ''}
            </Typography>
          </Box>
        </Stack>

        <Typography variant="h4" sx={{ fontWeight: 400, mb: 1 }}>
          Es tu primer inicio de sesión
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Por seguridad, establece ahora una contraseña personal. Sólo podrás hacerlo desde esta
          pantalla —si la olvidas más adelante, usa la opción <b>¿Olvidaste tu contraseña?</b> del
          login.
        </Typography>

        <Alert severity="info" sx={{ mb: 3 }}>
          Elige una contraseña que recuerdes y que no uses en otros sistemas.
        </Alert>

        <form onSubmit={onSubmit}>
          <Stack spacing={2}>
            <TextField
              label="Contraseña temporal"
              type={showPw ? 'text' : 'password'}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
              fullWidth
              autoFocus
              autoComplete="current-password"
              helperText="La que te llegó por correo (prefijo petstyle-)."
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
            <TextField
              label="Nueva contraseña"
              type={showPw ? 'text' : 'password'}
              value={nextPw}
              onChange={(e) => setNextPw(e.target.value)}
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
            <TextField
              label="Confirma la nueva contraseña"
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
              disabled={loading}
              sx={{ py: 1.25, fontWeight: 700, mt: 1 }}
            >
              {loading ? 'Guardando…' : 'Establecer contraseña y continuar'}
            </Button>
          </Stack>
        </form>
      </Box>
      <SessionExpiredGuard />
    </Box>
  );
}
