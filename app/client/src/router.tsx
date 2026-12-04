import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '@/layouts/AppShell/AppShell';
import { ProtectedRoute } from '@/auth/ProtectedRoute';
import { LoginPage } from '@/features/auth/LoginPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { VerifyCodePage } from '@/features/auth/VerifyCodePage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { FirstTimePasswordChangePage } from '@/features/auth/FirstTimePasswordChangePage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { ReservationsPage } from '@/features/reservations/pages/ReservationsPage';
import { ServicesPage } from '@/features/services/pages/ServicesPage';
import { PackagesPage } from '@/features/packages/pages/PackagesPage';
import { TrackingBoardPage } from '@/features/tracking/pages/TrackingBoardPage';
import { TrackingDetailPage } from '@/features/tracking/pages/TrackingDetailPage';
import { ClientsPage } from '@/features/clients/pages/ClientsPage';
import { AuditPage } from '@/features/audit/pages/AuditPage';
import { EmployeesPage } from '@/features/employees/pages/EmployeesPage';
import { LandingPage } from '@/features/landing/pages/LandingPage';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

const MANAGERS = ['ADMIN', 'ESTILISTA_LIDER'];
const DESK = ['ADMIN', 'ESTILISTA_LIDER', 'RECEPCION'];

export const router = createBrowserRouter(
  [
    { path: '/', element: <LandingPage /> },
    { path: '/login', element: <LoginPage /> },
    { path: '/olvide-contrasena', element: <ForgotPasswordPage /> },
    { path: '/verificar-codigo', element: <VerifyCodePage /> },
    { path: '/restablecer-contrasena', element: <ResetPasswordPage /> },
    {
      element: <ProtectedRoute allowDuringPasswordChange />,
      children: [{ path: '/cambiar-contrasena', element: <FirstTimePasswordChangePage /> }],
    },
    {
      element: <ProtectedRoute />,
      children: [
        {
          element: <AppShell />,
          children: [
            { path: '/inicio', element: <DashboardPage /> },
            {
              element: <ProtectedRoute roles={[...DESK, 'ESTILISTA']} />,
              children: [{ path: '/reservaciones', element: <ReservationsPage /> }],
            },
            {
              element: <ProtectedRoute roles={[...MANAGERS, 'ESTILISTA']} />,
              children: [
                { path: '/servicios', element: <ServicesPage /> },
                { path: '/paquetes', element: <PackagesPage /> },
              ],
            },
            { path: '/seguimiento', element: <TrackingBoardPage /> },
            { path: '/seguimiento/:slug', element: <TrackingDetailPage /> },
            { path: '/clientes', element: <ClientsPage /> },
            {
              element: <ProtectedRoute roles={['ADMIN']} />,
              children: [
                { path: '/empleados', element: <EmployeesPage /> },
                { path: '/auditoria', element: <AuditPage /> },
              ],
            },
            { path: '*', element: <Navigate to="/inicio" replace /> },
          ],
        },
      ],
    },
  ],
  { basename: BASE },
);
