import { api } from '@/api/client';
import type {
  CatalogService,
  ServiceCategory,
  ServiceKind,
  ServicePage,
  ServiceStatus,
} from './types';

export type ServiceFilters = {
  kind?: ServiceKind;
  status?: ServiceStatus;
  category?: ServiceCategory;
  page?: number;
  size?: number;
};

export type SaveServicePayload = {
  name: string;
  description?: string | null;
  category: ServiceCategory;
  kind: ServiceKind;
  status: ServiceStatus;
  priceCents: number;
  durationMin: number;
};

export async function listServices(filters: ServiceFilters = {}): Promise<ServicePage> {
  const params: Record<string, string | number> = {
    page: filters.page ?? 0,
    size: filters.size ?? 20,
  };
  if (filters.kind) params.kind = filters.kind;
  if (filters.status) params.status = filters.status;
  if (filters.category) params.category = filters.category;
  const { data } = await api.get<{ data: ServicePage }>('/services', { params });
  return data.data;
}

export async function createService(payload: SaveServicePayload): Promise<CatalogService> {
  const { data } = await api.post<{ data: CatalogService }>('/services', payload);
  return data.data;
}

export async function updateService(
  id: number,
  payload: SaveServicePayload,
): Promise<CatalogService> {
  const { data } = await api.put<{ data: CatalogService }>(`/services/${id}`, payload);
  return data.data;
}

export async function changeServiceStatus(
  id: number,
  status: ServiceStatus,
): Promise<CatalogService> {
  const { data } = await api.patch<{ data: CatalogService }>(
    `/services/${id}/status`,
    {},
    { params: { value: status } },
  );
  return data.data;
}

export async function deleteService(id: number): Promise<void> {
  await api.delete(`/services/${id}`);
}
