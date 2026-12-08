import { useState } from 'react';
import { Button } from '@mui/material';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import IosShareRoundedIcon from '@mui/icons-material/IosShareRounded';
import { palette } from '@/theme';
import { useInstallPrompt } from './useInstallPrompt';
import { IosInstallDialog } from './IosInstallDialog';

type Variant = 'landing' | 'panel';

type Props = {
  variant?: Variant;
};

/**
 * Boton para instalar la PWA. En Chrome/Edge/Android dispara el prompt
 * nativo; en iOS (que no expone beforeinstallprompt) abre un dialogo
 * con las instrucciones manuales (compartir -> agregar a inicio). Se
 * autodesmonta solo cuando la app ya esta instalada.
 */
export function InstallAppButton({ variant = 'panel' }: Props) {
  const { canPrompt, needsIosInstructions, prompt } = useInstallPrompt();
  const [iosOpen, setIosOpen] = useState(false);

  if (!canPrompt && !needsIosInstructions) return null;

  const handleClick = () => {
    if (canPrompt) {
      void prompt();
      return;
    }
    setIosOpen(true);
  };

  const common = {
    startIcon: canPrompt ? (
      <DownloadRoundedIcon sx={{ fontSize: 18 }} />
    ) : (
      <IosShareRoundedIcon sx={{ fontSize: 18 }} />
    ),
    onClick: handleClick,
  };

  const label = canPrompt ? 'Instalar app' : 'Instalar en iPhone';
  const shortLabel = canPrompt ? 'Instalar' : 'Instalar iOS';

  const button =
    variant === 'landing' ? (
      <Button
        size="small"
        {...common}
        sx={{
          color: palette.inkMuted,
          fontWeight: 600,
          fontSize: 13,
          border: `1px solid ${palette.sidebarBorder}`,
          bgcolor: palette.white,
          '&:hover': { bgcolor: palette.surface },
        }}
      >
        {label}
      </Button>
    ) : (
      <Button
        size="small"
        {...common}
        sx={{
          color: palette.primary,
          fontWeight: 700,
          bgcolor: palette.primaryContainer,
          '&:hover': { bgcolor: palette.pinkContainer },
        }}
      >
        {shortLabel}
      </Button>
    );

  return (
    <>
      {button}
      <IosInstallDialog open={iosOpen} onClose={() => setIosOpen(false)} />
    </>
  );
}
