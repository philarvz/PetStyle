import { Chip } from '@mui/material';
import { palette } from '@/theme';
import { MEMBERSHIP_LABEL, type MembershipType } from '../types';

const TOKEN: Record<MembershipType, { bg: string; fg: string }> = {
  MENSUAL_VIP: { bg: palette.primaryContainer, fg: palette.ink },
  QUINCENAL: { bg: palette.lavenderContainer, fg: palette.lavenderOn },
  ACTIVA: { bg: palette.tertiaryContainer, fg: palette.ink },
  NONE: { bg: palette.surfaceContainer, fg: palette.outline },
};

export function MembershipChip({ value }: { value: MembershipType }) {
  const t = TOKEN[value];
  return (
    <Chip
      size="small"
      label={MEMBERSHIP_LABEL[value]}
      sx={{ bgcolor: t.bg, color: t.fg, fontWeight: 600 }}
    />
  );
}
