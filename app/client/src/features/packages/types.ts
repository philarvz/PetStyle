import type { ServiceStatus } from '@/features/services/types';

export type PackageLabel = 'ESENCIAL' | 'POPULAR' | 'DOBLE_CAPA' | 'PREMIUM';

export type PackageItem = {
  serviceId: number;
  serviceName: string;
  quantity: number;
};

export type CatalogPackage = {
  id: number;
  name: string;
  description: string | null;
  label: PackageLabel;
  status: ServiceStatus;
  priceCents: number;
  durationMin: number;
  featured: boolean;
  items: PackageItem[];
};

export type PackagePage = {
  content: CatalogPackage[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export const PACKAGE_LABELS: PackageLabel[] = ['ESENCIAL', 'POPULAR', 'DOBLE_CAPA', 'PREMIUM'];

export const PACKAGE_LABEL_TEXT: Record<PackageLabel, string> = {
  ESENCIAL: 'Esencial',
  POPULAR: 'Más popular',
  DOBLE_CAPA: 'Doble capa',
  PREMIUM: 'Premium',
};
