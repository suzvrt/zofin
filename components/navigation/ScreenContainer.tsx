import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/providers/AppThemeProvider';

/** Content area below the stack header. */
export function ScreenContainer({ children }: { children: React.ReactNode }) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]} collapsable={false}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
