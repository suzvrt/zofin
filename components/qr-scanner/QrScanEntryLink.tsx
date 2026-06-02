import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { haptic } from '@/utils/haptics';

type Props = {
  onBeforeNavigate?: () => void;
};

/** Atalho para o fluxo de escaneamento a partir dos formulários de transação. */
export function QrScanEntryLink({onBeforeNavigate }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const router = useRouter();

  function handlePress() {
    haptic.light();
    onBeforeNavigate?.();
    router.push('/qr-scan');
  }

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [styles.root, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="Escanear QR Code"
    >
      <MaterialIcons name="qr-code-scanner" size={20} color={colors.primary} />
      <Text style={styles.label}>Escanear QR Code</Text>
      <MaterialIcons name="chevron-right" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  pressed: { opacity: 0.85 },
  label: {
    flex: 1,
    color: c.text,
    fontSize: font.sm,
    fontWeight: '600',
  },
});
}


