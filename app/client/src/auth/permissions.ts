import { useAuth } from './AuthContext';

export type Permissions = {
  role: string;
  isFloorStaff: boolean;
  canManageCatalog: boolean;
  canDeleteCatalog: boolean;
  canManageClients: boolean;
  canManageReservations: boolean;
  canViewRevenueData: boolean;
};

const MANAGERS = ['ADMIN', 'ESTILISTA_LIDER'];
const DESK = ['ADMIN', 'ESTILISTA_LIDER', 'RECEPCION'];

export function usePermissions(): Permissions {
  const { user } = useAuth();
  const role = user?.role ?? '';
  return {
    role,
    isFloorStaff: role === 'ESTILISTA',
    canManageCatalog: MANAGERS.includes(role),
    canDeleteCatalog: role === 'ADMIN',
    canManageClients: DESK.includes(role),
    canManageReservations: DESK.includes(role),
    canViewRevenueData: MANAGERS.includes(role),
  };
}
