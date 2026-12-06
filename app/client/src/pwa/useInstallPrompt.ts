import { useEffect, useState } from 'react';

// Tipos no incluidos en lib.dom.d.ts estandar (evento Chromium).
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

/**
 * Atrapa el evento `beforeinstallprompt` (Chrome/Edge/Android) y
 * expone un prompt que el usuario puede disparar desde un boton. En
 * iOS el prompt no existe; ahi devolvemos `canPrompt=false` y la UI
 * debe mostrar instrucciones manuales (compartir -> agregar a inicio).
 *
 * Tambien detecta si la app ya esta instalada (`display-mode:
 * standalone`) para no insistir con el boton.
 */
export function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => isStandalone());

  useEffect(() => {
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const prompt = async () => {
    if (!promptEvent) return 'unavailable' as const;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    setPromptEvent(null);
    return choice.outcome;
  };

  return {
    canPrompt: !!promptEvent && !installed,
    installed,
    prompt,
  };
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mql = window.matchMedia?.('(display-mode: standalone)');
  if (mql?.matches) return true;
  // iOS: window.navigator.standalone
  return (window.navigator as unknown as { standalone?: boolean }).standalone === true;
}
