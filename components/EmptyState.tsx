import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, font, spacing } from '@/constants/theme';

type Props = {
  icon: keyof typeof MaterialIcons.glyphMap;
  message: string;
  subtitle?: string;
};

export function EmptyState({ icon, message, subtitle }: Props) {
  return (
    <View style={styles.container}>
      <MaterialIcons name={icon} size={48} color={colors.textSubtle} />
      <Text style={styles.message}>{message}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl * 2,
  },
  message: {
    color: colors.textMuted,
    fontSize: font.lg,
    fontWeight: '500',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.textSubtle,
    fontSize: font.md,
    textAlign: 'center',
  },
});
