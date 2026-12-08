import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { petStyleTheme } from '@/theme';
import { queryClient } from '@/api/queryClient';
import { AuthProvider } from '@/auth/AuthContext';
import { SessionExpiredGuard } from '@/auth/SessionExpiredGuard';
import { router } from '@/router';
import { PwaUpdatePrompt } from '@/pwa/PwaUpdatePrompt';
import { OfflineSyncManager } from '@/pwa/OfflineSyncManager';

export function App() {
  return (
    <ThemeProvider theme={petStyleTheme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
          <SessionExpiredGuard />
          <PwaUpdatePrompt />
          <OfflineSyncManager />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
