import { Card, CardContent, Stack, Typography } from '@mui/material';
import { palette } from '@/theme';
import { formatMxn } from '@/lib/formatters';
import { StatusChip } from '@/features/services/components/StatusChip';
import type { CatalogService } from '@/features/services/types';

/**
 * Tarjeta compacta para servicios adicionales (RF-PKG-05).
 * Reusa el DTO de catalog_service filtrado por kind=ADDON.
 */
export function AddonCard({ addon }: { addon: CatalogService }) {
  return (
    <Card>
      <CardContent sx={{ p: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="body1" sx={{ fontWeight: 600 }}>
            {addon.name}
          </Typography>
          <StatusChip value={addon.status} />
        </Stack>
        <Typography
          variant="h6"
          sx={{ mt: 1, color: palette.brandMaroon, fontFamily: 'Red Hat Mono, monospace' }}
        >
          {formatMxn(addon.priceCents)}
        </Typography>
      </CardContent>
    </Card>
  );
}
