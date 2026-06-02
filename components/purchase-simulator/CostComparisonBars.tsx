import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components/SurfaceCard';
import { colors, font, radius, spacing } from '@/constants/theme';
import type { ScenarioId, ScenarioOutcome } from '@/services/purchase-simulator';
import { formatCurrency } from '@/utils/format';

import { SCENARIO_COLORS, SCENARIO_LABELS } from './labels';

type Props = {
  scenarios: ScenarioOutcome[];
  winnerId: ScenarioId;
};

const MIN_BAR_FRACTION = 0.08;

export function CostComparisonBars({ scenarios, winnerId }: Props) {
  const applicable = useMemo(
    () => scenarios.filter((s) => s.applicable),
    [scenarios]
  );

  const maxCost = useMemo(
    () => Math.max(...applicable.map((s) => s.realCost), 1),
    [applicable]
  );

  return (
    <SurfaceCard style={styles.card}>
      <Text style={styles.title}>Custo real comparado</Text>
      <View style={styles.bars}>
        {applicable.map((scenario) => {
          const fraction = Math.max(
            MIN_BAR_FRACTION,
            scenario.realCost / maxCost
          );
          const isWinner = scenario.id === winnerId;
          const barColor = isWinner ? colors.primary : SCENARIO_COLORS[scenario.id];
          return (
            <View key={scenario.id} style={styles.barRow}>
              <View style={styles.barHeader}>
                <Text style={styles.barLabel}>{SCENARIO_LABELS[scenario.id]}</Text>
                <Text style={[styles.barValue, isWinner && styles.barValueWinner]}>
                  {formatCurrency(scenario.realCost)}
                </Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${fraction * 100}%`, backgroundColor: barColor },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
      <Text style={styles.caption}>Quanto menor a barra, melhor o negócio.</Text>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.md },
  title: { color: colors.text, fontSize: font.lg, fontWeight: '700' },
  bars: { gap: spacing.md },
  barRow: { gap: spacing.xs },
  barHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barLabel: { color: colors.textMuted, fontSize: font.md },
  barValue: { color: colors.text, fontSize: font.md, fontWeight: '700' },
  barValueWinner: { color: colors.primary },
  track: {
    height: 14,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.sm },
  caption: { color: colors.textSubtle, fontSize: font.sm },
});
