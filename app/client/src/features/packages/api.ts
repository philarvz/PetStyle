import { api } from '@/api/client';
import type { ServiceStatus } from '@/features/services/types';
import type { CatalogPackage, PackageLabel, PackagePage } from './types';

export type SavePackagePayload = {
  name: string;
  description?: string | null;
  label: PackageLabel;
  status: ServiceStatus;
  priceCents: number;
  durationMin: number;
  featured: boolean;
  items: { serviceId: number; quantity: number }[];
};

export async function listPackages(
  filters: { status?: ServiceStatus; page?: number; size?: number } = {},
): Promise<PackagePage> {
  const params: Record<string, string | number> = {
    page: filters.page ?? 0,
    size: filters.size ?? 20,
  };
  if (filters.status) params.status = filters.status;
  const { data } = await api.get<{ data: PackagePage }>('/packages', { params });
  return data.data;
}

export async function createPackage(payload: SavePackagePayload): Promise<CatalogPackage> {
  const { data } = await api.post<{ data: CatalogPackage }>('/packages', payload);
  return data.data;
}

export async function updatePackage(
  id: number,
  payload: SavePackagePayload,
): Promise<CatalogPackage> {
  const { data } = await api.put<{ data: CatalogPackage }>(`/packages/${id}`, payload);
  return data.data;
}

export async function setPackageFeatured(id: number, featured: boolean): Promise<CatalogPackage> {
  const { data } = await api.patch<{ data: CatalogPackage }>(
    `/packages/${id}/featured`,
    {},
    { params: { value: featured } },
  );
  return data.data;
}

export async function deletePackage(id: number): Promise<void> {
  await api.delete(`/packages/${id}`);
}
