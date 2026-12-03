import { createTheme, type ThemeOptions } from '@mui/material/styles';
import type { CSSProperties } from 'react';
import { palette, radii, shadows, typography as fonts } from './tokens';

// Permite exponer los contenedores custom en theme.palette.*.container
declare module '@mui/material/styles' {
  interface PaletteColor {
    container?: string;
    on?: string;
  }
  interface SimplePaletteColorOptions {
    container?: string;
    on?: string;
  }
  interface TypographyVariants {
    mono: CSSProperties;
  }
  interface TypographyVariantsOptions {
    mono?: CSSProperties;
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    mono: true;
  }
}

const themeOptions: ThemeOptions = {
  palette: {
    mode: 'light',
    primary: {
      main: palette.primary,
      container: palette.primaryContainer,
      contrastText: palette.ink,
    },
    secondary: {
      main: palette.secondary,
      container: palette.secondaryContainer,
      contrastText: palette.ink,
    },
    error: { main: palette.error },
    warning: { main: palette.warning },
    success: { main: palette.success },
    background: {
      default: palette.surface,
      paper: palette.white,
    },
    text: {
      primary: palette.ink,
      secondary: palette.inkMuted,
    },
    divider: palette.sidebarBorder,
  },
  typography: {
    fontFamily: fonts.body,
    h1: { fontFamily: fonts.display, fontWeight: 400 },
    h2: { fontFamily: fonts.display, fontWeight: 400 },
    h3: { fontFamily: fonts.display, fontWeight: 400 },
    h4: { fontFamily: fonts.display, fontWeight: 400 },
    h5: { fontFamily: fonts.display, fontWeight: 400 },
    h6: { fontFamily: fonts.body, fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
    mono: { fontFamily: fonts.mono, fontWeight: 500 },
  },
  shape: {
    borderRadius: radii.card,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: radii.button,
          paddingInline: 20,
          boxShadow: 'none',
        },
        containedPrimary: {
          color: palette.ink,
          '&:hover': { backgroundColor: palette.primary, boxShadow: shadows.card },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: radii.card,
          boxShadow: shadows.card,
          border: `1px solid ${palette.sidebarBorder}`,
          transition: 'box-shadow 160ms ease, transform 160ms ease',
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: 24,
          '&:last-child': { paddingBottom: 24 },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: { borderRadius: radii.card },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: palette.white,
          color: palette.ink,
          boxShadow: 'none',
          borderBottom: `1px solid ${palette.sidebarBorder}`,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: palette.sidebarBg,
          borderRight: `1px solid ${palette.sidebarBorder}`,
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: radii.pill,
          marginInline: 12,
          paddingBlock: 10,
          transition: 'background-color 150ms ease, color 150ms ease',
          '&:hover': { backgroundColor: palette.surfaceContainer },
          '&.Mui-selected': {
            backgroundColor: palette.primary,
            color: palette.ink,
            boxShadow: shadows.card,
            '&:hover': { backgroundColor: palette.primary },
          },
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          backgroundColor: palette.surface,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${palette.sidebarBorder}`,
          paddingBlock: 14,
          paddingInline: 20,
        },
        head: {
          fontWeight: 700,
          color: palette.inkMuted,
          textTransform: 'uppercase',
          fontSize: 12,
          letterSpacing: 0.6,
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: 'background-color 120ms ease',
          '&:last-of-type td': { borderBottom: 0 },
          '&:hover': { backgroundColor: palette.sidebarBg },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: palette.white,
          '& fieldset': { borderColor: palette.sidebarBorder },
          '&:hover fieldset': { borderColor: palette.outline },
          '&.Mui-focused fieldset': {
            borderWidth: 2,
            borderColor: palette.primary,
          },
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: radii.pill, fontWeight: 600 },
        sizeSmall: { height: 24 },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 20,
          border: `1px solid ${palette.sidebarBorder}`,
          '@media (max-width: 600px)': {
            margin: 8,
            width: 'calc(100% - 16px)',
            maxWidth: 'calc(100% - 16px)',
            maxHeight: 'calc(100% - 16px)',
            borderRadius: 16,
          },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: palette.ink,
          borderRadius: 8,
          padding: '6px 10px',
        },
      },
    },
  },
};

export const petStyleTheme = createTheme(themeOptions);
export { palette, stateColors } from './tokens';
