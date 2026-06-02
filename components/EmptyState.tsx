import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

type Props = {
  icon: keyof typeof MaterialIcons.glyphMap;
  message: string;
  subtitle?: string;
};

export function EmptyState({icon, message, subtitle }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  return (
    <View style={styles.container}>
      <MaterialIcons name={icon} size={48} color={colors.textSubtle} />
      <Text style={styles.message}>{message}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl * 2,
  },
  message: {
    color: c.textMuted,
    fontSize: font.lg,
    fontWeight: '500',
    textAlign: 'center',
  },
  subtitle: {
    color: c.textSubtle,
    fontSize: font.md,
    textAlign: 'center',
  },
});
}

