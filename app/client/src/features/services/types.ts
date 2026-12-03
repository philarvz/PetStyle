export type ServiceCategory = 'HIGIENE' | 'ESTILISMO' | 'MANTO' | 'CUIDADO' | 'SPA' | 'BASICO';
export type ServiceKind = 'INDIVIDUAL' | 'ADDON';
export type ServiceStatus = 'ACTIVE' | 'INACTIVE' | 'PROMO';

export type CatalogService = {
  id: number;
  name: string;
  description: string | null;
  category: ServiceCategory;
  kind: ServiceKind;
  status: ServiceStatus;
  priceCents: number;
  durationMin: number;
};

export type ServicePage = {
  content: CatalogService[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'HIGIENE',
  'ESTILISMO',
  'MANTO',
  'CUIDADO',
  'SPA',
  'BASICO',
];

export const CATEGORY_LABEL: Record<ServiceCategory, string> = {
  HIGIENE: 'Higiene',
  ESTILISMO: 'Estilismo',
  MANTO: 'Manto',
  CUIDADO: 'Cuidado',
  SPA: 'Spa',
  BASICO: 'Básico',
};

export const STATUS_LABEL: Record<ServiceStatus, string> = {
  ACTIVE: 'Activo',
  INACTIVE: 'Inactivo',
  PROMO: 'Promo',
};
