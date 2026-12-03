import {
  Avatar,
  Badge,
  Box,
  LinearProgress,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import ContentCutRoundedIcon from '@mui/icons-material/ContentCutRounded';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import EventRoundedIcon from '@mui/icons-material/EventRounded';
import SpaRoundedIcon from '@mui/icons-material/SpaRounded';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import TimelineRoundedIcon from '@mui/icons-material/TimelineRounded';
import PeopleRoundedIcon from '@mui/icons-material/PeopleRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import { NavLink, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { palette } from '@/theme';
import { REALTIME_POLL_INTERVAL_MS } from '@/api/queryClient';
import { getPendingCount } from '@/features/reservations/api';
import { useAuth } from '@/auth/AuthContext';

type Item = {
  to: string;
  label: string;
  icon: React.ReactNode;
  badgeKey?: 'reservations-pending';
  roles?: string[];
};

const items: Item[] = [
  { to: '/', label: 'Resumen del día', icon: <DashboardRoundedIcon /> },
  {
    to: '/reservaciones',
    label: 'Reservaciones',
    icon: <EventRoundedIcon />,
    badgeKey: 'reservations-pending',
  },
  { to: '/servicios', label: 'Servicios', icon: <SpaRoundedIcon /> },
  { to: '/paquetes', label: 'Paquetes', icon: <Inventory2RoundedIcon /> },
  { to: '/seguimiento', label: 'Seguimiento', icon: <TimelineRoundedIcon /> },
  { to: '/clientes', label: 'Clientes', icon: <PeopleRoundedIcon /> },
  { to: '/auditoria', label: 'Auditoría', icon: <HistoryRoundedIcon />, roles: ['ADMIN'] },
];

export function Sidebar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const visibleItems = items.filter(
    (i) => !i.roles || (user && i.roles.includes(user.role)),
  );

  const pendingQuery = useQuery({
    queryKey: ['reservations', 'pending-count'],
    queryFn: getPendingCount,
    refetchInterval: REALTIME_POLL_INTERVAL_MS,
  });

  return (
    <Box
      component="nav"
      sx={{
        width: 260,
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: palette.sidebarBg,
        borderRight: `1px solid ${palette.sidebarBorder}`,
      }}
    >
      {/* Brand */}
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ p: 2.5 }}>
        <Avatar sx={{ bgcolor: palette.primary, color: palette.ink }}>
          <ContentCutRoundedIcon fontSize="small" />
        </Avatar>
        <Box>
          <Typography variant="h6" sx={{ lineHeight: 1 }}>
            PetStyle
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Pet Universe
          </Typography>
        </Box>
      </Stack>

      {/* Nav */}
      <List sx={{ py: 1 }}>
        {visibleItems.map((item) => {
          const active =
            item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
          const badgeValue =
            item.badgeKey === 'reservations-pending' ? pendingQuery.data ?? 0 : 0;
          return (
            <ListItemButton
              key={item.to}
              component={NavLink}
              to={item.to}
              selected={active}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
              {badgeValue > 0 ? (
                <Badge
                  badgeContent={badgeValue}
                  sx={{
                    '& .MuiBadge-badge': {
                      bgcolor: palette.secondary,
                      color: palette.ink,
                      fontWeight: 700,
                    },
                  }}
                />
              ) : null}
            </ListItemButton>
          );
        })}
      </List>

      <Box sx={{ mt: 'auto', p: 2.5 }}>
        <Typography variant="caption" color="text.secondary">
          3 Estaciones activas
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Próximo espacio hoy 15:30 h
        </Typography>
        <LinearProgress
          variant="determinate"
          value={68}
          sx={{
            mt: 1,
            height: 8,
            borderRadius: 999,
            bgcolor: palette.primaryContainer,
            '& .MuiLinearProgress-bar': { bgcolor: palette.primary },
          }}
        />
      </Box>
    </Box>
  );
}
