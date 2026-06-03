import { Easing } from 'react-native-reanimated';

export const SPRING = {
  // Snappy: buttons, cards, FAB — instant but not rigid
  snappy: { damping: 36, stiffness: 440, mass: 0.72 },
  // Sheet open: smooth entry, minimal overshoot
  sheetIn: { damping: 34, stiffness: 320, mass: 0.88 },
  // Sheet close: slightly faster than open
  sheetOut: { damping: 36, stiffness: 380, mass: 0.82 },
  // Tab indicator sliding between tabs
  indicator: { damping: 30, stiffness: 360, mass: 0.70 },
  // Press feedback (icon/tab icon scale)
  press: { damping: 32, stiffness: 500, mass: 0.60 },
};

export const TIMING = {
  overlay: { duration: 190, easing: Easing.out(Easing.quad) },
  fast:    { duration: 120, easing: Easing.out(Easing.quad) },
  gentle:  { duration: 240, easing: Easing.inOut(Easing.quad) },
};

// Press feedback targets
export const PRESS = {
  scale:   0.965,
  opacity: 0.72,
  // Cards / list rows (slightly less pronounced)
  cardScale:   0.975,
  cardOpacity: 0.80,
};

// Splash de saída (AnimatedSplash) — "respiro" no ícone + fade do overlay
export const SPLASH = {
  iconScaleUp:   1.06,
  iconScaleDown: 0.92,
  iconInMs:      180,
  iconOutMs:     260,
  overlayOutMs:  320,
};

/** Alertas contextuais na home (pendências, nudges de orçamento). */
export const HOME_ALERT = {
  enterMs: 280,
  springDamping: 20,
} as const;
