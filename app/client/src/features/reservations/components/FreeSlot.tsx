import { Box, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { palette } from '@/theme';
import { formatMinutes } from '../lib/slots';

type Props = {
  startMin: number;
  endMin: number;
  onClick: () => void;
};

export function FreeSlot({ startMin, endMin, onClick }: Props) {
  return (
    <Box
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onClick();
      }}
      sx={{
        p: 1.5,
        borderRadius: 2,
        border: `1px dashed ${palette.outline}`,
        cursor: 'pointer',
        color: palette.outline,
        bgcolor: palette.surface,
        textAlign: 'center',
        '&:hover': {
          borderColor: palette.primary,
          color: palette.primary,
        },
      }}
    >
      <AddRoundedIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />
      <Typography variant="caption" sx={{ fontWeight: 600 }}>
        Espacio libre · {formatMinutes(startMin)}–{formatMinutes(endMin)}
      </Typography>
    </Box>
  );
}
