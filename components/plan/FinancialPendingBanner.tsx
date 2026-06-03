import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { HomeTabCache } from '@/services/tab-prefetch';

type Props = {
  count: number;
  maxStaleness: HomeTabCache['pendingMaxStaleness'];
  onPress: () => void;
  onDismiss: () => void;
};

export function FinancialPendingBanner({
  count,
  maxStaleness,
  onPress,
  onDismiss,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const indicatorColor =
    maxStaleness === 'stale_60'
      ? colors.expense
      : maxStaleness === 'stale_30'
        ? colors.primary
        : colors.textMuted;

  const summary = `${count} ${count > 1 ? 'atualizações' : 'atualização'} aguardando`;

  return (
    <SurfaceCard style={[styles.card, { borderColor: `${indicatorColor}55` }]}>
      <View style={styles.row}>
        <Pressable
          style={styles.tapArea}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Pendências financeiras, ${summary}`}
        >
          <View style={[styles.iconWrap, { backgroundColor: `${indicatorColor}1A` }]}>
            <MaterialIcons name="schedule" size={18} color={indicatorColor} />
          </View>
          <Text style={styles.text} numberOfLines={1} ellipsizeMode="tail">
            <Text style={styles.title}>Pendências financeiras</Text>
            <Text style={styles.meta}> · {summary}</Text>
          </Text>
        </Pressable>
        <Pressable
          onPress={onDismiss}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Ocultar aviso de pendências"
          style={styles.dismissBtn}
        >
          <MaterialIcons name="close" size={18} color={colors.textSubtle} />
        </Pressable>
      </View>
    </SurfaceCard>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      marginBottom: spacing.sm,
      borderWidth: 1,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    tapArea: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      minWidth: 0,
    },
    iconWrap: {
      width: 32,
      height: 32,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: {
      flex: 1,
      fontSize: font.sm,
      lineHeight: 18,
    },
    title: {
      color: c.text,
      fontWeight: '600',
    },
    meta: {
      color: c.textMuted,
      fontWeight: '400',
    },
    dismissBtn: {
      padding: spacing.xs,
      marginRight: -spacing.xs,
    },
  });
}
