import { Card, CardContent, Chip, Divider, Stack, Typography } from '@mui/material';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import { palette } from '@/theme';
import type { PopularPackageRow, PackageLabel } from '../types';

type Props = {
  packages: PopularPackageRow[];
};

const LABEL_STYLES: Record<PackageLabel, { text: string; bg: string }> = {
  ESENCIAL: { text: 'Esencial', bg: palette.tertiaryContainer },
  POPULAR: { text: 'Popular', bg: palette.primaryContainer },
  DOBLE_CAPA: { text: 'Doble capa', bg: palette.secondaryContainer },
  PREMIUM: { text: 'Premium', bg: palette.lavenderContainer },
};

function formatMoney(cents: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(Math.round(cents / 100));
}

export function PopularPackages({ packages }: Props) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
          <LocalFireDepartmentRoundedIcon sx={{ color: palette.primary }} />
          <Typography variant="h6">Paquetes mas vendidos</Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
          Ultima semana
        </Typography>

        {packages.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Aun no hay ventas de paquetes esta semana.
          </Typography>
        ) : (
          <Stack divider={<Divider flexItem />} spacing={1.5}>
            {packages.map((p, idx) => {
              const style = p.label ? LABEL_STYLES[p.label] : null;
              return (
                <Stack
                  key={p.packageId}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  spacing={2}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Typography
                      variant="h6"
                      sx={{ color: palette.inkMuted, minWidth: 24, textAlign: 'center' }}
                    >
                      {idx + 1}
                    </Typography>
                    <Stack>
                      <Typography variant="body1" sx={{ fontWeight: 600 }}>
                        {p.name}
                      </Typography>
                      {style ? (
                        <Chip
                          size="small"
                          label={style.text}
                          sx={{
                            mt: 0.5,
                            alignSelf: 'flex-start',
                            backgroundColor: style.bg,
                            color: palette.ink,
                            fontWeight: 600,
                          }}
                        />
                      ) : null}
                    </Stack>
                  </Stack>
                  <Stack alignItems="flex-end">
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {p.reservationCount} ventas
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatMoney(p.revenueCents)}
                    </Typography>
                  </Stack>
                </Stack>
              );
            })}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
