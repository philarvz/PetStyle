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
  /**
   * UUID generado por el cliente al encolar. Se envia como
   * `X-Idempotency-Key` en el POST; si el backend lo reconoce (porque ya
   * vio ese key antes), responde idempotentemente en vez de crear un
   * duplicado. Nos protege del escenario donde el SW y el cliente
   * drenen la misma entry simultaneamente.
   */
  idempotencyKey?: string;
  /**
   * Timestamp (ms) hasta el que la entry esta "lockeada" por un drainer.
   * Mientras `drainingUntil > Date.now()`, otros drainers la saltan. El
   * TTL lo fijamos en 30s: si el drainer actual murio sin limpiar, la
   * entry se recupera despues de ese tiempo.
   */
  drainingUntil?: number | null;
};

function randomUuid(): string {
  // Usa crypto.randomUUID si existe (todos los navegadores actuales); si
  // no, cae a un fallback basado en Math.random. No es cripto-seguro pero
  // suficiente para idempotencia.
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    /* no crypto */
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;
}

const DRAIN_LOCK_TTL_MS = 30_000;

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
): Promise<{ id: number; createdAt: number; idempotencyKey: string }> {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB no disponible');
  }
  const db = await openDb();
  const idempotencyKey = randomUuid();
  // Inyectamos el idempotency key como header para que el drainer siempre
  // lo mande al backend aunque lea solo `headers`. Si el backend lo
  // ignora, no hay efecto (solo un header extra).
  const fullHeaders = { ...headers, 'X-Idempotency-Key': idempotencyKey };
  const entry = {
    url,
    method: 'POST',
    headers: fullHeaders,
    body: typeof body === 'string' ? body : JSON.stringify(body),
    createdAt: Date.now(),
    attempts: 0,
    idempotencyKey,
    drainingUntil: null as number | null,
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(QUEUE_STORE);
    const req = store.add(entry);
    req.onsuccess = () => {
      resolve({ id: req.result as number, createdAt: entry.createdAt, idempotencyKey });
    };
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

/**
 * Intenta tomar el lock de drenado de una entry. Devuelve `true` si
 * logramos marcarla como "en proceso" (y el caller debe drenarla); `false`
 * si otro drainer ya la tenia (y debemos saltarla).
 *
 * El lock es una sola transaccion readwrite: leer -> decidir -> escribir.
 * Dos drainers concurrentes no pueden ambos ganar porque IndexedDB
 * serializa las transacciones readwrite sobre el mismo store.
 */
export async function tryAcquireDrainLock(entryId: number): Promise<boolean> {
  if (typeof indexedDB === 'undefined') return false;
  const db = await openDb();
  return new Promise((resolve) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(QUEUE_STORE);
    const getReq = store.get(entryId);
    getReq.onsuccess = () => {
      const row = getReq.result as QueueEntry | undefined;
      if (!row) {
        resolve(false);
        return;
      }
      const now = Date.now();
      if (row.drainingUntil && row.drainingUntil > now) {
        resolve(false);
        return;
      }
      row.drainingUntil = now + DRAIN_LOCK_TTL_MS;
      store.put(row);
    };
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => resolve(false);
  });
}

/** Libera el lock de una entry (si el drenado fallo pero no queremos descartarla). */
export async function releaseDrainLock(entryId: number): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(QUEUE_STORE, 'readwrite');
      const store = tx.objectStore(QUEUE_STORE);
      const getReq = store.get(entryId);
      getReq.onsuccess = () => {
        const row = getReq.result as QueueEntry | undefined;
        if (!row) return;
        row.drainingUntil = null;
        store.put(row);
      };
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => resolve();
    });
  } catch {
    /* ignorar */
  }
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

// Guard de modulo: solo UN drenado en vuelo a la vez dentro de este
// contexto JS. Combinado con `drainingUntil` en IndexedDB evita que el
// Background Sync del SW y el drenado foreground ataquen la misma entry.
let inflightClientDrain: Promise<{ flushed: number; failed: number }> | null = null;

export async function clientDrainQueue(): Promise<{ flushed: number; failed: number }> {
  if (inflightClientDrain) return inflightClientDrain;
  inflightClientDrain = doClientDrain().finally(() => {
    inflightClientDrain = null;
  });
  return inflightClientDrain;
}

async function doClientDrain(): Promise<{ flushed: number; failed: number }> {
  const entries = await listPending();
  if (!entries.length) return { flushed: 0, failed: 0 };
  let flushed = 0;
  let failed = 0;
  for (const entry of entries) {
    // Si en mitad del drain el navegador perdio la red, cortamos: las
    // entries restantes se reintentaran en el proximo `online`/`focus`.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) break;

    // Lock por entry: si otro drainer (SW, otro tab, Background Sync) ya
    // la agarro, saltamos. Evita el double-POST que generaba duplicados.
    const acquired = await tryAcquireDrainLock(entry.id);
    if (!acquired) continue;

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
        await releaseDrainLock(entry.id);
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
        await releaseDrainLock(entry.id);
        failed++;
      }
    } catch {
      window.clearTimeout(timer);
      await releaseDrainLock(entry.id);
      failed++;
    }
  }
  return { flushed, failed };
}
