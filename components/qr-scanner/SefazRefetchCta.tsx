import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { haptic } from '@/utils/haptics';

type Props = {
  onPress: () => void;
  loading?: boolean;
};

/**
 * Ação secundária para buscar valor/nome na consulta pública da nota.
 */
export function SefazRefetchCta({onPress, loading }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  function handlePress() {
    if (loading) return;
    haptic.light();
    onPress();
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={loading}
      style={({ pressed }) => [
        styles.root,
        pressed && !loading && styles.pressed,
        loading && styles.loading,
      ]}
      accessibilityRole="button"
      accessibilityLabel="Tentar leitura novamente"
    >
      <View style={styles.iconWrap}>
        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <MaterialIcons name="receipt-long" size={22} color={colors.primary} />
        )}
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.title}>Tentar leitura novamente</Text>
        <Text style={styles.subtitle}>Consulta o site da SEFAZ com o QR que você leu</Text>
      </View>
      {!loading && (
        <MaterialIcons name="chevron-right" size={22} color={colors.textMuted} />
      )}
    </Pressable>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
  },
  pressed: { opacity: 0.88 },
  loading: { opacity: 0.7 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: c.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: { flex: 1, gap: 2 },
  title: {
    color: c.text,
    fontSize: font.sm,
    fontWeight: '600',
  },
  subtitle: {
    color: c.textMuted,
    fontSize: font.sm,
  },
});
}


