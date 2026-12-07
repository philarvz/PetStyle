import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Proxy del dev server: /api -> API Spring Boot.
// Por defecto apunta a http://localhost:8080 (mvn spring-boot:run).
// Si corres el API via docker compose cambia VITE_DEV_PROXY_TARGET a http://localhost:8089.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_DEV_PROXY_TARGET ?? 'http://localhost:8080';

  return {
    plugins: [react()],
    // Prefijo de ruta publica. Build-time (afecta urls de assets en el
    // index.html del bundle). En test queda /petstyle-test/, en prod
    // /petstyle-prod/, en dev local '/' para no romper el proxy de Vite.
    base: env.VITE_BASE_PATH || '/',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    server: {
      port: 5173,
      host: true,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
    // preview sirve `dist/` (build de produccion) con el mismo proxy a la
    // API que usamos en dev. Util para probar la PWA — el SW solo se
    // registra fuera de vite dev.
    preview: {
      port: 4173,
      host: true,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
});
