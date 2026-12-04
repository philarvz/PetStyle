import {
  Avatar,
  Badge,
  Box,
  ButtonBase,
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
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import FiberManualRecordRoundedIcon from '@mui/icons-material/FiberManualRecordRounded';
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
  roles: string[];
  section: 'main' | 'admin';
};

const MANAGERS = ['ADMIN', 'ESTILISTA_LIDER'];
const DESK = ['ADMIN', 'ESTILISTA_LIDER', 'RECEPCION'];
const FLOOR = ['ESTILISTA'];

const items: Item[] = [
  {
    to: '/inicio',
    label: 'Resumen del día',
    icon: <DashboardRoundedIcon />,
    roles: ['ADMIN', 'ESTILISTA_LIDER', 'ESTILISTA', 'RECEPCION'],
    section: 'main',
  },
  {
    to: '/reservaciones',
    label: 'Reservaciones',
    icon: <EventRoundedIcon />,
    badgeKey: 'reservations-pending',
    roles: [...DESK, ...FLOOR],
    section: 'main',
  },
  {
    to: '/seguimiento',
    label: 'Seguimiento',
    icon: <TimelineRoundedIcon />,
    roles: [...DESK, ...FLOOR],
    section: 'main',
  },
  {
    to: '/clientes',
    label: 'Clientes',
    icon: <PeopleRoundedIcon />,
    roles: [...DESK, ...FLOOR],
    section: 'main',
  },
  {
    to: '/servicios',
    label: 'Servicios',
    icon: <SpaRoundedIcon />,
    roles: [...MANAGERS, ...FLOOR],
    section: 'main',
  },
  {
    to: '/paquetes',
    label: 'Paquetes',
    icon: <Inventory2RoundedIcon />,
    roles: [...MANAGERS, ...FLOOR],
    section: 'main',
  },
  {
    to: '/empleados',
    label: 'Equipo',
    icon: <BadgeRoundedIcon />,
    roles: ['ADMIN'],
    section: 'admin',
  },
  {
    to: '/auditoria',
    label: 'Auditoría',
    icon: <HistoryRoundedIcon />,
    roles: ['ADMIN'],
    section: 'admin',
  },
];

const SIDEBAR_WIDTH = 272;

type Props = {
  onNavigate?: () => void;
};

export function Sidebar({ onNavigate }: Props = {}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const role = user?.role ?? '';
  const visibleItems = items.filter((i) => i.roles.includes(role));
  const mainItems = visibleItems.filter((i) => i.section === 'main');
  const adminItems = visibleItems.filter((i) => i.section === 'admin');

  const managerOrDesk = DESK.includes(role);

  const pendingQuery = useQuery({
    queryKey: ['reservations', 'pending-count'],
    queryFn: getPendingCount,
    refetchInterval: REALTIME_POLL_INTERVAL_MS,
    enabled: managerOrDesk,
  });
  const pending = pendingQuery.data ?? 0;

  const renderNavItem = (item: Item) => {
    const active = item.to === '/inicio' ? pathname === '/inicio' : pathname.startsWith(item.to);
    const badgeValue = item.badgeKey === 'reservations-pending' ? pending : 0;
    return (
      <ListItemButton
        key={item.to}
        component={NavLink}
        to={item.to}
        selected={active}
        onClick={() => onNavigate?.()}
      >
        <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>{item.icon}</ListItemIcon>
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
  };

  const renderSectionLabel = (label: string) => (
    <Typography
      variant="caption"
      sx={{
        px: 3,
        pt: 2,
        pb: 0.5,
        color: palette.inkMuted,
        fontWeight: 700,
        letterSpacing: 0.8,
        display: 'block',
      }}
    >
      {label}
    </Typography>
  );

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

      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        {renderSectionLabel('MENÚ')}
        <List sx={{ py: 1, px: 0 }}>{mainItems.map(renderNavItem)}</List>

        {adminItems.length > 0 && (
          <>
            {renderSectionLabel('ADMINISTRACIÓN')}
            <List sx={{ py: 1, px: 0 }}>{adminItems.map(renderNavItem)}</List>
          </>
        )}
      </Box>

      {managerOrDesk ? (
        <Box sx={{ px: 2, pb: 2, pt: 1 }}>
          <ButtonBase
            onClick={() => {
              navigate('/reservaciones');
              onNavigate?.();
            }}
            sx={{
              width: '100%',
              px: 1.5,
              py: 1,
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              backgroundColor: palette.white,
              border: `1px solid ${palette.sidebarBorder}`,
              textAlign: 'left',
              transition: 'background-color 150ms',
              '&:hover': { backgroundColor: palette.surfaceContainer },
            }}
          >
            <FiberManualRecordRoundedIcon
              sx={{
                fontSize: 10,
                color: pending > 0 ? palette.primary : palette.success,
              }}
            />
            <Typography variant="caption" sx={{ flex: 1, fontWeight: 600 }}>
              {pending > 0
                ? `${pending} cita${pending === 1 ? '' : 's'} por confirmar`
                : 'Todo al día'}
            </Typography>
          </ButtonBase>
        </Box>
      ) : null}
    </Box>
  );
}
