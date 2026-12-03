import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import { useEffect, useState } from 'react';
import type { Stylist } from '@/features/reservations/types';
import type { SaveStylistPayload } from '../api';

type Props = {
  open: boolean;
  initial: Stylist | null;
  onClose: () => void;
  onSubmit: (payload: SaveStylistPayload) => Promise<void>;
};

export function StylistFormDialog({ open, initial, onClose, onSubmit }: Props) {
  const [name, setName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setPhotoUrl(initial?.photoUrl ?? '');
    setUserEmail(initial?.userEmail ?? '');
    setSubmitting(false);
  }, [open, initial]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        photoUrl: photoUrl.trim() || null,
        userId: initial?.userId ?? null,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {initial ? 'Editar miembro del equipo' : 'Agregar miembro al equipo'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              label="Nombre"
              fullWidth
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField
              label="URL de foto (opcional)"
              fullWidth
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://..."
            />
            <TextField
              label="Cuenta vinculada"
              fullWidth
              value={userEmail}
              disabled
              helperText="La vinculación de cuentas se gestiona desde la administración de usuarios."
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={submitting || !name.trim()}>
            {submitting ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
