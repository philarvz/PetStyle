import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Stack,
  Typography,
} from '@mui/material';
import LockClockRoundedIcon from '@mui/icons-material/LockClockRounded';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SESSION_EXPIRED_EVENT } from '@/api/client';
import { palette } from '@/theme';
import { useAuth } from './AuthContext';

export function SessionExpiredGuard() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onExpired = () => setOpen(true);
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const handleAccept = () => {
    setOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <Dialog open={open} disableEscapeKeyDown onClose={() => {}} maxWidth="xs" fullWidth>
      <DialogContent sx={{ pt: 4 }}>
        <Stack alignItems="center" spacing={2}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 999,
              bgcolor: palette.primaryContainer,
              color: palette.primary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <LockClockRoundedIcon fontSize="large" />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, textAlign: 'center' }}>
            Tu sesión caducó
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
            Por seguridad cerramos tu sesión tras un tiempo de inactividad. Inicia sesión de
            nuevo para continuar con tu trabajo.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3, justifyContent: 'center' }}>
        <Button
          onClick={handleAccept}
          variant="contained"
          color="primary"
          fullWidth
          sx={{ py: 1.25, fontWeight: 700 }}
        >
          Ir al inicio de sesión
        </Button>
      </DialogActions>
    </Dialog>
  );
}
