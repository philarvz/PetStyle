import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';

type Props = {
  title: string;
  subtitle: string;
  requirementId: string;
  primaryAction?: { label: string; onClick?: () => void };
  secondaryAction?: { label: string; onClick?: () => void };
};

/**
 * Pagina marcador que mantiene el encabezado del documento de requerimientos
 * (RF-GLB-08). Se reemplaza en cada fase por la pantalla real.
 */
export function PlaceholderPage({
  title,
  subtitle,
  requirementId,
  primaryAction,
  secondaryAction,
}: Props) {
  return (
    <Box>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ md: 'flex-end' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4">{title}</Typography>
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          {secondaryAction && (
            <Button variant="outlined" color="primary">
              {secondaryAction.label}
            </Button>
          )}
          {primaryAction && (
            <Button variant="contained" color="primary">
              {primaryAction.label}
            </Button>
          )}
        </Stack>
      </Stack>

      <Card>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="overline" color="text.secondary">
            Placeholder · {requirementId}
          </Typography>
          <Typography variant="body1" sx={{ mt: 1 }}>
            Esta pantalla se implementará en su fase correspondiente del plan de desarrollo. El
            esqueleto ya expone la ruta, el AppShell y el design system; solo falta cablear datos y
            componentes específicos.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
