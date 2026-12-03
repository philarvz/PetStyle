import {
  Avatar,
  Badge,
  Box,
  Button,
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
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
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

const SIDEBAR_WIDTH = 272;

export function Sidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const visibleItems = items.filter(
    (i) => !i.roles || (user && i.roles.includes(user.role)),
  );

  const pendingQuery = useQuery({
    queryKey: ['reservations', 'pending-count'],
    queryFn: getPendingCount,
    refetchInterval: REALTIME_POLL_INTERVAL_MS,
  });
  const pending = pendingQuery.data ?? 0;

  return (
    <Box
      component="nav"
      sx={{
        width: SIDEBAR_WIDTH,
        flexShrink: 0,
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: palette.sidebarBg,
        borderRight: `1px solid ${palette.sidebarBorder}`,
      }}
    >
      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        sx={{
          px: 2.5,
          py: 2.5,
          background: `linear-gradient(135deg, ${palette.primaryContainer} 0%, ${palette.secondaryContainer} 100%)`,
          borderBottom: `1px solid ${palette.sidebarBorder}`,
        }}
      >
        <Avatar
          sx={{
            bgcolor: palette.white,
            color: palette.primary,
            width: 44,
            height: 44,
            boxShadow: '0 2px 6px rgba(52, 48, 71, 0.08)',
          }}
        >
          <ContentCutRoundedIcon />
        </Avatar>
        <Box>
          <Typography variant="h6" sx={{ lineHeight: 1.1, fontWeight: 700 }}>
            PetStyle
          </Typography>
          <Typography variant="caption" sx={{ color: palette.inkMuted, fontWeight: 500 }}>
            Estética &amp; spa de Pet Universe
          </Typography>
        </Box>
      </Stack>

      <Typography
        variant="caption"
        sx={{
          px: 3,
          pt: 2,
          pb: 0.5,
          color: palette.inkMuted,
          fontWeight: 700,
          letterSpacing: 0.8,
        }}
      >
        MENÚ
      </Typography>

      <List sx={{ py: 1, px: 0 }}>
        {visibleItems.map((item) => {
          const active =
            item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
          const badgeValue =
            item.badgeKey === 'reservations-pending' ? pending : 0;
          return (
            <ListItemButton
              key={item.to}
              component={NavLink}
              to={item.to}
              selected={active}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontWeight: active ? 700 : 500 }}
              />
              {badgeValue > 0 ? (
                <Badge
                  badgeContent={badgeValue}
                  sx={{
                    mr: 1,
                    '& .MuiBadge-badge': {
                      position: 'static',
                      transform: 'none',
                      bgcolor: active ? palette.white : palette.secondary,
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

      <Box sx={{ mt: 'auto', p: 2 }}>
        <Box
          sx={{
            p: 2,
            borderRadius: 3,
            backgroundColor: palette.white,
            border: `1px solid ${palette.sidebarBorder}`,
          }}
        >
          <Typography
            variant="caption"
            sx={{ color: palette.inkMuted, fontWeight: 700, letterSpacing: 0.6 }}
          >
            HOY
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 700, mt: 0.5, lineHeight: 1.2 }}>
            {pending} citas por confirmar
          </Typography>
          <Button
            fullWidth
            size="small"
            variant="contained"
            color="primary"
            endIcon={<ArrowForwardRoundedIcon />}
            onClick={() => navigate('/reservaciones')}
            sx={{ mt: 1.5 }}
          >
            Revisar
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
