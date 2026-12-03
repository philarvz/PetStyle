/**
 * Labels en español que se repiten entre varias vistas. Centralizarlos
 * evita que el mismo enum se traduzca distinto segun el componente que
 * lo pinta (p. ej. 'LISTA' → 'Lista' vs 'Listo').
 */

import type { ReservationStatus } from '@/features/reservations/types';
import type {
  NotificationChannel,
  NotificationStatus,
} from '@/features/notifications/types';
import type { PackageLabel } from '@/features/dashboard/types';

export const RESERVATION_STATUS_LABEL: Record<ReservationStatus, string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmada',
  EN_CURSO: 'En curso',
  LISTA: 'Lista',
  ENTREGADA: 'Entregada',
  CANCELADA: 'Cancelada',
  NO_SHOW: 'No asistió',
};

export const NOTIFICATION_CHANNEL_LABEL: Record<NotificationChannel, string> = {
  EMAIL: 'Correo',
  WHATSAPP: 'WhatsApp',
};

export const NOTIFICATION_STATUS_LABEL: Record<NotificationStatus, string> = {
  SENT: 'Enviado',
  FAILED: 'Falló',
  SKIPPED: 'Sin canal',
};

export const PACKAGE_LABEL_LABEL: Record<PackageLabel, string> = {
  ESENCIAL: 'Esencial',
  POPULAR: 'Popular',
  DOBLE_CAPA: 'Doble capa',
  PREMIUM: 'Premium',
};
