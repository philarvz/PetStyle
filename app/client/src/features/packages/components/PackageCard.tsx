import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import StarBorderRoundedIcon from '@mui/icons-material/StarBorderRounded';
import { palette } from '@/theme';
import { formatMxn } from '@/lib/formatters';
import { PACKAGE_LABEL_TEXT, type CatalogPackage, type PackageLabel } from '../types';

const LABEL_TOKEN: Record<PackageLabel, { bg: string; fg: string }> = {
  ESENCIAL: { bg: palette.tertiaryContainer, fg: palette.ink },
  POPULAR: { bg: palette.primaryContainer, fg: palette.ink },
  DOBLE_CAPA: { bg: palette.lavenderContainer, fg: palette.lavenderOn },
  PREMIUM: { bg: palette.secondaryContainer, fg: palette.warning },
};

type Props = {
  package_: CatalogPackage;
  onEdit?: (p: CatalogPackage) => void;
  onToggleFeatured?: (p: CatalogPackage) => void;
};

export function PackageCard({ package_: p, onEdit, onToggleFeatured }: Props) {
  const labelToken = LABEL_TOKEN[p.label];

  return (
    <Card
      sx={{
        height: '100%',
        borderColor: p.featured ? palette.primary : palette.sidebarBorder,
        borderWidth: p.featured ? 2 : 1,
        position: 'relative',
      }}
    >
      {p.featured && (
        <Chip
          label="Más vendido"
          size="small"
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            bgcolor: palette.primary,
            color: palette.ink,
            fontWeight: 700,
          }}
        />
      )}

      <CardContent sx={{ p: 2.5 }}>
        <Chip
          size="small"
          label={PACKAGE_LABEL_TEXT[p.label]}
          sx={{ bgcolor: labelToken.bg, color: labelToken.fg, fontWeight: 600 }}
        />

        <Typography variant="h5" sx={{ mt: 1.5 }}>
          {p.name}
        </Typography>

        {p.description && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {p.description}
          </Typography>
        )}

        <Stack direction="row" spacing={1.5} alignItems="baseline" sx={{ mt: 2 }}>
          <Typography
            variant="h4"
            sx={{ color: palette.brandMaroon, fontFamily: 'Red Hat Mono, monospace' }}
          >
            {formatMxn(p.priceCents)}
          </Typography>
          <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: palette.inkMuted }}>
            <ScheduleRoundedIcon fontSize="small" />
            <Typography variant="body2">{p.durationMin} min</Typography>
          </Stack>
        </Stack>

        <Box sx={{ mt: 2 }}>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase' }}>
            Incluye
          </Typography>
          <Stack spacing={0.5} sx={{ mt: 0.5 }}>
            {p.items.map((it) => (
              <Stack
                key={it.serviceId}
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{ color: palette.ink }}
              >
                <CheckRoundedIcon
                  fontSize="small"
                  sx={{ color: palette.tertiary, fontSize: 18 }}
                />
                <Typography variant="body2">
                  {it.quantity > 1 ? `x${it.quantity} ` : ''}
                  {it.serviceName}
                </Typography>
              </Stack>
            ))}
            {p.items.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                Sin servicios configurados.
              </Typography>
            )}
          </Stack>
        </Box>

        {onEdit || onToggleFeatured ? (
          <Stack direction="row" spacing={1} sx={{ mt: 2.5 }}>
            {onEdit ? (
              <Button
                variant={p.featured ? 'contained' : 'outlined'}
                color="primary"
                size="small"
                startIcon={<EditRoundedIcon />}
                onClick={() => onEdit(p)}
                sx={{ flex: 1 }}
              >
                Editar paquete
              </Button>
            ) : null}
            {onToggleFeatured ? (
              <Tooltip title={p.featured ? 'Quitar destacado' : 'Marcar como destacado'}>
                <IconButton size="small" onClick={() => onToggleFeatured(p)}>
                  {p.featured ? (
                    <StarRoundedIcon sx={{ color: palette.primary }} />
                  ) : (
                    <StarBorderRoundedIcon />
                  )}
                </IconButton>
              </Tooltip>
            ) : null}
          </Stack>
        ) : null}
      </CardContent>
    </Card>
  );
}
