import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, font, radius, spacing } from '@/constants/theme';
import { haptic } from '@/utils/haptics';

type Props = {
  onPress: () => void;
  loading?: boolean;
};

/**
 * Ação secundária para buscar valor/nome na consulta pública da nota.
 */
export function SefazRefetchCta({ onPress, loading }: Props) {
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

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  pressed: { opacity: 0.88 },
  loading: { opacity: 0.7 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: 'rgba(139,147,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: { flex: 1, gap: 2 },
  title: {
    color: colors.text,
    fontSize: font.sm,
    fontWeight: '600',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: font.sm,
  },
});
