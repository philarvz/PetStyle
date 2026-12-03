import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ContentCutRoundedIcon from '@mui/icons-material/ContentCutRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import PetsRoundedIcon from '@mui/icons-material/PetsRounded';
import SpaRoundedIcon from '@mui/icons-material/SpaRounded';
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { api } from '@/api/client';
import { useAuth, type AuthUser } from '@/auth/AuthContext';
import { palette } from '@/theme';

type LoginData = {
  data: {
    accessToken: string;
    refreshToken: string;
    user: AuthUser & { id: number; avatarUrl: string | null; active: boolean };
  };
};

const DEMO_ACCOUNTS: { label: string; email: string; password: string }[] = [
  { label: 'Admin', email: 'admin@petstyle.mx', password: 'admin123' },
  { label: 'Estilista líder', email: 'valentina.ruiz@petstyle.mx', password: 'admin123' },
];

export function LoginPage() {
  const { login } = useAuth();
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
      const { data } = await api.post<LoginData>('/auth/login', { email, password });
      const { accessToken, user } = data.data;
      login(accessToken, { email: user.email, name: user.name, role: user.role });
      navigate('/');
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message ?? 'No fue posible iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' },
        bgcolor: palette.surface,
      }}
    >
      {/* Panel hero */}
      <Box
        sx={{
          position: 'relative',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          px: { md: 6, lg: 8 },
          py: 6,
          color: palette.ink,
          background: `linear-gradient(135deg, ${palette.primaryContainer} 0%, ${palette.pinkContainer} 55%, ${palette.secondaryContainer} 100%)`,
          overflow: 'hidden',
        }}
      >
        {/* bubbles decorativos */}
        <Box
          sx={{
            position: 'absolute',
            top: -120,
            right: -80,
            width: 320,
            height: 320,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${palette.white} 0%, transparent 70%)`,
            opacity: 0.45,
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: -140,
            left: -60,
            width: 300,
            height: 300,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${palette.lavenderContainer} 0%, transparent 70%)`,
            opacity: 0.7,
          }}
        />

        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ position: 'relative' }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 999,
              bgcolor: palette.white,
              color: palette.primary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 10px rgba(52,48,71,0.08)',
            }}
          >
            <ContentCutRoundedIcon />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1 }}>
              PetStyle
            </Typography>
            <Typography variant="caption" sx={{ color: palette.inkMuted }}>
              Pet Universe · Centro de estética
            </Typography>
          </Box>
        </Stack>

        <Stack spacing={3} sx={{ position: 'relative', maxWidth: 460 }}>
          <Typography variant="h3" sx={{ fontWeight: 400, lineHeight: 1.1 }}>
            Un panel pensado para quienes aman consentir mascotas.
          </Typography>
          <Typography variant="body1" sx={{ color: palette.inkMuted, maxWidth: 420 }}>
            Agenda citas, sigue cada etapa del servicio y avisa al tutor cuando su mejor amigo esté
            listo para recoger. Todo desde un mismo lugar.
          </Typography>

          <Stack direction="row" spacing={2} sx={{ pt: 1 }}>
            <FeatureBubble icon={<PetsRoundedIcon />} label="Clientes & mascotas" />
            <FeatureBubble icon={<SpaRoundedIcon />} label="Servicios y paquetes" />
            <FeatureBubble icon={<ContentCutRoundedIcon />} label="Seguimiento en vivo" />
          </Stack>
        </Stack>

        <Typography variant="caption" sx={{ color: palette.inkMuted, position: 'relative' }}>
          © {new Date().getFullYear()} PetStyle · hecho con cariño para Valentina y su equipo.
        </Typography>
      </Box>

      {/* Panel formulario */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 3, md: 6 },
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 420 }}>
          <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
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
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              PetStyle
            </Typography>
          </Box>

          <Typography variant="h4" sx={{ fontWeight: 400, mb: 1 }}>
            ¡Qué bueno verte!
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
            Inicia sesión para administrar el centro.
          </Typography>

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
            <Typography
              variant="caption"
              sx={{ color: palette.inkMuted, fontWeight: 700, letterSpacing: 0.6 }}
            >
              CUENTAS DE DEMOSTRACIÓN
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1 }}>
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
        </Box>
      </Box>
    </Box>
  );
}

function FeatureBubble({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <Stack alignItems="center" spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: 999,
          bgcolor: palette.white,
          color: palette.ink,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 6px rgba(52,48,71,0.06)',
        }}
      >
        {icon}
      </Box>
      <Typography
        variant="caption"
        sx={{ color: palette.ink, textAlign: 'center', fontWeight: 600 }}
      >
        {label}
      </Typography>
    </Stack>
  );
}
