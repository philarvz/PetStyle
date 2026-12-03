import { Card, CardContent, Chip, Stack, Typography } from '@mui/material';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import TrendingFlatRoundedIcon from '@mui/icons-material/TrendingFlatRounded';
import type { ReactNode } from 'react';
import { palette } from '@/theme';

type Props = {
  title: string;
  value: string;
  caption?: string;
  deltaPct?: number | null;
  icon?: ReactNode;
  accent?: string;
};

export function KpiCard({ title, value, caption, deltaPct, icon, accent }: Props) {
  const trend = deltaPct == null ? null : deltaPct > 0 ? 'up' : deltaPct < 0 ? 'down' : 'flat';

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, p: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography
            variant="overline"
            color="text.secondary"
            sx={{ fontWeight: 600, letterSpacing: 0.4 }}
          >
            {title}
          </Typography>
          {icon ? (
            <Stack
              alignItems="center"
              justifyContent="center"
              sx={{
                width: 36,
                height: 36,
                borderRadius: 999,
                backgroundColor: accent ?? palette.primaryContainer,
                color: palette.ink,
              }}
            >
              {icon}
            </Stack>
          ) : null}
        </Stack>

        <Typography variant="h3" sx={{ fontWeight: 600 }}>
          {value}
        </Typography>

        <Stack direction="row" spacing={1} alignItems="center">
          {trend ? (
            <Chip
              size="small"
              icon={
                trend === 'up' ? (
                  <TrendingUpRoundedIcon fontSize="small" />
                ) : trend === 'down' ? (
                  <TrendingDownRoundedIcon fontSize="small" />
                ) : (
                  <TrendingFlatRoundedIcon fontSize="small" />
                )
              }
              label={`${deltaPct! > 0 ? '+' : ''}${deltaPct}%`}
              sx={{
                backgroundColor:
                  trend === 'up'
                    ? palette.tertiaryContainer
                    : trend === 'down'
                      ? palette.primaryContainer
                      : palette.surfaceContainer,
                color: palette.ink,
                fontWeight: 600,
              }}
            />
          ) : null}
          {caption ? (
            <Typography variant="caption" color="text.secondary">
              {caption}
            </Typography>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}
