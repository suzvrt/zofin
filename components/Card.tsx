import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { radius, spacing } from '@/constants/theme';
import { useAppTheme } from '@/providers/AppThemeProvider';

type Props = ViewProps & {
  children: React.ReactNode;
};

export function Card({ children, style, ...rest }: Props) {
  const {
    theme: { colors },
  } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
  },
});
