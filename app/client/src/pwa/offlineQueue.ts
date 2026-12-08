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
