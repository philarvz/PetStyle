import { Box, Stack, Typography } from '@mui/material';
import ContentCutRoundedIcon from '@mui/icons-material/ContentCutRounded';
import PetsRoundedIcon from '@mui/icons-material/PetsRounded';
import SpaRoundedIcon from '@mui/icons-material/SpaRounded';
import type { ReactNode } from 'react';
import { palette } from '@/theme';

type Props = {
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export function AuthShell({ title, subtitle, children }: Props) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' },
        bgcolor: palette.surface,
      }}
    >
      <Box
        sx={{
          position: 'relative',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          px: { md: 6, lg: 8 },
          py: 6,
          color: palette.ink,
          background: `linear-gradient(135deg, ${palette.primaryContainer} 0%, ${palette.pinkContainer} 55%, ${palette.secondaryContainer} 100%)`,
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: -120,
            right: -80,
            width: 320,
            height: 320,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${palette.white} 0%, transparent 70%)`,
            opacity: 0.45,
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: -140,
            left: -60,
            width: 300,
            height: 300,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${palette.lavenderContainer} 0%, transparent 70%)`,
            opacity: 0.7,
          }}
        />

        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ position: 'relative' }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 999,
              bgcolor: palette.white,
              color: palette.primary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 10px rgba(52,48,71,0.08)',
            }}
          >
            <ContentCutRoundedIcon />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1 }}>
              PetStyle
            </Typography>
            <Typography variant="caption" sx={{ color: palette.inkMuted }}>
              Pet Universe · Centro de estética
            </Typography>
          </Box>
        </Stack>

        <Stack spacing={3} sx={{ position: 'relative', maxWidth: 460 }}>
          <Typography variant="h3" sx={{ fontWeight: 400, lineHeight: 1.1 }}>
            Un panel pensado para quienes aman consentir mascotas.
          </Typography>
          <Typography variant="body1" sx={{ color: palette.inkMuted, maxWidth: 420 }}>
            Agenda citas, sigue cada etapa del servicio y avisa al tutor cuando su mejor amigo esté listo.
          </Typography>
          <Stack direction="row" spacing={2} sx={{ pt: 1 }}>
            <FeatureBubble icon={<PetsRoundedIcon />} label="Clientes & mascotas" />
            <FeatureBubble icon={<SpaRoundedIcon />} label="Servicios y paquetes" />
            <FeatureBubble icon={<ContentCutRoundedIcon />} label="Seguimiento en vivo" />
          </Stack>
        </Stack>

        <Typography variant="caption" sx={{ color: palette.inkMuted, position: 'relative' }}>
          © {new Date().getFullYear()} PetStyle · hecho con cariño para Valentina y su equipo.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 3, md: 6 },
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 420 }}>
          <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 999,
                bgcolor: palette.primaryContainer,
                color: palette.primary,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ContentCutRoundedIcon />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              PetStyle
            </Typography>
          </Box>

          <Typography variant="h4" sx={{ fontWeight: 400, mb: 1 }}>
            {title}
          </Typography>
          {subtitle ? (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
              {subtitle}
            </Typography>
          ) : (
            <Box sx={{ mb: 4 }} />
          )}

          {children}
        </Box>
      </Box>
    </Box>
  );
}

function FeatureBubble({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <Stack alignItems="center" spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: 999,
          bgcolor: palette.white,
          color: palette.ink,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 6px rgba(52,48,71,0.06)',
        }}
      >
        {icon}
      </Box>
      <Typography
        variant="caption"
        sx={{ color: palette.ink, textAlign: 'center', fontWeight: 600 }}
      >
        {label}
      </Typography>
    </Stack>
  );
}
