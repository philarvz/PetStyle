import { api } from '@/api/client';
import type { DashboardSummary } from './types';

export async function getDashboardSummary(date?: string): Promise<DashboardSummary> {
  const params: Record<string, string> = {};
  if (date) params.date = date;
  const { data } = await api.get<{ data: DashboardSummary }>('/dashboard/summary', { params });
  return data.data;
}
