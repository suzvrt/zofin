import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { PayableItem } from '@/types/payables';
import { formatCurrency, formatFullDate } from '@/utils/format';

const PREVIEW_MAX = 3;

type Props = {
  items: PayableItem[];
  onPressItem?: (item: PayableItem) => void;
  onPressSeeAll: () => void;
};

export function UpcomingObligationsSection({items,
  onPressItem,
  onPressSeeAll,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const pending = items.filter((p) => p.status !== 'paid').slice(0, PREVIEW_MAX);

  if (pending.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>Próximos compromissos</Text>
        <Pressable onPress={onPressSeeAll} hitSlop={8}>
          <Text style={styles.seeAll}>Ver todos</Text>
        </Pressable>
      </View>
      <SurfaceCard style={styles.card}>
        {pending.map((item, index) => {
          const row = (
            <>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.rowMeta}>
                  {formatFullDate(item.dueDate)}
                </Text>
              </View>
              <Text style={styles.rowAmount}>{formatCurrency(item.amount)}</Text>
            </>
          );

          return onPressItem ? (
            <Pressable
              key={item.id}
              onPress={() => onPressItem(item)}
              style={[styles.row, index > 0 && styles.rowBorder]}
            >
              {row}
            </Pressable>
          ) : (
            <View
              key={item.id}
              style={[styles.row, index > 0 && styles.rowBorder]}
            >
              {row}
            </View>
          );
        })}
      </SurfaceCard>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  section: { marginBottom: spacing.md, gap: spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  seeAll: { color: c.primary, fontSize: font.sm, fontWeight: '600' },
  card: { padding: 0, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    gap: spacing.md,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { color: c.text, fontSize: font.md, fontWeight: '500' },
  rowMeta: { color: c.textSubtle, fontSize: font.sm },
  rowAmount: { color: c.expense, fontSize: font.md, fontWeight: '600' },
});
}


