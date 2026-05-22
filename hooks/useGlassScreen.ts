import { StyleSheet } from 'react-native';

import { ScreenDepthBackground } from '@/components/ScreenDepthBackground';
import { glassVariants } from '@/constants/glass';
import { colors } from '@/constants/theme';
import { useGlassUi } from '@/providers/InterfaceSettingsProvider';

const styles = StyleSheet.create({
  transparentScroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});

export function useGlassScreen() {
  const { glassEnabled } = useGlassUi();

  return {
    glassEnabled,
    listStyle: glassEnabled ? styles.transparentScroll : undefined,
    scrollStyle: glassEnabled ? styles.transparentScroll : undefined,
    dividerColor: glassEnabled ? glassVariants.base.divider : colors.border,
    ScreenBackdrop: glassEnabled ? ScreenDepthBackground : null,
  };
}
