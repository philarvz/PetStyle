import { Card, CardContent, Chip, Divider, Stack, Typography } from '@mui/material';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import { palette } from '@/theme';
import { PACKAGE_LABEL_LABEL } from '@/i18n/es';
import type { PopularPackageRow, PackageLabel } from '../types';

type Props = {
  packages: PopularPackageRow[];
};

const LABEL_BG: Record<PackageLabel, string> = {
  ESENCIAL: palette.tertiaryContainer,
  POPULAR: palette.primaryContainer,
  DOBLE_CAPA: palette.secondaryContainer,
  PREMIUM: palette.lavenderContainer,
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
          <Typography variant="h6">Paquetes más vendidos</Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
          Última semana
        </Typography>

        {packages.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Aún no hay ventas de paquetes esta semana.
          </Typography>
        ) : (
          <Stack divider={<Divider flexItem />} spacing={1.5}>
            {packages.map((p, idx) => {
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
                      {p.label ? (
                        <Chip
                          size="small"
                          label={PACKAGE_LABEL_LABEL[p.label]}
                          sx={{
                            mt: 0.5,
                            alignSelf: 'flex-start',
                            backgroundColor: LABEL_BG[p.label],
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
