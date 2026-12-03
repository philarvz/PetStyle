import {
  Alert,
  Button,
  InputAdornment,
  Link as MuiLink,
  Stack,
  TextField,
} from '@mui/material';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { palette } from '@/theme';
import { forgotPassword } from './api';
import { AuthShell } from './components/AuthShell';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await forgotPassword(email.trim());
      navigate('/verificar-codigo', { state: { email: email.trim() } });
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(
        axiosErr.response?.data?.message ?? 'No pudimos enviar el código. Intenta más tarde.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Recuperar acceso"
      subtitle="Captura el correo con el que entras a PetStyle. Si la cuenta existe, te enviaremos un código de 6 dígitos para que establezcas una nueva contraseña."
    >
      <form onSubmit={onSubmit}>
        <Stack spacing={2.25}>
          <TextField
            label="Correo"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            fullWidth
            autoFocus
            autoComplete="email"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <EmailRoundedIcon fontSize="small" sx={{ color: palette.inkMuted }} />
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
            {loading ? 'Enviando…' : 'Enviar código'}
          </Button>

          <MuiLink
            component={RouterLink}
            to="/login"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              alignSelf: 'center',
              fontSize: 13,
              fontWeight: 600,
              color: palette.inkMuted,
              mt: 1,
            }}
            underline="hover"
          >
            <ArrowBackRoundedIcon fontSize="small" />
            Volver al inicio de sesión
          </MuiLink>
        </Stack>
      </form>
    </AuthShell>
  );
}
