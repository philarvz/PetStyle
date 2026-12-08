// Util del lado del cliente para la cola offline. El trabajo real
// (interceptar POSTs, guardarlos en IndexedDB, reenviarlos) vive en
// `public/sw.js`; aqui solo exponemos:
//   - pedirle al SW que drene la cola (en respuesta a `online` o al
//     arrancar la app)
//   - suscribirse a los mensajes del SW ('queued', 'synced',
//     'rejected') para avisar al usuario
//   - una lectura directa de la DB para que el cliente sepa si hay
//     reservaciones pendientes aun estando offline.

export const QUEUE_DB_NAME = 'petstyle-offline';
export const QUEUE_DB_VERSION = 1;
export const QUEUE_STORE = 'pending-requests';

const SYNC_TAG = 'petstyle-reservations-sync';

export type QueueMessage =
  | { type: 'petstyle:queued-reservation'; createdAt: number }
  | { type: 'petstyle:queued-reservation-synced'; id: number; createdAt: number }
  | { type: 'petstyle:queued-reservation-rejected'; id: number; status: number }
  | { type: 'petstyle:flush-queue-result'; flushed: number; failed: number };

export type QueueEntry = {
  id: number;
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
  createdAt: number;
  attempts?: number;
  lastError?: string | null;
  lastTriedAt?: number;
};

/**
 * Agrega una entrada a la cola desde el cliente (fuera del SW). Lo
 * usamos cuando el navegador ya sabe que no hay red (`navigator.onLine
 * === false`) o cuando la peticion se cae antes de que el SW pueda
 * interceptarla (p. ej. un deploy donde el SW aun no esta registrado).
 * El SW lee la misma cola para reenviar cuando vuelva la red.
 *
 * `headers` es opcional: si el endpoint requiere Authorization, pasalo
 * aqui. En el drain, si el header dejo de ser valido antes de que
 * volviera la red, intentamos refrescarlo con el token actual del
 * localStorage.
 */
export async function enqueueFromClient(
  url: string,
  body: unknown,
  headers: Record<string, string> = { 'Content-Type': 'application/json' },
): Promise<{ id: number; createdAt: number }> {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB no disponible');
  }
  const db = await openDb();
  const entry = {
    url,
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
    createdAt: Date.now(),
    attempts: 0,
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(QUEUE_STORE);
    const req = store.add(entry);
    req.onsuccess = () => {
      resolve({ id: req.result as number, createdAt: entry.createdAt });
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(QUEUE_DB_NAME, QUEUE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function countPending(): Promise<number> {
  if (typeof indexedDB === 'undefined') return 0;
  try {
    const db = await openDb();
    return new Promise((resolve) => {
      const tx = db.transaction(QUEUE_STORE, 'readonly');
      const store = tx.objectStore(QUEUE_STORE);
      const req = store.count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return 0;
  }
}

export async function listPending(): Promise<QueueEntry[]> {
  if (typeof indexedDB === 'undefined') return [];
  try {
    const db = await openDb();
    return new Promise((resolve) => {
      const tx = db.transaction(QUEUE_STORE, 'readonly');
      const store = tx.objectStore(QUEUE_STORE);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result || []) as QueueEntry[]);
      req.onerror = () => resolve([]);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return [];
  }
}

/**
 * Pide al SW que drene la cola. En Chrome esto puede ocurrir por
 * Background Sync aunque la pestana este cerrada; en Safari solo
 * mientras la app este abierta. Llamar en:
 *  - `load` (arranque)
 *  - `online` (volvio la red)
 *  - tras encolar una reservacion (por si la red volvio en ese
 *    microsegundo).
 */
export async function requestFlush(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    // Primero el camino 'oficial' por Background Sync (Chrome/Edge).
    if ('sync' in reg) {
      try {
        await (reg as ServiceWorkerRegistration & { sync: { register: (tag: string) => Promise<void> } }).sync.register(SYNC_TAG);
      } catch {
        /* permisos denegados o no soportado; seguimos al fallback */
      }
    }
    // Siempre tambien mandamos un mensaje al SW activo para drenar en el
    // foreground (Safari no soporta sync y Chrome puede tardar).
    const sw = navigator.serviceWorker.controller || reg.active;
    sw?.postMessage({ type: 'petstyle:flush-queue' });
  } catch {
    /* sin SW todavia; se drenara en el proximo arranque */
  }
}

/**
 * Suscribe un callback a los mensajes del SW de la cola offline.
 * Devuelve una funcion para desuscribir.
 */
export function onQueueMessage(cb: (msg: QueueMessage) => void): () => void {
  if (!('serviceWorker' in navigator)) return () => {};
  const listener = (event: MessageEvent) => {
    const data = event.data as QueueMessage | undefined;
    if (!data || typeof data !== 'object' || !('type' in data)) return;
    if (!String(data.type).startsWith('petstyle:')) return;
    cb(data);
  };
  navigator.serviceWorker.addEventListener('message', listener);
  return () => navigator.serviceWorker.removeEventListener('message', listener);
}

type ClientEmitter = (msg: QueueMessage) => void;
const clientEmitters = new Set<ClientEmitter>();

/**
 * Bus ligero para notificar desde el cliente (enqueueFromClient,
 * fallback de sync en foreground) a OfflineSyncManager. Los mensajes
 * del SW llegan por postMessage y no se mezclan con esto.
 */
export function emitQueueMessage(msg: QueueMessage): void {
  clientEmitters.forEach((cb) => {
    try {
      cb(msg);
    } catch {
      /* ignorar errores de suscriptores */
    }
  });
}

export function subscribeQueueMessages(cb: ClientEmitter): () => void {
  clientEmitters.add(cb);
  return () => clientEmitters.delete(cb);
}

async function removePending(id: number): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    tx.objectStore(QUEUE_STORE).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Drena la cola desde el cliente. Solo se usa como fallback cuando el
 * SW no esta registrado (entorno dev, deploy donde /sw.js aun no vive
 * en el scope correcto). Cuando el SW esta activo, el drenado lo hace
 * el por Background Sync o via message, que es mas robusto porque
 * sobrevive al cierre de la pestana.
 */
/**
 * Refresca el header `Authorization` con el token actual del
 * localStorage justo antes de reenviar. Si la entry se encolo con un
 * token caducado, igual intentamos con el vigente; si tampoco hay token
 * vigente (el usuario cerro sesion), dejamos el header original —
 * probablemente el backend respondera 401 y nosotros lo trataremos
 * como transitorio (no se descarta, se reintenta despues).
 */
function withFreshAuth(entry: QueueEntry): Record<string, string> {
  const headers = { ...entry.headers };
  const token = (() => {
    try {
      return localStorage.getItem('petstyle.token');
    } catch {
      return null;
    }
  })();
  const isPublic = /\/api\/public\//i.test(entry.url);
  if (!isPublic && token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function clientDrainQueue(): Promise<{ flushed: number; failed: number }> {
  const entries = await listPending();
  if (!entries.length) return { flushed: 0, failed: 0 };
  let flushed = 0;
  let failed = 0;
  for (const entry of entries) {
    // Si en mitad del drain el navegador perdio la red, cortamos: las
    // entries restantes se reintentaran en el proximo `online`/`focus`.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) break;

    // Timeout por entry: si el POST se cuelga (proxy, red flakey), no
    // bloqueamos el drain entero esperando indefinido.
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 10000);
    try {
      const res = await fetch(entry.url, {
        method: entry.method,
        headers: withFreshAuth(entry),
        body: entry.body,
        signal: ctrl.signal,
      });
      window.clearTimeout(timer);
      if (res.ok) {
        await removePending(entry.id);
        flushed++;
        emitQueueMessage({
          type: 'petstyle:queued-reservation-synced',
          id: entry.id,
          createdAt: entry.createdAt,
        });
      } else if (res.status === 401) {
        // Token caducado o sesion invalida. No descartamos: reintentaremos
        // cuando el usuario vuelva a iniciar sesion y recupere el foco.
        failed++;
      } else if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
        // Validacion/conflicto del backend; no tiene sentido reintentar.
        await removePending(entry.id);
        failed++;
        emitQueueMessage({
          type: 'petstyle:queued-reservation-rejected',
          id: entry.id,
          status: res.status,
        });
      } else {
        failed++;
      }
    } catch {
      window.clearTimeout(timer);
      failed++;
    }
  }
  return { flushed, failed };
}
