import { Alert, Button, Snackbar } from '@mui/material';
import { useEffect, useState } from 'react';
import { applyPwaUpdate, onPwaUpdateReady } from './register';

/**
 * Mantiene al usuario al dia: cuando el SW instala una version nueva
 * (ya descargada, 'waiting'), le mostramos un snackbar discreto. Al
 * aceptar, el SW toma control y la pagina se recarga sola (ver
 * controllerchange en register.ts).
 */
export function PwaUpdatePrompt() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const off = onPwaUpdateReady(() => setOpen(true));
    return () => {
      off();
    };
  }, []);

  return (
    <Snackbar
      open={open}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert
        severity="info"
        sx={{ alignItems: 'center' }}
        action={
          <Button
            color="inherit"
            size="small"
            onClick={() => {
              setOpen(false);
              applyPwaUpdate();
            }}
          >
            Actualizar
          </Button>
        }
      >
        Nueva versión disponible.
      </Alert>
    </Snackbar>
  );
}
