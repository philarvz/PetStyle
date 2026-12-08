import type { ReactNode } from 'react';
import {
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  Button,
  Stack,
  Typography,
} from '@mui/material';
import IosShareRoundedIcon from '@mui/icons-material/IosShareRounded';
import AddBoxOutlinedIcon from '@mui/icons-material/AddBoxOutlined';
import PhoneIphoneRoundedIcon from '@mui/icons-material/PhoneIphoneRounded';
import { palette } from '@/theme';

type Props = {
  open: boolean;
  onClose: () => void;
};

/**
 * Instrucciones de instalacion para iOS/iPadOS. Safari no expone el
 * evento `beforeinstallprompt`, asi que el usuario debe agregar el
 * acceso directo desde el menu Compartir. Si abren el icono y les
 * aparece un 404 significa que lo instalaron mientras estaban en una
 * ruta protegida sin SW activo todavia; les recordamos abrir desde /
 * (pantalla de inicio de la landing) para que la PWA quede con el
 * start_url correcto.
 */
export function IosInstallDialog({ open, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogContent sx={{ pt: 3.5 }}>
        <Stack alignItems="center" spacing={2}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 999,
              bgcolor: palette.primaryContainer,
              color: palette.primary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PhoneIphoneRoundedIcon fontSize="large" />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, textAlign: 'center' }}>
            Instala PetStyle en tu iPhone
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
            Safari no muestra un boton nativo. Sigue estos pasos:
          </Typography>
        </Stack>

        <Stack spacing={2} sx={{ mt: 3 }}>
          <Step
            number={1}
            icon={<IosShareRoundedIcon sx={{ color: palette.primary }} />}
            title="Abre el menu Compartir"
            description="Toca el icono de compartir en la barra inferior de Safari."
          />
          <Step
            number={2}
            icon={<AddBoxOutlinedIcon sx={{ color: palette.primary }} />}
            title="Agregar a inicio"
            description='Baja un poco y elige "Agregar a inicio" (Add to Home Screen).'
          />
          <Step
            number={3}
            icon={<PhoneIphoneRoundedIcon sx={{ color: palette.primary }} />}
            title="Abre PetStyle desde el icono"
            description="Para evitar un 404 al abrirla, haz este paso desde la pantalla principal (/) y no desde una ruta interna."
          />
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3, justifyContent: 'center' }}>
        <Button onClick={onClose} variant="contained" fullWidth sx={{ py: 1.25, fontWeight: 700 }}>
          Entendido
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function Step({
  number,
  icon,
  title,
  description,
}: {
  number: number;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Stack direction="row" spacing={2} alignItems="flex-start">
      <Box
        sx={{
          flexShrink: 0,
          width: 32,
          height: 32,
          borderRadius: 999,
          bgcolor: palette.pinkContainer,
          color: palette.primary,
          fontWeight: 800,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 14,
        }}
      >
        {number}
      </Box>
      <Box sx={{ flex: 1 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          {icon}
          <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {description}
        </Typography>
      </Box>
    </Stack>
  );
}
