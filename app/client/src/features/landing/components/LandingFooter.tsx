import { Box, Stack, Typography } from '@mui/material';
import ContentCutRoundedIcon from '@mui/icons-material/ContentCutRounded';
import { palette } from '@/theme';

export function LandingFooter() {
  return (
    <Box
      component="footer"
      sx={{
        px: { xs: 2, md: 6 },
        py: { xs: 4, md: 5 },
        bgcolor: palette.ink,
        color: palette.white,
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        sx={{ maxWidth: 1200, mx: 'auto' }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              bgcolor: palette.primary,
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <ContentCutRoundedIcon fontSize="small" />
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 700 }}>PetStyle</Typography>
            <Typography variant="caption" sx={{ opacity: 0.7 }}>
              Estética y spa para mascotas
            </Typography>
          </Box>
        </Stack>

        <Typography variant="caption" sx={{ opacity: 0.6 }}>
          © {new Date().getFullYear()} PetStyle · Pet Universe
        </Typography>
      </Stack>
    </Box>
  );
}
