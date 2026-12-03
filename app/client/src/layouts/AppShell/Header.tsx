import {
  AppBar,
  Avatar,
  Badge,
  Divider,
  IconButton,
  InputAdornment,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getSearchPlaceholder } from './searchContext';
import { useAuth } from '@/auth/AuthContext';
import { palette } from '@/theme';

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Administrador',
  ESTILISTA_LIDER: 'Estilista líder',
  ESTILISTA: 'Estilista',
  RECEPCION: 'Recepción',
};

export function Header() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const initials = (user?.name ?? 'Usuario')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar sx={{ gap: 2, minHeight: 72, backgroundColor: palette.white }}>
        <TextField
          fullWidth
          size="small"
          placeholder={getSearchPlaceholder(pathname)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" sx={{ color: palette.inkMuted }} />
              </InputAdornment>
            ),
          }}
          sx={{
            maxWidth: 480,
            '& .MuiOutlinedInput-root': { bgcolor: palette.sidebarBg },
          }}
        />

        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ ml: 'auto' }}>
          <IconButton
            sx={{
              bgcolor: palette.sidebarBg,
              borderRadius: 2,
              '&:hover': { bgcolor: palette.surfaceContainer },
            }}
          >
            <Badge badgeContent={3} color="primary">
              <NotificationsRoundedIcon fontSize="small" />
            </Badge>
          </IconButton>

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
        </Stack>
      </Toolbar>
    </AppBar>
  );
}
