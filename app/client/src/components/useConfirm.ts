import { useCallback, useState } from 'react';
import type { ConfirmRequest } from './ConfirmDialog';

type OpenConfirm = ConfirmRequest & { onAccept: () => void | Promise<void> };

export function useConfirm() {
  const [state, setState] = useState<OpenConfirm | null>(null);
  const [loading, setLoading] = useState(false);

  const ask = useCallback((req: OpenConfirm) => {
    setState(req);
    setLoading(false);
  }, []);

  const cancel = useCallback(() => {
    if (loading) return;
    setState(null);
  }, [loading]);

  const confirm = useCallback(async () => {
    if (!state) return;
    try {
      setLoading(true);
      await state.onAccept();
      setState(null);
    } finally {
      setLoading(false);
    }
  }, [state]);

  return {
    ask,
    cancel,
    confirm,
    loading,
    request: state,
    open: !!state,
  };
}
