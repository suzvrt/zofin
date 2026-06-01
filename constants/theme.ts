export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const font = {
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

const purpleLegacyColors = {
  background: '#0F1115',
  surface: '#171A20',
  card: '#1D2128',
  border: '#2B313A',
  white: '#FFFFFF',
  black: '#000000',
  primary: '#0EFFEE',
  primaryMuted: 'rgba(14, 255, 238, 0.14)',
  primaryStrong: 'rgba(14, 255, 238, 0.45)',
  income: '#7FA58D',
  incomeMuted: 'rgba(127, 165, 141, 0.12)',
  expense: '#D97C7C',
  expenseMuted: 'rgba(217, 124, 124, 0.12)',
  expenseStrong: 'rgba(217, 124, 124, 0.45)',
  success: '#7FA58D',
  warning: '#C9A86C',
  warningMuted: 'rgba(184, 154, 106, 0.14)',
  warningStrong: 'rgba(184, 154, 106, 0.45)',
  info: '#6BA3C7',
  text: '#F5F7FA',
  textMuted: '#9AA0AA',
  textSubtle: '#5F6672',
  inkOnPrimary: '#000000',
  inkOnDanger: '#FFFFFF',
  overlaySoft: 'rgba(0,0,0,0.45)',
  overlayStrong: 'rgba(0,0,0,0.72)',
  overlayScanner: 'rgba(15,17,21,0.8)',
  overlay: 'rgba(0,0,0,0.72)',
} as const;

export type ThemeColors = typeof purpleLegacyColors;

export type ThemeGradients = {
  quickEntry: readonly [string, string, string, string];
  quickEntryLocations: readonly [number, number, number, number];
};

export type ThemeTokens = {
  name: string;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  font: typeof font;
  gradients: ThemeGradients;
  charts: {
    category: readonly [string, string, string, string, string, string];
  };
};

export const themes = {
  purpleLegacy: {
    name: 'purpleLegacy',
    colors: purpleLegacyColors,
    spacing,
    radius,
    font,
    gradients: {
      quickEntry: ['#FDFF34', '#0AFFA0', '#0EFFEE', '#18FF0C'],
      quickEntryLocations: [0, 0.33, 0.66, 1],
    },
    charts: {
      category: ['#8B93FF', '#6E8F9C', '#7FA58D', '#9A8BB5', '#A68B6B', '#5F6672'],
    },
  },
} as const satisfies Record<string, ThemeTokens>;

export type ThemeName = keyof typeof themes;

let activeThemeName: ThemeName = 'purpleLegacy';

export function setActiveThemeName(name: ThemeName): void {
  activeThemeName = name;
}

export function getActiveThemeName(): ThemeName {
  return activeThemeName;
}

export function getThemeTokens(name: ThemeName = activeThemeName): ThemeTokens {
  return themes[name];
}

export const colors = themes.purpleLegacy.colors;
