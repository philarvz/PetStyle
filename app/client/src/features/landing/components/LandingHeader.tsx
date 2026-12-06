import { Avatar, Box, Button, Stack, Typography } from '@mui/material';
import ContentCutRoundedIcon from '@mui/icons-material/ContentCutRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { Link as RouterLink } from 'react-router-dom';
import { palette } from '@/theme';
import { InstallAppButton } from '@/pwa/InstallAppButton';

type Props = {
  onCtaClick: () => void;
};

export function LandingHeader({ onCtaClick }: Props) {
  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        bgcolor: `${palette.white}cc`,
        backdropFilter: 'blur(10px)',
        borderBottom: `1px solid ${palette.sidebarBorder}`,
        px: { xs: 2, md: 6 },
        py: 1.5,
      }}
    >
      <Stack direction="row" alignItems="center" spacing={2}>
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ flex: 1 }}>
          <Avatar
            sx={{
              bgcolor: palette.primaryContainer,
              color: palette.primary,
              width: 40,
              height: 40,
            }}
          >
            <ContentCutRoundedIcon />
          </Avatar>
          <Box>
            <Typography sx={{ fontWeight: 700, lineHeight: 1 }}>PetStyle</Typography>
            <Typography variant="caption" color="text.secondary">
              Estética &amp; spa
            </Typography>
          </Box>
        </Stack>

        <Button
          variant="text"
          onClick={onCtaClick}
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
            color: palette.ink,
            fontWeight: 600,
          }}
        >
          Agendar
        </Button>
        <InstallAppButton variant="landing" />
        <Button
          size="small"
          component={RouterLink}
          to="/login"
          startIcon={<LockOutlinedIcon sx={{ fontSize: 16 }} />}
          sx={{
            color: palette.inkMuted,
            fontWeight: 600,
            fontSize: 13,
            border: `1px solid ${palette.sidebarBorder}`,
            bgcolor: palette.white,
            '&:hover': { bgcolor: palette.surface },
          }}
        >
          Panel del equipo
        </Button>
      </Stack>
    </Box>
  );
}
