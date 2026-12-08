import { useEffect, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import {
  clientDrainQueue,
  countPending,
  onQueueMessage,
  requestFlush,
  subscribeQueueMessages,
  type QueueMessage,
} from './offlineQueue';

/**
 * Coordina la cola offline de reservaciones:
 *  - al arrancar la app pide al SW que drene (por si se reabre despues
 *    de haber encolado algo y la red ya volvio)
 *  - escucha el evento `online` y vuelve a pedir el drenado (critico
 *    para iOS Safari, que no soporta Background Sync)
 *  - muestra toasts cuando una reservacion encolada se sincroniza o se
 *    rechaza
 *  - si el SW no esta registrado (entorno dev, o un deploy donde la PWA
 *    aun no esta en linea), drena desde el cliente como fallback
 *
 * No renderiza UI permanente; solo snackbars reactivos.
 */
export function OfflineSyncManager() {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<number>(0);
  const [toast, setToast] = useState<{
    severity: 'success' | 'info' | 'warning' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    const invalidateReservations = () => {
      // Al sincronizar una reserva pendiente, las vistas que muestran la
      // agenda deben refrescar para reflejar el nuevo registro. Idempotente:
      // si no hay queries con ese key no pasa nada.
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      queryClient.invalidateQueries({ queryKey: ['reservations', 'pending-count'] });
      queryClient.invalidateQueries({ queryKey: ['tracking'] });
      queryClient.invalidateQueries({ queryKey: ['public-services'] });
    };

    const handle = (msg: QueueMessage) => {
      switch (msg.type) {
        case 'petstyle:queued-reservation':
          setPending((p) => p + 1);
          // El toast es contextual: si hay red probablemente el sync
          // ocurra en segundos, asi que mostramos un mensaje optimista;
          // si no hay red, aclaramos que el envio se hace solo despues.
          setToast({
            severity: 'success',
            message: navigator.onLine
              ? 'Reserva guardada. Sincronizando con el servidor...'
              : 'Reserva guardada sin conexion. Se enviara en cuanto vuelva la red.',
          });
          break;
        case 'petstyle:queued-reservation-synced':
          setPending((p) => Math.max(0, p - 1));
          setToast({
            severity: 'success',
            message: 'Reserva confirmada en el servidor.',
          });
          invalidateReservations();
          break;
        case 'petstyle:queued-reservation-rejected':
          setPending((p) => Math.max(0, p - 1));
          setToast({
            severity: 'warning',
            message:
              'Una reservacion pendiente no pudo registrarse (horario ocupado o datos invalidos). Vuelve a capturarla.',
          });
          break;
        case 'petstyle:flush-queue-result':
          if (msg.flushed > 0) {
            invalidateReservations();
          }
          void countPending().then((n) => setPending(n));
          break;
      }
    };

    const tryDrain = async () => {
      // Pedimos drenar por el camino 'bonito' primero (SW + Background Sync).
      await requestFlush();
      // Si el SW no esta, hacemos drenado en foreground. Es idempotente:
      // si ya fue drenado por el SW, no habra entries pendientes.
      const hasActiveSw =
        'serviceWorker' in navigator && !!navigator.serviceWorker.controller;
      if (!hasActiveSw) {
        await clientDrainQueue();
      }
      if (!cancelled) {
        const n = await countPending();
        setPending(n);
      }
    };

    void (async () => {
      const n = await countPending();
      if (!cancelled) setPending(n);
      if (n > 0 && navigator.onLine) await tryDrain();
    })();

    const unsubSw = onQueueMessage(handle);
    const unsubClient = subscribeQueueMessages(handle);

    const onOnline = () => {
      void tryDrain();
    };
    const onFocus = () => {
      void (async () => {
        const n = await countPending();
        setPending(n);
        if (n > 0 && navigator.onLine) await tryDrain();
      })();
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      cancelled = true;
      unsubSw();
      unsubClient();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [queryClient]);

  return (
    <Snackbar
      open={!!toast}
      autoHideDuration={4500}
      onClose={() => setToast(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      // Clave para mobile: el snackbar debe quedar sobre la safe area.
      sx={{ mb: { xs: pending > 0 ? 6 : 0 } }}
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
