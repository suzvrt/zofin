import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { EntradaInsight } from '@/services/purchase-simulator';
import { formatCurrency } from '@/utils/format';

type Props = {
  insight: EntradaInsight;
};

export function EntradaOptimizerCard({ insight }: Props) {
  const styles = useThemedStyles(createStyles);

  return (
    <SurfaceCard style={styles.card}>
      <Text style={styles.title}>Quanto de entrada vale a pena?</Text>
      <View style={styles.highlight}>
        <Text style={styles.highlightLabel}>Menor custo real</Text>
        <Text style={styles.highlightValue}>
          {formatCurrency(insight.optimalRealCost)}
        </Text>
        <Text style={styles.highlightMeta}>
          com entrada de {formatCurrency(insight.optimalDownPayment)} (~
          {formatPercent(insight.optimalDownPaymentPercent)}% da etiqueta)
        </Text>
      </View>
      <View style={styles.compare}>
        <Text style={styles.compareLine}>
          Sem entrada: {formatCurrency(insight.realCostAtZero)}
        </Text>
        <Text style={styles.compareLine}>
          Com entrada ótima: {formatCurrency(insight.optimalRealCost)}
          {insight.savingsVsZero > 0.01
            ? ` (−${formatCurrency(insight.savingsVsZero)})`
            : ''}
        </Text>
      </View>
      <Text style={styles.note}>{insight.marginalNote}</Text>
    </SurfaceCard>
  );
}

function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return rounded % 1 === 0 ? String(Math.round(rounded)) : rounded.toFixed(1).replace('.', ',');
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: { padding: spacing.md, gap: spacing.md },
    title: { color: c.text, fontSize: font.lg, fontWeight: '700' },
    highlight: { gap: spacing.xs },
    highlightLabel: { color: c.textMuted, fontSize: font.sm, fontWeight: '600' },
    highlightValue: { color: c.primaryEmphasis, fontSize: font.xxl, fontWeight: '800' },
    highlightMeta: { color: c.text, fontSize: font.md },
    compare: { gap: spacing.xs },
    compareLine: { color: c.textMuted, fontSize: font.md },
    note: { color: c.text, fontSize: font.md, lineHeight: 21 },
  });
}
