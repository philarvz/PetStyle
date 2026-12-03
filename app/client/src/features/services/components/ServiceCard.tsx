import { Box, Card, CardContent, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import { palette } from '@/theme';
import { formatMxn } from '@/lib/formatters';
import { CategoryChip } from './CategoryChip';
import { StatusChip } from './StatusChip';
import type { CatalogService } from '../types';

type Props = {
  service: CatalogService;
  onEdit?: (s: CatalogService) => void;
};

export function ServiceCard({ service, onEdit }: Props) {
  return (
    <Card>
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
          <Stack direction="row" spacing={1}>
            <CategoryChip value={service.category} />
            <StatusChip value={service.status} />
          </Stack>
          {onEdit ? (
            <Tooltip title="Editar">
              <IconButton size="small" onClick={() => onEdit(service)}>
                <EditRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : null}
        </Stack>

        <Typography
          variant="h5"
          sx={{ mt: 1.5, color: palette.brandMaroon, fontFamily: 'Red Hat Mono, monospace' }}
        >
          {formatMxn(service.priceCents)}
        </Typography>

        <Typography variant="h6" sx={{ mt: 0.5, lineHeight: 1.1 }}>
          {service.name}
        </Typography>

        {service.description && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, minHeight: 36 }}>
            {service.description}
          </Typography>
        )}

        <Stack
          direction="row"
          spacing={0.5}
          alignItems="center"
          sx={{ mt: 2, color: palette.inkMuted }}
        >
          <ScheduleRoundedIcon fontSize="small" />
          <Typography variant="body2">{service.durationMin} min</Typography>
          <Box sx={{ flex: 1 }} />
          <Typography variant="caption" color="text.secondary">
            {service.kind === 'ADDON' ? 'Add-on' : 'Servicio'}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
