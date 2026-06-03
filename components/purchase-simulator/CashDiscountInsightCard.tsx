import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { CashDiscountInsight } from '@/services/purchase-simulator';
import { formatCurrency } from '@/utils/format';

type Props = {
  insight: CashDiscountInsight;
};

export function CashDiscountInsightCard({ insight }: Props) {
  const styles = useThemedStyles(createStyles);

  return (
    <SurfaceCard style={styles.card}>
      <Text style={styles.title}>À vista: quanto de desconto precisa?</Text>
      {!insight.cashWinsAtListPrice ? (
        <View style={styles.metrics}>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Preço máximo à vista</Text>
            <Text style={styles.metricValue}>
              {formatCurrency(insight.maxCashPriceToTie)}
            </Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Desconto mínimo (piso financeiro)</Text>
            <Text style={styles.metricValue}>
              ~{formatPercent(insight.minDiscountPercentToTie)}%
            </Text>
          </View>
        </View>
      ) : null}
      {insight.summaryLines.map((line, i) => (
        <Text key={i} style={styles.line}>
          {line}
        </Text>
      ))}
    </SurfaceCard>
  );
}

function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return rounded % 1 === 0 ? String(Math.round(rounded)) : rounded.toFixed(1).replace('.', ',');
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: { padding: spacing.md, gap: spacing.sm },
    title: { color: c.text, fontSize: font.lg, fontWeight: '700' },
    metrics: { gap: spacing.xs },
    metricRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    metricLabel: { color: c.textMuted, fontSize: font.md, flex: 1, paddingRight: spacing.sm },
    metricValue: { color: c.primaryEmphasis, fontSize: font.md, fontWeight: '700' },
    line: { color: c.text, fontSize: font.md, lineHeight: 21 },
  });
}
