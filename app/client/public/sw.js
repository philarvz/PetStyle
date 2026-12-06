// Service worker de PetStyle. Pensado para el caso real:
//  - Los assets de Vite llevan hash en el nombre -> cache-first permanente.
//  - El HTML de navegacion se trae con network-first con fallback a cache
//    y, si todo falla, a /offline.html precacheada en install.
//  - /api/** nunca se guarda en cache: datos frescos, y evitamos leaks
//    entre sesiones distintas en el mismo navegador.
//
// Deliberadamente sin Workbox para no agregar dependencias de build.

const VERSION = 'petstyle-v1';
const PRECACHE = `${VERSION}-precache`;
const RUNTIME = `${VERSION}-runtime`;

// Lo minimo para que la app abra offline y pueda mostrar la pantalla
// 'Sin conexion' aunque el usuario nunca haya visitado /offline.html.
const PRECACHE_URLS = [
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PRECACHE).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== PRECACHE && k !== RUNTIME)
          .map((k) => caches.delete(k)),
      ),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Nunca cachear llamadas al backend. Datos siempre frescos.
  if (url.pathname.startsWith('/api/')) return;

  // Config dinamico generado por nginx: siempre fresco.
  if (url.pathname === '/env.js') return;

  // Navegacion (HTML): network-first con fallback a /offline.html.
  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req));
    return;
  }

  // Assets estaticos: cache-first.
  event.respondWith(cacheFirst(req));
});

async function networkFirst(req) {
  try {
    const fresh = await fetch(req);
    const cache = await caches.open(RUNTIME);
    cache.put(req, fresh.clone());
    return fresh;
  } catch {
    const cached = await caches.match(req);
    if (cached) return cached;
    const offline = await caches.match('/offline.html');
    return offline ?? new Response('Sin conexion', { status: 503 });
  }
}

async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  try {
    const fresh = await fetch(req);
    if (fresh.ok) {
      const cache = await caches.open(RUNTIME);
      cache.put(req, fresh.clone());
    }
    return fresh;
  } catch {
    return cached ?? new Response('', { status: 504 });
  }
}
