import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Link as MuiLink,
  Stack,
  TextField,
} from '@mui/material';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useAuth } from '@/auth/AuthContext';
import { palette } from '@/theme';
import { login } from './api';
import { AuthShell } from './components/AuthShell';

const DEMO_ACCOUNTS: { label: string; email: string; password: string }[] = [
  { label: 'Admin', email: 'admin@petstyle.mx', password: 'admin123' },
  { label: 'Estilista líder', email: 'valentina.ruiz@petstyle.mx', password: 'admin123' },
];

export function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { accessToken, user } = await login(email, password);
      auth.login(accessToken, {
        email: user.email,
        name: user.name,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      });
      navigate(user.mustChangePassword ? '/cambiar-contrasena' : '/inicio', { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message ?? 'No fue posible iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="¡Qué bueno verte!" subtitle="Inicia sesión para administrar el centro.">
      <form onSubmit={onSubmit}>
        <Stack spacing={2.25}>
          <TextField
            label="Correo"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            fullWidth
            autoComplete="email"
            autoFocus
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <EmailRoundedIcon fontSize="small" sx={{ color: palette.inkMuted }} />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Contraseña"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            fullWidth
            autoComplete="current-password"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockRoundedIcon fontSize="small" sx={{ color: palette.inkMuted }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? (
                      <VisibilityOffRoundedIcon fontSize="small" />
                    ) : (
                      <VisibilityRoundedIcon fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <Box sx={{ textAlign: 'right' }}>
            <MuiLink
              component={RouterLink}
              to="/olvide-contrasena"
              underline="hover"
              sx={{ fontSize: 13, fontWeight: 600, color: palette.primary }}
            >
              ¿Olvidaste tu contraseña?
            </MuiLink>
          </Box>

          {error ? <Alert severity="error">{error}</Alert> : null}

          <Button
            type="submit"
            variant="contained"
            color="primary"
            size="large"
            disabled={loading}
            sx={{ py: 1.25, fontWeight: 700 }}
          >
            {loading ? 'Entrando…' : 'Entrar'}
          </Button>
        </Stack>
      </form>

      <Box sx={{ mt: 4 }}>
        <Box
          sx={{
            fontSize: 11,
            color: palette.inkMuted,
            fontWeight: 700,
            letterSpacing: 0.6,
            mb: 1,
          }}
        >
          CUENTAS DE DEMOSTRACIÓN
        </Box>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
          {DEMO_ACCOUNTS.map((d) => (
            <Chip
              key={d.email}
              label={d.label}
              onClick={() => {
                setEmail(d.email);
                setPassword(d.password);
              }}
              sx={{
                bgcolor: palette.primaryContainer,
                color: palette.ink,
                '&:hover': { bgcolor: palette.pinkContainer },
              }}
            />
          ))}
        </Stack>
      </Box>
    </AuthShell>
  );
}
