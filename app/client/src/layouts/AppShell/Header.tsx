import {
  AppBar,
  Avatar,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { palette } from '@/theme';
import { InstallAppButton } from '@/pwa/InstallAppButton';

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Administrador',
  ESTILISTA_LIDER: 'Estilista líder',
  ESTILISTA: 'Estilista',
  RECEPCION: 'Recepción',
};

const PAGE_TITLE: Record<string, string> = {
  '/': 'Panel del día',
  '/reservaciones': 'Reservaciones',
  '/servicios': 'Servicios',
  '/paquetes': 'Paquetes',
  '/seguimiento': 'Seguimiento',
  '/clientes': 'Directorio de clientes',
  '/empleados': 'Equipo de trabajo',
  '/auditoria': 'Bitácora de actividad',
};

function titleFor(pathname: string): string {
  if (PAGE_TITLE[pathname]) return PAGE_TITLE[pathname];
  const matched = Object.entries(PAGE_TITLE).find(
    ([path]) => path !== '/' && pathname.startsWith(path),
  );
  return matched?.[1] ?? 'PetStyle';
}

type Props = {
  onMenuClick?: () => void;
};

export function Header({ onMenuClick }: Props = {}) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const initials = (user?.name ?? 'Usuario')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar
        sx={{
          gap: { xs: 1, md: 2 },
          minHeight: { xs: 60, md: 72 },
          px: { xs: 1.5, md: 3 },
          backgroundColor: palette.white,
        }}
      >
        {!isDesktop ? (
          <IconButton
            onClick={onMenuClick}
            aria-label="Abrir menú"
            edge="start"
            sx={{
              bgcolor: palette.sidebarBg,
              borderRadius: 2,
              '&:hover': { bgcolor: palette.surfaceContainer },
            }}
          >
            <MenuRoundedIcon />
          </IconButton>
        ) : null}
        <Stack sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            variant="caption"
            sx={{
              color: palette.inkMuted,
              letterSpacing: 0.6,
              fontWeight: 700,
              display: { xs: 'none', sm: 'block' },
            }}
          >
            PETSTYLE
          </Typography>
          <Typography
            sx={{
              fontWeight: 700,
              lineHeight: 1.1,
              fontSize: { xs: 16, md: 20 },
            }}
            noWrap
          >
            {titleFor(pathname)}
          </Typography>
        </Stack>

        <InstallAppButton variant="panel" />

        <Stack
          direction="row"
          spacing={1.25}
          alignItems="center"
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{
            cursor: 'pointer',
            px: 1.25,
            py: 0.75,
            borderRadius: 999,
            transition: 'background-color 150ms ease',
            '&:hover': { bgcolor: palette.sidebarBg },
          }}
        >
          <Avatar
            sx={{
              width: 36,
              height: 36,
              bgcolor: palette.lavender,
              color: palette.white,
              fontWeight: 700,
            }}
          >
            {initials}
          </Avatar>
          <Stack sx={{ display: { xs: 'none', sm: 'block' } }}>
            <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1 }}>
              {user?.name ?? 'Usuario'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {user?.role ? ROLE_LABEL[user.role] ?? user.role : ''}
            </Typography>
          </Stack>
        </Stack>

        <Menu
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={() => setAnchor(null)}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          PaperProps={{ sx: { minWidth: 200, mt: 1 } }}
        >
          <MenuItem
            onClick={() => {
              setAnchor(null);
              navigate('/perfil');
            }}
          >
            <ListItemIcon>
              <PersonRoundedIcon fontSize="small" />
            </ListItemIcon>
            Perfil
          </MenuItem>
          <Divider />
          <MenuItem
            onClick={() => {
              setAnchor(null);
              logout();
              navigate('/login');
            }}
          >
            <ListItemIcon>
              <LogoutRoundedIcon fontSize="small" />
            </ListItemIcon>
            Cerrar sesión
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
