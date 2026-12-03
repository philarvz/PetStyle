import { api } from '@/api/client';
import type { NotificationItem } from './types';

export async function listNotifications(reservationId: number): Promise<NotificationItem[]> {
  const { data } = await api.get<{ data: NotificationItem[] }>('/notifications', {
    params: { reservationId },
  });
  return data.data;
}
