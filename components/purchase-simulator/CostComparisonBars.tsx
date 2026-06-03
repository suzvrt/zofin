import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { ScenarioId, ScenarioOutcome } from '@/services/purchase-simulator';
import { formatCurrency } from '@/utils/format';

import { getScenarioColors, SCENARIO_LABELS } from './labels';

type Props = {
  scenarios: ScenarioOutcome[];
  winnerId: ScenarioId;
};

const MIN_BAR_FRACTION = 0.08;

export function CostComparisonBars({scenarios, winnerId }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const applicable = useMemo(
    () => scenarios.filter((s) => s.applicable),
    [scenarios]
  );

  const maxCost = useMemo(
    () => Math.max(...applicable.map((s) => s.realCost), 1),
    [applicable]
  );

  const scenarioColors = useMemo(() => getScenarioColors(colors), [colors]);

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
          const barColor = isWinner ? colors.primaryEmphasis : scenarioColors[scenario.id];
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

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.md },
  title: { color: c.text, fontSize: font.lg, fontWeight: '700' },
  bars: { gap: spacing.md },
  barRow: { gap: spacing.xs },
  barHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barLabel: { color: c.textMuted, fontSize: font.md },
  barValue: { color: c.text, fontSize: font.md, fontWeight: '700' },
  barValueWinner: { color: c.primaryEmphasis },
  track: {
    height: 14,
    borderRadius: radius.sm,
    backgroundColor: c.card,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.sm },
  caption: { color: c.textSubtle, fontSize: font.sm },
});
}

