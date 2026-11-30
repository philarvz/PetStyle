/**
 * Tokens del design system KoraPet Suite (seccion 3 del documento de requerimientos).
 * Mezcla los 16 tokens oficiales con los medidos sobre las pantallas.
 */

export const palette = {
  // Oficiales
  primary: '#FF6B6B',
  primaryContainer: '#FFEDEB',
  secondary: '#FFB84D',
  secondaryContainer: '#FFF0D6',
  tertiary: '#42C6C9',
  tertiaryContainer: '#E0F9FA',
  surface: '#F9F7FF',
  surfaceContainer: '#FCEAD4',
  surfaceBright: '#FFFDF9',
  outline: '#8C8394',
  success: '#047857',
  warning: '#9E5800',
  error: '#BA1A1A',

  // Complementarios medidos en el prototipo
  ink: '#343047',
  inkMuted: '#6E6876',
  sidebarBg: '#FFF0F5',
  sidebarBorder: '#EDE0DB',
  lavender: '#A78BFA',
  lavenderContainer: '#F1ECFF',
  lavenderOn: '#5E42A4',
  pink: '#FF91B8',
  pinkContainer: '#FFEFF5',
  brandMaroon: '#8C2327',
  white: '#FFFFFF',
} as const;

export const typography = {
  display: "'Alata', serif",
  body: "'Instrument Sans', sans-serif",
  mono: "'Red Hat Mono', monospace",
} as const;

export const radii = {
  pill: 999,
  card: 16,
  button: 999,
} as const;

export const shadows = {
  card: '0 1px 2px rgba(52, 48, 71, 0.06)',
  elevated: '0 4px 10px rgba(52, 48, 71, 0.08)',
} as const;

/** Semantica de estados (seccion 3.3) */
export const stateColors = {
  reception: { main: palette.pink, container: palette.pinkContainer },
  bath: { main: palette.tertiary, container: palette.tertiaryContainer },
  cutDry: { main: palette.primary, container: palette.primaryContainer },
  drying: { main: palette.secondary, container: palette.secondaryContainer },
  ready: { main: palette.tertiary, container: palette.tertiaryContainer },
  inProgress: { main: palette.lavender, container: palette.lavenderContainer },
  free: { main: palette.outline, container: palette.surface },
  vipMonthly: { main: palette.primary, container: palette.primaryContainer },
  biweekly: { main: palette.lavender, container: palette.lavenderContainer },
} as const;

export type StateColorKey = keyof typeof stateColors;
