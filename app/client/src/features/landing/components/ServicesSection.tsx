import { Box, Chip, CircularProgress, Stack, Typography } from '@mui/material';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import { palette } from '@/theme';
import { formatMxn } from '@/lib/formatters';
import type { PublicService } from '../api';

const CATEGORY_LABEL: Record<PublicService['category'], string> = {
  HIGIENE: 'Higiene',
  ESTILISMO: 'Estilismo',
  MANTO: 'Manto',
  CUIDADO: 'Cuidado',
  SPA: 'Spa',
  BASICO: 'Básico',
};

const CATEGORY_COLOR: Record<PublicService['category'], { bg: string; fg: string }> = {
  HIGIENE: { bg: palette.tertiaryContainer, fg: palette.tertiary },
  ESTILISMO: { bg: palette.primaryContainer, fg: palette.primary },
  MANTO: { bg: palette.lavenderContainer, fg: palette.lavenderOn },
  CUIDADO: { bg: palette.pinkContainer, fg: palette.pink },
  SPA: { bg: palette.pinkContainer, fg: palette.primary },
  BASICO: { bg: palette.secondaryContainer, fg: palette.warning },
};

type Props = {
  services: PublicService[];
  loading?: boolean;
  onPick: (service: PublicService) => void;
};

export function ServicesSection({ services, loading, onPick }: Props) {
  return (
    <Box
      component="section"
      id="servicios"
      sx={{
        px: { xs: 2, md: 6 },
        py: { xs: 6, md: 10 },
        bgcolor: palette.surfaceBright,
      }}
    >
      <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
        <Stack spacing={1} sx={{ mb: 5 }}>
          <Typography variant="overline" sx={{ color: palette.primary, fontWeight: 700 }}>
            Nuestros servicios
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 400, maxWidth: 640 }}>
            Cuidado para cada tipo de mascota.
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 640 }}>
            Desde un baño exprés hasta una experiencia completa de spa. Precios transparentes y tiempos
            estimados para que planees el día.
          </Typography>
        </Stack>

        {loading ? (
          <Stack alignItems="center" sx={{ py: 6 }}>
            <CircularProgress />
          </Stack>
        ) : services.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Pronto publicaremos nuestro catálogo completo. Mientras tanto, agenda tu cita y te
            compartimos las opciones disponibles.
          </Typography>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(3, 1fr)',
              },
              gap: 3,
            }}
          >
            {services.map((s) => (
              <Box
                key={s.id}
                onClick={() => onPick(s)}
                sx={{
                  bgcolor: palette.white,
                  border: `1px solid ${palette.sidebarBorder}`,
                  borderRadius: 4,
                  p: 3,
                  cursor: 'pointer',
                  transition: 'transform 160ms, box-shadow 160ms',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 12px 24px rgba(52, 48, 71, 0.08)',
                    borderColor: palette.primary,
                  },
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
                  <Chip
                    label={CATEGORY_LABEL[s.category]}
                    size="small"
                    sx={{
                      bgcolor: CATEGORY_COLOR[s.category].bg,
                      color: CATEGORY_COLOR[s.category].fg,
                      fontWeight: 700,
                    }}
                  />
                  <Typography variant="h5" sx={{ fontWeight: 700, color: palette.primary }}>
                    {formatMxn(s.priceCents)}
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                  {s.name}
                </Typography>
                {s.description ? (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {s.description}
                  </Typography>
                ) : null}
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <AccessTimeRoundedIcon sx={{ fontSize: 16, color: palette.inkMuted }} />
                  <Typography variant="caption" sx={{ color: palette.inkMuted, fontWeight: 600 }}>
                    {s.durationMin} min
                  </Typography>
                </Stack>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}
