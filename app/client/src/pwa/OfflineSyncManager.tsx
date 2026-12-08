import { useEffect, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
import { countPending, onQueueMessage, requestFlush } from './offlineQueue';

/**
 * Coordina la cola offline de reservaciones:
 *  - al arrancar la app pide al SW que drene (por si se reabre despues
 *    de haber encolado algo y la red ya volvio)
 *  - escucha el evento `online` y vuelve a pedir el drenado (critico
 *    para iOS Safari, que no soporta Background Sync)
 *  - muestra toasts cuando una reservacion encolada se sincroniza o se
 *    rechaza
 *
 * No renderiza UI permanente; solo snackbars reactivos.
 */
export function OfflineSyncManager() {
  const [pending, setPending] = useState<number>(0);
  const [toast, setToast] = useState<{
    severity: 'success' | 'info' | 'warning' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const n = await countPending();
      if (!cancelled) setPending(n);
      if (n > 0 && navigator.onLine) void requestFlush();
    })();

    const unsub = onQueueMessage((msg) => {
      switch (msg.type) {
        case 'petstyle:queued-reservation':
          setPending((p) => p + 1);
          setToast({
            severity: 'info',
            message: 'Reserva guardada sin conexion. La enviaremos cuando vuelva la red.',
          });
          break;
        case 'petstyle:queued-reservation-synced':
          setPending((p) => Math.max(0, p - 1));
          setToast({
            severity: 'success',
            message: 'Tu reservacion pendiente se envio correctamente.',
          });
          break;
        case 'petstyle:queued-reservation-rejected':
          setPending((p) => Math.max(0, p - 1));
          setToast({
            severity: 'warning',
            message:
              'Una reservacion pendiente no pudo registrarse (horario ocupado o datos invalidos).',
          });
          break;
        case 'petstyle:flush-queue-result':
          if (msg.flushed > 0) {
            setToast({
              severity: 'success',
              message: `Se enviaron ${msg.flushed} reservacion(es) pendientes.`,
            });
          }
          void countPending().then((n) => setPending(n));
          break;
      }
    });

    const onOnline = () => {
      if (pending > 0) void requestFlush();
    };
    const onFocus = () => {
      // Al regresar a la pestaña, revisamos si hay pendientes aunque el
      // evento online no haya disparado (iOS a veces lo salta).
      void countPending().then((n) => {
        setPending(n);
        if (n > 0 && navigator.onLine) void requestFlush();
      });
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      cancelled = true;
      unsub();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [pending]);

  return (
    <Snackbar
      open={!!toast}
      autoHideDuration={4500}
      onClose={() => setToast(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      {toast ? (
        <Alert
          severity={toast.severity}
          variant="filled"
          onClose={() => setToast(null)}
          sx={{ width: '100%' }}
        >
          {toast.message}
        </Alert>
      ) : undefined}
    </Snackbar>
  );
}
