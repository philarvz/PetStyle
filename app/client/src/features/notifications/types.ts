export type NotificationChannel = 'EMAIL' | 'WHATSAPP';

export type NotificationStatus = 'SENT' | 'FAILED' | 'SKIPPED';

export type NotificationItem = {
  id: number;
  reservationId: number;
  reservationCode: string;
  tutorId: number;
  tutorName: string;
  channel: NotificationChannel;
  status: NotificationStatus;
  target: string | null;
  subject: string | null;
  body: string | null;
  errorMessage: string | null;
  sentAt: string;
};
