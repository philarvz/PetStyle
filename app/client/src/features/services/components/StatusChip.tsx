import { Chip } from '@mui/material';
import { palette } from '@/theme';
import { STATUS_LABEL, type ServiceStatus } from '../types';

const TOKEN: Record<ServiceStatus, { bg: string; fg: string }> = {
  ACTIVE: { bg: palette.tertiaryContainer, fg: palette.ink },
  PROMO: { bg: palette.secondaryContainer, fg: palette.warning },
  INACTIVE: { bg: palette.surfaceContainer, fg: palette.outline },
};

export function StatusChip({ value }: { value: ServiceStatus }) {
  const token = TOKEN[value];
  return (
    <Chip
      size="small"
      label={STATUS_LABEL[value]}
      sx={{ bgcolor: token.bg, color: token.fg, fontWeight: 600 }}
    />
  );
}
