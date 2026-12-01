import { Chip } from '@mui/material';
import { palette } from '@/theme';
import { CATEGORY_LABEL, type ServiceCategory } from '../types';

const CATEGORY_TOKEN: Record<ServiceCategory, { bg: string; fg: string }> = {
  HIGIENE: { bg: palette.tertiaryContainer, fg: palette.ink },
  ESTILISMO: { bg: palette.primaryContainer, fg: palette.ink },
  MANTO: { bg: palette.lavenderContainer, fg: palette.lavenderOn },
  CUIDADO: { bg: palette.pinkContainer, fg: palette.ink },
  SPA: { bg: palette.secondaryContainer, fg: palette.ink },
  BASICO: { bg: palette.surfaceContainer, fg: palette.ink },
};

export function CategoryChip({ value }: { value: ServiceCategory }) {
  const token = CATEGORY_TOKEN[value];
  return (
    <Chip
      size="small"
      label={CATEGORY_LABEL[value]}
      sx={{ bgcolor: token.bg, color: token.fg, fontWeight: 600 }}
    />
  );
}
