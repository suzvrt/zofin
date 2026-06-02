import { StyleSheet } from 'react-native';

import { ScreenDepthBackground } from '@/components/ScreenDepthBackground';
import { useTheme } from '@/hooks/useTheme';
import { useGlassUi } from '@/providers/InterfaceSettingsProvider';

const styles = StyleSheet.create({
  transparentScroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});

export function useGlassScreen() {
  const { glassEnabled } = useGlassUi();
  const { colors, glass } = useTheme();

  return {
    glassEnabled,
    listStyle: glassEnabled ? styles.transparentScroll : undefined,
    scrollStyle: glassEnabled ? styles.transparentScroll : undefined,
    dividerColor: glassEnabled ? glass.base.divider : colors.border,
    ScreenBackdrop: glassEnabled ? ScreenDepthBackground : null,
  };
}
