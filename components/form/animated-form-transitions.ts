import { Easing } from 'react-native-reanimated';

import { TIMING } from '@/constants/animation';

/**
 * Opacity + delayed-unmount timings (UI thread).
 * Layout enter/exit via Reanimated is unreliable in Fabric / New Architecture.
 */
export const FORM_ANIM = {
  enterMs: 200,
  exitMs: 160,
} as const;

export const formOpacityEnter = {
  duration: FORM_ANIM.enterMs,
  easing: TIMING.gentle.easing,
};

export const formOpacityExit = {
  duration: FORM_ANIM.exitMs,
  easing: Easing.in(Easing.quad),
};
