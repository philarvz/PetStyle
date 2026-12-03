import { Box, Button, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { palette } from '@/theme';

type Props = {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
};

/**
 * Estado vacio consistente para listas, tableros y datagrids. Usa el
 * token de contenedor del sidebar para que se vea como una "zona en
 * pausa" y no como un error.
 */
export function EmptyState({ icon, title, description, action }: Props) {
  return (
    <Stack
      alignItems="center"
      justifyContent="center"
      spacing={1.5}
      sx={{
        py: 6,
        px: 3,
        textAlign: 'center',
      }}
    >
      {icon ? (
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: 999,
            backgroundColor: palette.sidebarBg,
            color: palette.ink,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </Box>
      ) : null}
      <Typography variant="h6">{title}</Typography>
      {description ? (
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
          {description}
        </Typography>
      ) : null}
      {action ? (
        <Button variant="contained" onClick={action.onClick} sx={{ mt: 1 }}>
          {action.label}
        </Button>
      ) : null}
    </Stack>
  );
}
