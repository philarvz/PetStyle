import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import PetsRoundedIcon from '@mui/icons-material/PetsRounded';
import SpaRoundedIcon from '@mui/icons-material/SpaRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import { palette } from '@/theme';

type Props = {
  onBookClick: () => void;
};

export function HeroSection({ onBookClick }: Props) {
  return (
    <Box
      sx={{
        px: { xs: 2, md: 6 },
        py: { xs: 6, md: 10 },
        background: `linear-gradient(135deg, ${palette.primaryContainer} 0%, ${palette.pinkContainer} 50%, ${palette.secondaryContainer} 100%)`,
      }}
    >
      <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={{ xs: 4, md: 8 }}
          alignItems="center"
        >
          <Box sx={{ flex: 1 }}>
            <Chip
              label="✦ Agenda en línea"
              sx={{
                bgcolor: palette.white,
                color: palette.primary,
                fontWeight: 700,
                mb: 2.5,
              }}
            />
            <Typography
              variant="h2"
              sx={{
                fontSize: { xs: 40, md: 56 },
                fontWeight: 400,
                lineHeight: 1.05,
                color: palette.ink,
                mb: 2,
              }}
            >
              Un consentido para
              <Box
                component="span"
                sx={{ display: 'block', color: palette.primary }}
              >
                tu mejor amigo.
              </Box>
            </Typography>
            <Typography
              variant="body1"
              sx={{ color: palette.inkMuted, fontSize: 18, lineHeight: 1.5, mb: 4, maxWidth: 520 }}
            >
              Baño, estética y spa para mascotas en manos de un equipo que las quiere tanto como tú.
              Reserva tu cita en menos de un minuto — con o sin registro.
            </Typography>
            <Stack direction="row" spacing={2} flexWrap="wrap" sx={{ rowGap: 1.5 }}>
              <Button
                variant="contained"
                size="large"
                endIcon={<ArrowForwardRoundedIcon />}
                onClick={onBookClick}
                sx={{ bgcolor: palette.primary, color: palette.white, px: 4, py: 1.5, fontWeight: 700 }}
              >
                Agendar cita
              </Button>
              <Stack direction="row" spacing={2} alignItems="center">
                <HeroStat icon={<PetsRoundedIcon />} label="+1,200 mascotas" />
                <HeroStat icon={<FavoriteRoundedIcon />} label="4.9 ★" />
              </Stack>
            </Stack>
          </Box>

          <Box
            sx={{
              flex: 1,
              aspectRatio: '1',
              maxWidth: 480,
              width: '100%',
              borderRadius: 6,
              background: `radial-gradient(circle at 30% 30%, ${palette.white} 0%, ${palette.secondaryContainer} 70%)`,
              border: `1px solid ${palette.white}`,
              boxShadow: '0 20px 60px rgba(52, 48, 71, 0.12)',
              display: 'grid',
              placeItems: 'center',
              position: 'relative',
            }}
          >
            <Stack spacing={2.5} alignItems="center">
              <Avatar large />
              <Typography variant="h5" sx={{ fontWeight: 700, color: palette.ink }}>
                Spa Royal
              </Typography>
              <Typography variant="body2" sx={{ color: palette.inkMuted, textAlign: 'center', px: 4 }}>
                Baño + corte + aromaterapia · 90 min
              </Typography>
              <Chip
                icon={<SpaRoundedIcon />}
                label="Experiencia premium"
                sx={{ bgcolor: palette.primary, color: palette.white, fontWeight: 700 }}
              />
            </Stack>
          </Box>
        </Stack>
      </Box>
    </Box>
  );
}

function HeroStat({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <Stack direction="row" spacing={0.5} alignItems="center">
      <Box sx={{ color: palette.primary, display: 'inline-flex' }}>{icon}</Box>
      <Typography variant="caption" sx={{ fontWeight: 700, color: palette.ink }}>
        {label}
      </Typography>
    </Stack>
  );
}

function Avatar({ large }: { large?: boolean }) {
  return (
    <Box
      sx={{
        width: large ? 140 : 80,
        height: large ? 140 : 80,
        borderRadius: '50%',
        bgcolor: palette.pinkContainer,
        display: 'grid',
        placeItems: 'center',
        color: palette.primary,
        boxShadow: '0 8px 20px rgba(255, 107, 107, 0.25)',
      }}
    >
      <PetsRoundedIcon sx={{ fontSize: large ? 72 : 44 }} />
    </Box>
  );
}
