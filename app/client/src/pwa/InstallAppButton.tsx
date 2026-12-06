import { Button } from '@mui/material';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import { palette } from '@/theme';
import { useInstallPrompt } from './useInstallPrompt';

type Variant = 'landing' | 'panel';

type Props = {
  variant?: Variant;
};

/**
 * Boton discreto para instalar la PWA. Se autodesmonta cuando el
 * navegador no soporta el prompt o la app ya esta instalada.
 */
export function InstallAppButton({ variant = 'panel' }: Props) {
  const { canPrompt, prompt } = useInstallPrompt();
  if (!canPrompt) return null;

  const common = {
    startIcon: <DownloadRoundedIcon sx={{ fontSize: 18 }} />,
    onClick: () => void prompt(),
  };

  if (variant === 'landing') {
    return (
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
        Instalar app
      </Button>
    );
  }

  return (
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
      Instalar
    </Button>
  );
}
