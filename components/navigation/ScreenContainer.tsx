import React from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';

/** Content area below the stack header. */
export function ScreenContainer({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.root} collapsable={false}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
