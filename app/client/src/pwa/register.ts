// Registro del service worker. Lo activamos solo cuando NO estamos en
// el server de desarrollo (import.meta.env.DEV = true en vite dev): el
// hot reload + un SW en medio causa cache stale que termina en pantallas
// en blanco. En produccion si queremos instalabilidad + offline shell.

type Listener = () => void;
const updateListeners = new Set<Listener>();
let waitingSw: ServiceWorker | null = null;

export function onPwaUpdateReady(cb: Listener) {
  updateListeners.add(cb);
  return () => updateListeners.delete(cb);
}

/** Pide al SW en waiting que tome el control; recarga la pagina. */
export function applyPwaUpdate() {
  if (!waitingSw) return;
  waitingSw.postMessage('SKIP_WAITING');
}

export function registerPwa() {
  if (!('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) return;

  // En despliegues bajo subruta (p. ej. /petstyle-test/) el SW vive en
  // `${BASE_URL}sw.js`. Antes usabamos '/sw.js' absoluto y el navegador
  // pedia /sw.js al root del dominio (404), asi que el SW nunca quedaba
  // registrado y toda la PWA se caia.
  const base = import.meta.env.BASE_URL;
  const swUrl = `${base}sw.js`;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(swUrl, { scope: base })
      .then((reg) => {
        if (reg.waiting) {
          // Hay una version nueva ya instalada en espera — en vez de
          // mostrar el toast y esperar al click del usuario, pedimos a esa
          // SW que tome control ya. En deploys con bugs criticos (como el
          // que no cerraba el modal offline), queremos que todo cliente
          // conectado se actualice sin intervencion.
          reg.waiting.postMessage('SKIP_WAITING');
          waitingSw = reg.waiting;
          updateListeners.forEach((cb) => cb());
        }
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              installing.postMessage('SKIP_WAITING');
              waitingSw = installing;
              updateListeners.forEach((cb) => cb());
            }
          });
        });

        // Chequea actualizaciones agresivamente:
        //  - al enfocar la pestana (el usuario regresa a la app)
        //  - cada 10 minutos de uso
        // Asi reducimos la ventana en la que un cliente sigue corriendo
        // JS cacheado de una version vieja despues de un deploy.
        const checkForUpdate = () => {
          reg.update().catch(() => undefined);
        };
        window.addEventListener('focus', checkForUpdate);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') checkForUpdate();
        });
        setInterval(checkForUpdate, 10 * 60 * 1000);
      })
      .catch(() => {
        /* ignoramos: el SW es opcional, la app sigue funcionando */
      });

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  });
}
