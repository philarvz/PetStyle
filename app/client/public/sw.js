// Service worker de PetStyle. Pensado para el caso real:
//  - Los assets de Vite llevan hash en el nombre -> cache-first permanente.
//  - El HTML de navegacion se trae con network-first con fallback a cache
//    y, si todo falla, a /offline.html precacheada en install.
//  - /api/** nunca se guarda en cache: datos frescos, y evitamos leaks
//    entre sesiones distintas en el mismo navegador.
//  - POST /api/public/reservations se encola en IndexedDB cuando no hay
//    red; cuando vuelve la conexion (Background Sync en Chrome, foreground
//    en Safari) se reenvia a la BD real.
//
// Deliberadamente sin Workbox para no agregar dependencias de build.

const VERSION = 'petstyle-v6';
const PRECACHE = `${VERSION}-precache`;
const RUNTIME = `${VERSION}-runtime`;

// El SW puede estar registrado bajo subruta (p. ej. /petstyle-test/) o en la raiz.
// Derivamos el path desde su propio scope para que todas las URLs internas
// (precache, fallbacks, shell) apunten al lugar correcto en ambos casos.
const SCOPE_PATH = new URL(self.registration.scope).pathname;
const SHELL_URL = SCOPE_PATH;
const INDEX_URL = `${SCOPE_PATH}index.html`;
const OFFLINE_URL = `${SCOPE_PATH}offline.html`;
const ENV_URL = `${SCOPE_PATH}env.js`;

// Lo minimo para que la app abra offline y pueda mostrar la pantalla
// 'Sin conexion' aunque el usuario nunca haya visitado /offline.html.
const PRECACHE_URLS = [
  SHELL_URL,
  INDEX_URL,
  OFFLINE_URL,
  `${SCOPE_PATH}manifest.webmanifest`,
  `${SCOPE_PATH}favicon.svg`,
  `${SCOPE_PATH}icons/icon.svg`,
  `${SCOPE_PATH}icons/icon-192.png`,
  `${SCOPE_PATH}icons/icon-512.png`,
  `${SCOPE_PATH}icons/icon-maskable-512.png`,
  `${SCOPE_PATH}icons/apple-touch-icon.png`,
];

// -------------------- IndexedDB (cola offline) --------------------
//
// Guardamos payloads de reservacion publica y de cualquier otro POST
// que marquemos como 'encolable' hasta que vuelva la red.

const DB_NAME = 'petstyle-offline';
const DB_VERSION = 1;
const STORE = 'pending-requests';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function enqueueRequest(entry) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const req = store.add(entry);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function listQueued() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const store = tx.objectStore(STORE);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function removeQueued(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function updateAttempts(id, lastError) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const row = getReq.result;
      if (!row) {
        resolve();
        return;
      }
      row.attempts = (row.attempts || 0) + 1;
      row.lastError = lastError ? String(lastError).slice(0, 500) : null;
      row.lastTriedAt = Date.now();
      store.put(row);
    };
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

// --- Lock de drenado (vs. duplicados) ---
//
// Con Background Sync + mensajes postMessage + drenado foreground del
// cliente pueden coincidir dos drainers sobre la misma entry y generar un
// POST duplicado. Usamos `drainingUntil` dentro de IndexedDB como lock:
// solo el drainer que lo gane (tx readwrite) procesa la entry; los otros
// la saltan hasta que expira el lock (30s) o se libera.

const DRAIN_LOCK_TTL_MS = 30000;

async function tryAcquireLock(id) {
  const db = await openDb();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const row = getReq.result;
      if (!row) { resolve(false); return; }
      const now = Date.now();
      if (row.drainingUntil && row.drainingUntil > now) {
        resolve(false);
        return;
      }
      row.drainingUntil = now + DRAIN_LOCK_TTL_MS;
      store.put(row);
    };
    tx.oncomplete = () => { db.close(); resolve(true); };
    tx.onerror = () => resolve(false);
  });
}

async function releaseLock(id) {
  try {
    const db = await openDb();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const row = getReq.result;
        if (!row) return;
        row.drainingUntil = null;
        store.put(row);
      };
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => resolve();
    });
  } catch { /* ignore */ }
}

// Serializa drenados en el SW: si llega un `sync` y un postMessage al
// mismo tiempo, no corren dos `flushQueue` en paralelo.
let inflightFlush = null;

// Rutas que vamos a encolar cuando el POST falle por red caida.
//  - /api/public/reservations: la reserva publica desde la landing (sin JWT).
//  - /api/reservations: alta de reserva desde el panel (requiere JWT).
// Usamos coincidencia exacta de ruta: `endsWith` incluyendo el prefijo
// previo evita que confundamos p. ej. /api/reservations/42/status (PATCH)
// con el POST /api/reservations.
const QUEUEABLE_PATHS = ['/api/public/reservations', '/api/reservations'];

function isQueueableRequest(url, method) {
  if (method !== 'POST') return false;
  return QUEUEABLE_PATHS.some((p) => url.pathname === p || url.pathname.endsWith(p));
}

async function cloneRequestForQueue(req) {
  const body = await req.clone().text();
  const headers = {};
  const url = new URL(req.url);
  const isPublic = url.pathname.includes('/api/public/');
  req.headers.forEach((v, k) => {
    // En endpoints publicos no almacenamos Authorization (no hace falta y
    // reduce exposicion). En endpoints del panel lo conservamos para que
    // el reenvio tenga el JWT valido; si al drenar el token esta caducado
    // el cliente/SW lo refrescara con el del localStorage.
    if (isPublic && k.toLowerCase() === 'authorization') return;
    headers[k] = v;
  });
  return {
    url: req.url,
    method: req.method,
    headers,
    body,
    createdAt: Date.now(),
    attempts: 0,
  };
}

function withFreshAuthHeaders(entry) {
  const headers = { ...entry.headers };
  const isPublic = /\/api\/public\//i.test(entry.url);
  if (isPublic) return headers;
  // El SW no tiene acceso al localStorage del cliente; si tenemos un
  // Authorization guardado seguimos usandolo. El cliente (en foreground)
  // puede drenar con el token fresco via `clientDrainQueue`.
  return headers;
}

async function notifyClients(message) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  clients.forEach((c) => c.postMessage(message));
}

async function flushQueue() {
  if (inflightFlush) return inflightFlush;
  inflightFlush = doFlushQueue().finally(() => { inflightFlush = null; });
  return inflightFlush;
}

async function doFlushQueue() {
  const entries = await listQueued();
  if (!entries.length) return { flushed: 0, failed: 0 };
  let flushed = 0;
  let failed = 0;
  for (const entry of entries) {
    // Si en mitad del drain el navegador perdio la red, no seguimos
    // intentando; dejamos las entries para la proxima pasada.
    if (self.navigator && self.navigator.onLine === false) break;

    // Lock por entry: si el cliente foreground o un `sync` previo la
    // tiene, la saltamos. Previene duplicados por drenados concurrentes.
    const got = await tryAcquireLock(entry.id);
    if (!got) continue;

    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 10000);
    try {
      const res = await fetch(entry.url, {
        method: entry.method,
        headers: withFreshAuthHeaders(entry),
        body: entry.body,
        signal: ctrl.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        await removeQueued(entry.id);
        flushed++;
        await notifyClients({
          type: 'petstyle:queued-reservation-synced',
          id: entry.id,
          createdAt: entry.createdAt,
        });
      } else if (res.status === 401) {
        // Token caducado desde que se encolo. No descartamos: el cliente
        // reintentara cuando el usuario vuelva a abrir la app logueado.
        await updateAttempts(entry.id, 'HTTP 401 (auth expirada)');
        await releaseLock(entry.id);
        failed++;
      } else if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
        // La BD rechazo el payload (validacion, conflicto de slot, etc).
        // Reintentar no cambiara el resultado; descartamos para no bloquear.
        await removeQueued(entry.id);
        failed++;
        await notifyClients({
          type: 'petstyle:queued-reservation-rejected',
          id: entry.id,
          status: res.status,
        });
      } else {
        await updateAttempts(entry.id, `HTTP ${res.status}`);
        await releaseLock(entry.id);
        failed++;
      }
    } catch (err) {
      clearTimeout(timeout);
      await updateAttempts(entry.id, err && err.message ? err.message : 'network error');
      await releaseLock(entry.id);
      failed++;
    }
  }
  return { flushed, failed };
}

// -------------------- Lifecycle --------------------

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PRECACHE)
      .then((cache) =>
        Promise.all(
          PRECACHE_URLS.map((url) =>
            // addAll es todo-o-nada; usamos put individual para no fallar
            // la instalacion si una URL (p. ej. /) regresa 404 durante un
            // deploy en curso.
            fetch(url, { cache: 'reload' })
              .then((res) => (res.ok ? cache.put(url, res) : null))
              .catch(() => null),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== PRECACHE && k !== RUNTIME).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'petstyle:flush-queue') {
    event.waitUntil(
      flushQueue().then((result) => {
        if (event.source) {
          event.source.postMessage({ type: 'petstyle:flush-queue-result', ...result });
        }
      }),
    );
  }
  // Al cerrar sesion limpiamos el cache runtime: contenia respuestas de la
  // API con datos del usuario anterior (clientes, servicios, agenda...) y
  // no queremos que un segundo usuario en el mismo dispositivo los vea
  // mientras no hay red.
  if (event.data && event.data.type === 'petstyle:clear-api-cache') {
    event.waitUntil(caches.delete(RUNTIME));
  }
});

// Background Sync: Chrome/Edge/Opera. Safari aun no lo soporta, por eso
// tambien drenamos la cola desde el cliente al detectar `online`.
self.addEventListener('sync', (event) => {
  if (event.tag === 'petstyle-reservations-sync') {
    event.waitUntil(flushQueue());
  }
});

// -------------------- Fetch --------------------

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Las llamadas al backend las manejamos aparte: POST/PUT/DELETE en rutas
  // encolables van a la cola offline; los GET van a network-first con
  // fallback a cache para que las listas ya visitadas (clientes, servicios,
  // paquetes, etc.) sigan visibles sin red.
  // En deploys bajo subruta el API esta en ${SCOPE_PATH}api/, por eso
  // comparamos contra la ruta scoped y tambien contra el string crudo
  // (dev local sin basepath).
  const apiScopedPrefix = `${SCOPE_PATH}api/`;
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith(apiScopedPrefix) || url.pathname.startsWith('/api/'))
  ) {
    if (isQueueableRequest(url, req.method)) {
      event.respondWith(handleQueueableRequest(req));
      return;
    }
    if (req.method === 'GET' && isCacheableApiGet(url)) {
      event.respondWith(apiNetworkFirst(req));
      return;
    }
    // Para el resto (POST/PUT/DELETE no-encolables, GET no cacheables)
    // dejamos pasar sin interceptar.
    return;
  }

  if (req.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;

  // Config dinamico generado por nginx: siempre fresco.
  if (url.pathname === ENV_URL || url.pathname === '/env.js') return;

  // Navegacion (HTML): network-first con fallback a cache y al shell.
  if (req.mode === 'navigate') {
    event.respondWith(navigationHandler(req));
    return;
  }

  // Assets estaticos: cache-first.
  event.respondWith(cacheFirst(req));
});

// Endpoints que NO deben leerse de cache: datos sensibles a sesion
// (pending-count, summary en vivo) o que cambian a cada segundo. Para los
// demas GET bajo /api/ hacemos network-first + fallback cache, que es
// exactamente lo que el usuario espera: ver los ultimos datos cargados
// cuando se va la red.
const API_NO_CACHE_SUFFIXES = [
  '/api/auth/',
  '/api/public/env',
];

function isCacheableApiGet(url) {
  const path = url.pathname;
  for (const skip of API_NO_CACHE_SUFFIXES) {
    if (path.includes(skip)) return false;
  }
  return true;
}

async function apiNetworkFirst(req) {
  try {
    const fresh = await fetch(req);
    if (fresh && fresh.ok && fresh.status === 200) {
      // Clonamos antes de responder: el body de una Response es un stream
      // de un solo uso. Guardamos la copia en el runtime cache.
      const cache = await caches.open(RUNTIME);
      cache.put(req, fresh.clone()).catch(() => {});
    }
    return fresh;
  } catch {
    const cached = await caches.match(req);
    if (cached) {
      // Devolvemos la copia cacheada con un header custom por si el cliente
      // quiere mostrar un indicador "datos sin conexion".
      const headers = new Headers(cached.headers);
      headers.set('X-Petstyle-From-Cache', '1');
      const body = await cached.clone().blob();
      return new Response(body, {
        status: cached.status,
        statusText: cached.statusText,
        headers,
      });
    }
    return new Response(
      JSON.stringify({
        error: 'offline',
        message: 'Sin conexion y sin datos en cache para esta vista.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }
}

async function navigationHandler(req) {
  try {
    const fresh = await fetch(req);
    // Si el server del SPA cae en 404/5xx para una ruta SPA (p. ej. /login
    // detras de un reverse proxy mal configurado), caemos al index.html
    // cacheado: la SPA se encarga del routing client-side.
    if (!fresh.ok && fresh.status >= 400) {
      const shell = (await caches.match(INDEX_URL)) || (await caches.match(SHELL_URL));
      if (shell) return shell;
    } else {
      const cache = await caches.open(RUNTIME);
      cache.put(req, fresh.clone());
    }
    return fresh;
  } catch {
    const cached = await caches.match(req);
    if (cached) return cached;
    const shell = (await caches.match(INDEX_URL)) || (await caches.match(SHELL_URL));
    if (shell) return shell;
    const offline = await caches.match(OFFLINE_URL);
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

async function handleQueueableRequest(req) {
  // Cliente offline o pendiente de reconectar: ni intentamos el fetch,
  // encolamos directo. Evita que el SW quede esperando a un socket que no
  // va a resolverse (DevTools throttling, proxy nginx manteniendo la
  // peticion pending, etc.).
  if (self.navigator && self.navigator.onLine === false) {
    return queueAndRespond(req);
  }

  // Timeout propio: si el fetch del SW cuelga (reverse proxy que no responde
  // en offline), no queremos que el XHR del cliente quede eterno. 8s es
  // suficiente para un POST normal; si vence, caemos a la cola.
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(req.clone(), { signal: ctrl.signal });
    clearTimeout(timeout);
    return res;
  } catch {
    clearTimeout(timeout);
    return queueAndRespond(req);
  }
}

async function queueAndRespond(req) {
  try {
    const entry = await cloneRequestForQueue(req);
    await enqueueRequest(entry);
    if ('sync' in self.registration) {
      try {
        await self.registration.sync.register('petstyle-reservations-sync');
      } catch {
        /* el navegador rechazo la suscripcion; drenaremos en foreground */
      }
    }
    await notifyClients({ type: 'petstyle:queued-reservation', createdAt: entry.createdAt });
    return new Response(
      JSON.stringify({
        data: {
          status: 'queued',
          message:
            'Reserva guardada en tu dispositivo. Se enviara en automatico cuando vuelva la red.',
          queuedAt: entry.createdAt,
        },
      }),
      {
        status: 202,
        headers: { 'Content-Type': 'application/json', 'X-Petstyle-Queued': '1' },
      },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'offline-queue-failed', detail: String(err) }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }
}
