import * as Haptics from 'expo-haptics';

export const haptic = {
  light:  () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  medium: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  soft:   () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft),
  select: () => Haptics.selectionAsync(),
};
