import {
  AppBar,
  Avatar,
  Badge,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getSearchPlaceholder } from './searchContext';
import { useAuth } from '@/auth/AuthContext';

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
    <AppBar position="sticky">
      <Toolbar sx={{ gap: 2 }}>
        <TextField
          fullWidth
          size="small"
          placeholder={getSearchPlaceholder(pathname)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
          sx={{ maxWidth: 480 }}
        />

        <Stack direction="row" spacing={1} alignItems="center" sx={{ ml: 'auto' }}>
          <IconButton>
            <Badge badgeContent={3} color="primary">
              <NotificationsRoundedIcon />
            </Badge>
          </IconButton>

          <Stack
            direction="row"
            spacing={1.25}
            alignItems="center"
            onClick={(e) => setAnchor(e.currentTarget)}
            sx={{ cursor: 'pointer', px: 1 }}
          >
            <Avatar sx={{ width: 36, height: 36, bgcolor: '#A78BFA', color: '#fff' }}>
              {initials}
            </Avatar>
            <Stack sx={{ display: { xs: 'none', sm: 'block' } }}>
              <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1 }}>
                {user?.name ?? 'Valentina Ruiz'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {user?.role ?? 'Estilista Líder'}
              </Typography>
            </Stack>
          </Stack>

          <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
            <MenuItem
              onClick={() => {
                setAnchor(null);
                navigate('/perfil');
              }}
            >
              Perfil
            </MenuItem>
            <MenuItem
              onClick={() => {
                setAnchor(null);
                logout();
                navigate('/login');
              }}
            >
              Cerrar sesión
            </MenuItem>
          </Menu>
        </Stack>
      </Toolbar>
    </AppBar>
  );
}
