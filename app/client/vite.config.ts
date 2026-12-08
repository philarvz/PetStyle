import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// Proxy del dev server: /api -> API Spring Boot.
// Por defecto apunta a http://localhost:8080 (mvn spring-boot:run).
// Si corres el API via docker compose cambia VITE_DEV_PROXY_TARGET a http://localhost:8089.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_DEV_PROXY_TARGET ?? 'http://localhost:8080';
  const base = env.VITE_BASE_PATH || '/';

  return {
    plugins: [react(), petstyleManifestBase(base)],
    // Prefijo de ruta publica. Build-time (afecta urls de assets en el
    // index.html del bundle). En test queda /petstyle-test/, en prod
    // /petstyle-prod/, en dev local '/' para no romper el proxy de Vite.
    base,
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

/**
 * Reescribe las URLs del `manifest.webmanifest` para respetar el `base` del build.
 *
 * Problema: Vite copia `public/manifest.webmanifest` tal cual al `dist/`, sin tocar
 * sus strings. En un deploy bajo subruta (p. ej. VITE_BASE_PATH=/petstyle-test/) el
 * manifest termina con `start_url: "/"` y `icons[].src: "/icons/icon-192.png"`,
 * pero esos paths no existen en ese servidor (solo existen `/petstyle-test/...`).
 * Chrome entonces no considera el manifest valido para instalacion (no dispara
 * `beforeinstallprompt`) e iOS cae en el 404 del servidor cuando el usuario abre
 * el icono del PWA.
 */
function petstyleManifestBase(base: string): Plugin {
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  // Prefijo sin la barra final que usamos para paths absolutos tipo "/icons/..".
  const prefixNoTrailing = normalizedBase.replace(/\/$/, '');
  const prefixAbsolute = (p: string) => (p.startsWith('/') ? `${prefixNoTrailing}${p}` : p);
  let outDir = 'dist';

  return {
    name: 'petstyle-manifest-base',
    apply: 'build',
    enforce: 'post',
    configResolved(resolved) {
      outDir = resolved.build.outDir;
    },
    // Los archivos en public/ no pasan por el pipeline del bundle: Vite los
    // copia tal cual AL FINAL del build. Por eso reescribimos el manifest en
    // closeBundle, cuando ya esta en disco.
    closeBundle() {
      const root = path.resolve(__dirname, outDir);
      const manifestPath = path.join(root, 'manifest.webmanifest');
      if (!fs.existsSync(manifestPath)) return;

      let manifest: Record<string, unknown>;
      try {
        manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      } catch {
        return;
      }

      manifest.start_url = normalizedBase;
      manifest.scope = normalizedBase;
      manifest.id = normalizedBase;
      if (Array.isArray(manifest.icons)) {
        manifest.icons = manifest.icons.map((icon) =>
          icon && typeof icon === 'object'
            ? { ...icon, src: prefixAbsolute(String((icon as { src?: unknown }).src ?? '')) }
            : icon,
        );
      }
      if (Array.isArray(manifest.shortcuts)) {
        manifest.shortcuts = manifest.shortcuts.map((shortcut) =>
          shortcut && typeof shortcut === 'object'
            ? { ...shortcut, url: prefixAbsolute(String((shortcut as { url?: unknown }).url ?? '')) }
            : shortcut,
        );
      }
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    },
  };
}
