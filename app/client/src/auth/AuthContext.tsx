import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SESSION_EXPIRED_EVENT } from '@/api/client';
import { router } from '@/router';
import { isTokenExpired, readTokenExpiration } from './jwt';

export type AuthUser = {
  email: string;
  name: string;
  role: string;
  mustChangePassword?: boolean;
};

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  sessionExpired: boolean;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
  markPasswordChanged: () => void;
  acknowledgeSessionExpired: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'petstyle.token';
const USER_KEY = 'petstyle.user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  });
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }, [token]);

  useEffect(() => {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  }, [user]);

  useEffect(() => {
    const onExpired = () => setSessionExpired(true);
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  // Si al cargar o al refocus de la ventana el access token esta vencido,
  // disparamos el mismo flujo sin esperar un 401 del backend.
  useEffect(() => {
    if (!token) return;
    if (isTokenExpired(token)) {
      setSessionExpired(true);
      return;
    }
    const exp = readTokenExpiration(token);
    if (!exp) return;
    const delay = Math.max(1000, exp - Date.now() + 500);
    const t = setTimeout(() => setSessionExpired(true), delay);
    return () => clearTimeout(t);
  }, [token]);

  useEffect(() => {
    const onFocus = () => {
      if (token && isTokenExpired(token)) {
        setSessionExpired(true);
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [token]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    // Purga el cache de TanStack Query: cada rol ve un subset distinto
    // de estaciones/reservaciones y sin esto, al cambiar de cuenta en el
    // mismo navegador se veian datos de la sesion anterior (un lider
    // viendo las tarjetas acotadas del estilista previo, por ejemplo).
    queryClient.clear();
    // El SW cachea GETs de /api/** para que las listas sobrevivan a un
    // corte de red (network-first + fallback cache). Tras un logout hay
    // que botar ese cache, si no un segundo usuario en el mismo dispositivo
    // veria los clientes/agenda del anterior mientras no haya red.
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.controller?.postMessage({ type: 'petstyle:clear-api-cache' });
    }
  }, [queryClient]);

  const acknowledgeSessionExpired = useCallback(() => {
    setSessionExpired(false);
    logout();
    // El modal vive fuera del RouterProvider (ver App.tsx) asi que no
    // podemos usar useNavigate. Antes haciamos window.location.replace,
    // pero eso disparaba un GET real a /login y, en servidores donde el
    // nginx que sirve el SPA no estaba bien configurado (p. ej. un reverse
    // proxy sin fallback a index.html para rutas desconocidas), la
    // peticion caia al 404 del servidor en vez de resolverse al Login.
    // Con router.navigate hacemos la transicion totalmente client-side:
    // no hay request HTTP a /login, el basename lo maneja el propio
    // router y el LoginPage se monta directamente.
    router.navigate('/login', { replace: true });
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      sessionExpired,
      login: (t, u) => {
        setToken(t);
        setUser(u);
      },
      logout,
      markPasswordChanged: () => {
        setUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
      },
      acknowledgeSessionExpired,
    }),
    [user, token, sessionExpired, logout, acknowledgeSessionExpired],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
