import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

type Props = {
  roles?: string[];
  allowDuringPasswordChange?: boolean;
};

export function ProtectedRoute({ roles, allowDuringPasswordChange = false }: Props) {
  const { token, user } = useAuth();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Si el backend marca que la contrasena debe cambiarse, forzamos al
  // usuario a la pantalla de cambio salvo que estemos justo en esa
  // pantalla (allowDuringPasswordChange).
  if (user?.mustChangePassword && !allowDuringPasswordChange) {
    return <Navigate to="/cambiar-contrasena" replace />;
  }

  if (roles && roles.length > 0 && user && !roles.includes(user.role)) {
    return <Navigate to="/inicio" replace />;
  }

  return <Outlet />;
}
