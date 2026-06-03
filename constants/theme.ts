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

export type AppearancePreference = 'light' | 'dark' | 'system';
export type ResolvedScheme = 'light' | 'dark';
export type AccentId = 'teal' | 'blue' | 'amber' | 'violet' | 'rose';

export const ACCENT_IDS: readonly AccentId[] = [
  'teal',
  'blue',
  'amber',
  'violet',
  'rose',
] as const;

export type ThemeColors = {
  background: string;
  surface: string;
  card: string;
  border: string;
  white: string;
  black: string;
  primary: string;
  /** Texto/ênfase do acento em fundo claro (card). No escuro = `primary`. */
  primaryEmphasis: string;
  primaryMuted: string;
  primaryStrong: string;
  income: string;
  incomeMuted: string;
  expense: string;
  expenseMuted: string;
  expenseStrong: string;
  success: string;
  warning: string;
  warningMuted: string;
  warningStrong: string;
  info: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  inkOnPrimary: string;
  inkOnDanger: string;
  overlaySoft: string;
  overlayStrong: string;
  overlayScanner: string;
  overlay: string;
};

export type ThemeGradients = {
  quickEntry: readonly [string, string, string, string];
  quickEntryLocations: readonly [number, number, number, number];
};

export type GlassVariant = 'base' | 'elevated';

export type GlassTokens = {
  border: string;
  divider: string;
  shimmer: string;
  iosBlurIntensity: number;
  androidBackground: string;
};

export type ThemeGlass = Record<GlassVariant, GlassTokens> & {
  screenBackdrop: {
    gradient: readonly [string, string, string];
    blobPrimary: string;
    blobSecondary: string;
  };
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
  glass: ThemeGlass;
};

const SEMANTIC = {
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
  white: '#FFFFFF',
  black: '#000000',
  inkOnDanger: '#FFFFFF',
} as const;

const DARK_SURFACES: Pick<
  ThemeColors,
  | 'background'
  | 'surface'
  | 'card'
  | 'border'
  | 'text'
  | 'textMuted'
  | 'textSubtle'
  | 'overlaySoft'
  | 'overlayStrong'
  | 'overlayScanner'
  | 'overlay'
> = {
  background: '#0F1115',
  surface: '#171A20',
  card: '#1D2128',
  border: '#2B313A',
  text: '#F5F7FA',
  textMuted: '#9AA0AA',
  textSubtle: '#5F6672',
  overlaySoft: 'rgba(0,0,0,0.45)',
  overlayStrong: 'rgba(0,0,0,0.72)',
  overlayScanner: 'rgba(15,17,21,0.8)',
  overlay: 'rgba(0,0,0,0.72)',
};

const LIGHT_SURFACES: Pick<
  ThemeColors,
  | 'background'
  | 'surface'
  | 'card'
  | 'border'
  | 'text'
  | 'textMuted'
  | 'textSubtle'
  | 'overlaySoft'
  | 'overlayStrong'
  | 'overlayScanner'
  | 'overlay'
> = {
  background: '#F4F5F7',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  border: '#E2E5EB',
  text: '#1A1D23',
  textMuted: '#5F6672',
  textSubtle: '#9AA0AA',
  overlaySoft: 'rgba(0,0,0,0.25)',
  overlayStrong: 'rgba(0,0,0,0.5)',
  overlayScanner: 'rgba(244,245,247,0.92)',
  overlay: 'rgba(0,0,0,0.5)',
};

type AccentPalette = {
  primary: string;
  primaryMuted: string;
  primaryStrong: string;
  inkOnPrimary: string;
  quickEntry: ThemeGradients['quickEntry'];
};

/** Acento legível como texto em superfícies claras (não altera botões/FAB). */
const ACCENT_EMPHASIS_LIGHT: Record<AccentId, string> = {
  teal: '#0A8F87',
  blue: '#1A6FCC',
  amber: '#B87A12',
  violet: '#6B4FB8',
  rose: '#C44D7A',
};

const ACCENTS: Record<AccentId, AccentPalette> = {
  teal: {
    primary: '#0EFFEE',
    primaryMuted: 'rgba(14, 255, 238, 0.14)',
    primaryStrong: 'rgba(14, 255, 238, 0.45)',
    inkOnPrimary: '#000000',
    quickEntry: ['#FDFF34', '#0AFFA0', '#0EFFEE', '#18FF0C'],
  },
  blue: {
    primary: '#4DA3FF',
    primaryMuted: 'rgba(77, 163, 255, 0.14)',
    primaryStrong: 'rgba(77, 163, 255, 0.45)',
    inkOnPrimary: '#000000',
    quickEntry: ['#7EC8FF', '#4DA3FF', '#2B7FD4', '#1A5FA8'],
  },
  amber: {
    primary: '#F5B84C',
    primaryMuted: 'rgba(245, 184, 76, 0.14)',
    primaryStrong: 'rgba(245, 184, 76, 0.45)',
    inkOnPrimary: '#000000',
    quickEntry: ['#FFE08A', '#F5B84C', '#E09A2E', '#C47E18'],
  },
  violet: {
    primary: '#A78BFA',
    primaryMuted: 'rgba(167, 139, 250, 0.14)',
    primaryStrong: 'rgba(167, 139, 250, 0.45)',
    inkOnPrimary: '#000000',
    quickEntry: ['#DDD6FE', '#A78BFA', '#8B5CF6', '#6D28D9'],
  },
  rose: {
    primary: '#F472B6',
    primaryMuted: 'rgba(244, 114, 182, 0.14)',
    primaryStrong: 'rgba(244, 114, 182, 0.45)',
    inkOnPrimary: '#000000',
    quickEntry: ['#FBCFE8', '#F472B6', '#EC4899', '#DB2777'],
  },
};

/** Cor sólida do swatch na tela de aparência (igual ao `primary` do acento). */
export const ACCENT_PREVIEW: Record<AccentId, string> = Object.fromEntries(
  ACCENT_IDS.map((id) => [id, ACCENTS[id].primary])
) as Record<AccentId, string>;

const CHARTS_DARK: ThemeTokens['charts'] = {
  category: ['#8B93FF', '#6E8F9C', '#7FA58D', '#9A8BB5', '#A68B6B', '#5F6672'],
};

const CHARTS_LIGHT: ThemeTokens['charts'] = {
  category: ['#6B73E8', '#5A8A9A', '#6B9478', '#8A7BB0', '#9A7A55', '#8A9099'],
};

function buildGlass(scheme: ResolvedScheme, colors: ThemeColors): ThemeGlass {
  if (scheme === 'light') {
    return {
      base: {
        border: 'rgba(0, 0, 0, 0.08)',
        divider: 'rgba(0, 0, 0, 0.06)',
        shimmer: 'rgba(255, 255, 255, 0.65)',
        iosBlurIntensity: 40,
        androidBackground: 'rgba(255, 255, 255, 0.82)',
      },
      elevated: {
        border: colors.primaryMuted,
        divider: 'rgba(0, 0, 0, 0.06)',
        shimmer: 'rgba(255, 255, 255, 0.75)',
        iosBlurIntensity: 44,
        androidBackground: 'rgba(255, 255, 255, 0.9)',
      },
      screenBackdrop: {
        gradient: [colors.background, '#ECEEF2', colors.background],
        blobPrimary: 'rgba(107, 115, 232, 0.06)',
        blobSecondary: 'rgba(107, 148, 120, 0.05)',
      },
    };
  }
  return {
    base: {
      border: 'rgba(255, 255, 255, 0.14)',
      divider: 'rgba(255, 255, 255, 0.10)',
      shimmer: 'rgba(255, 255, 255, 0.28)',
      iosBlurIntensity: 48,
      androidBackground: 'rgba(29, 33, 40, 0.82)',
    },
    elevated: {
      border: colors.primaryMuted,
      divider: 'rgba(255, 255, 255, 0.12)',
      shimmer: 'rgba(255, 255, 255, 0.32)',
      iosBlurIntensity: 52,
      androidBackground: 'rgba(23, 26, 32, 0.88)',
    },
    screenBackdrop: {
      gradient: [colors.background, '#13161C', colors.background],
      blobPrimary: 'rgba(139, 147, 255, 0.055)',
      blobSecondary: 'rgba(127, 165, 141, 0.035)',
    },
  };
}

export function resolveAppearance(
  preference: AppearancePreference,
  systemScheme: ResolvedScheme | null | undefined
): ResolvedScheme {
  if (preference === 'system') {
    return systemScheme === 'light' ? 'light' : 'dark';
  }
  return preference;
}

export function buildThemeTokens(
  scheme: ResolvedScheme,
  accent: AccentId
): ThemeTokens {
  const surfaces = scheme === 'light' ? LIGHT_SURFACES : DARK_SURFACES;
  const accentPalette = ACCENTS[accent];
  const colors: ThemeColors = {
    ...SEMANTIC,
    ...surfaces,
    primary: accentPalette.primary,
    primaryEmphasis:
      scheme === 'light' ? ACCENT_EMPHASIS_LIGHT[accent] : accentPalette.primary,
    primaryMuted: accentPalette.primaryMuted,
    primaryStrong: accentPalette.primaryStrong,
    inkOnPrimary: accentPalette.inkOnPrimary,
  };
  const glass = buildGlass(scheme, colors);
  return {
    name: `${scheme}-${accent}`,
    colors,
    spacing,
    radius,
    font,
    gradients: {
      quickEntry: accentPalette.quickEntry,
      quickEntryLocations: [0, 0.33, 0.66, 1],
    },
    charts: scheme === 'light' ? CHARTS_LIGHT : CHARTS_DARK,
    glass,
  };
}

/** @deprecated Use appearance + accent preferences. Kept for migration. */
export type ThemeName = 'purpleLegacy';

const defaultTheme = buildThemeTokens('dark', 'teal');

export const themes = {
  purpleLegacy: defaultTheme,
} as const satisfies Record<ThemeName, ThemeTokens>;

let activeTheme: ThemeTokens = defaultTheme;

export function setActiveTheme(tokens: ThemeTokens): void {
  activeTheme = tokens;
}

export function getActiveTheme(): ThemeTokens {
  return activeTheme;
}

/** @deprecated Prefer useTheme().colors in components. Static snapshot of default theme. */
export const colors = defaultTheme.colors;

export function getThemeTokens(): ThemeTokens {
  return activeTheme;
}

export const DEFAULT_APPEARANCE: AppearancePreference = 'dark';
export const DEFAULT_ACCENT: AccentId = 'teal';

export const ACCENT_LABELS: Record<AccentId, string> = {
  teal: 'Turquesa',
  blue: 'Azul',
  amber: 'Âmbar',
  violet: 'Violeta',
  rose: 'Rosa',
};

export const APPEARANCE_LABELS: Record<AppearancePreference, string> = {
  light: 'Claro',
  dark: 'Escuro',
  system: 'Automático',
};
