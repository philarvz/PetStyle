import { Alert, Box, Button, Link as MuiLink, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { palette } from '@/theme';
import { forgotPassword, verifyResetCode } from './api';
import { AuthShell } from './components/AuthShell';

const SLOTS = 6;

export function VerifyCodePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const emailFromState = (location.state as { email?: string } | null)?.email ?? '';

  const [digits, setDigits] = useState<string[]>(() => Array(SLOTS).fill(''));
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendInfo, setResendInfo] = useState<string | null>(null);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!emailFromState) {
      navigate('/olvide-contrasena', { replace: true });
    }
  }, [emailFromState, navigate]);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  const code = digits.join('');

  const setDigitAt = (idx: number, value: string) => {
    const next = [...digits];
    next[idx] = value;
    setDigits(next);
  };

  const handleChange = (idx: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      setDigitAt(idx, '');
      return;
    }
    // Pasted full code
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, SLOTS).split('');
      const next = Array(SLOTS).fill('');
      chars.forEach((c, i) => (next[i] = c));
      setDigits(next);
      inputs.current[Math.min(chars.length, SLOTS - 1)]?.focus();
      return;
    }
    setDigitAt(idx, cleaned);
    if (idx < SLOTS - 1) inputs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputs.current[idx - 1]?.focus();
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== SLOTS) return;
    setLoading(true);
    setError(null);
    try {
      await verifyResetCode(emailFromState, code);
      navigate('/restablecer-contrasena', { state: { email: emailFromState, code } });
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message ?? 'No pudimos validar el código.');
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setResending(true);
    setResendInfo(null);
    setError(null);
    try {
      await forgotPassword(emailFromState);
      setResendInfo('Enviamos un nuevo código. Revisa tu correo.');
      setDigits(Array(SLOTS).fill(''));
      inputs.current[0]?.focus();
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message ?? 'No pudimos reenviar el código.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title="Verifica tu identidad"
      subtitle={`Enviamos un código de 6 dígitos a ${emailFromState}. Cápturalo abajo para continuar. El código expira en 15 minutos.`}
    >
      <form onSubmit={onSubmit}>
        <Stack spacing={2.5}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: `repeat(${SLOTS}, 1fr)`,
              gap: 1,
            }}
          >
            {digits.map((d, idx) => (
              <TextField
                key={idx}
                value={d}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e as React.KeyboardEvent<HTMLInputElement>)}
                inputRef={(el: HTMLInputElement | null) => (inputs.current[idx] = el)}
                inputProps={{
                  maxLength: idx === 0 ? SLOTS : 1,
                  inputMode: 'numeric',
                  autoComplete: 'one-time-code',
                  style: {
                    textAlign: 'center',
                    fontSize: 28,
                    fontWeight: 700,
                    letterSpacing: 2,
                    fontFamily: 'Red Hat Mono, monospace',
                    padding: '14px 0',
                  },
                }}
                sx={{
                  '& .MuiOutlinedInput-root': { bgcolor: palette.white },
                }}
              />
            ))}
          </Box>

          {error ? <Alert severity="error">{error}</Alert> : null}
          {resendInfo ? <Alert severity="success">{resendInfo}</Alert> : null}

          <Button
            type="submit"
            variant="contained"
            color="primary"
            size="large"
            disabled={loading || code.length !== SLOTS}
            sx={{ py: 1.25, fontWeight: 700 }}
          >
            {loading ? 'Verificando…' : 'Continuar'}
          </Button>

          <Stack direction="row" spacing={2} justifyContent="center" sx={{ mt: 1 }}>
            <Typography variant="caption" color="text.secondary">
              ¿No llegó el correo?
            </Typography>
            <MuiLink
              component="button"
              type="button"
              onClick={resend}
              disabled={resending}
              underline="hover"
              sx={{ fontSize: 13, fontWeight: 600, color: palette.primary }}
            >
              {resending ? 'Reenviando…' : 'Reenviar código'}
            </MuiLink>
          </Stack>

          <MuiLink
            component={RouterLink}
            to="/login"
            underline="hover"
            sx={{
              alignSelf: 'center',
              fontSize: 13,
              fontWeight: 600,
              color: palette.inkMuted,
            }}
          >
            Cancelar y volver al inicio
          </MuiLink>
        </Stack>
      </form>
    </AuthShell>
  );
}
