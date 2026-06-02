import React, { useCallback, useMemo, useState } from 'react';
import {
  type LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LineChart } from 'react-native-gifted-charts';

import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { ScenarioOutcome } from '@/services/purchase-simulator';
import { formatCurrency } from '@/utils/format';

import { SCENARIO_COLORS } from './labels';

const CHART_HEIGHT = 200;

type Props = {
  /** Cenários parcelados (sem juros e com juros). À vista é ignorado (saldo zero). */
  scenarios: ScenarioOutcome[];
};

export function BalanceEvolutionChart({scenarios }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const [plotWidth, setPlotWidth] = useState(0);

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const next = Math.floor(event.nativeEvent.layout.width);
    if (next > 0) setPlotWidth((prev) => (prev === next ? prev : next));
  }, []);

  const semJuros = scenarios.find((s) => s.id === 'parcelado_sem_juros');
  const comJuros = scenarios.find((s) => s.id === 'parcelado_com_juros');

  const { data, data2, maxValue } = useMemo(() => {
    const a = (semJuros?.monthlyBalances ?? []).map((value) => ({ value }));
    const b = (comJuros?.monthlyBalances ?? []).map((value) => ({ value }));
    const peak = Math.max(
      ...(semJuros?.monthlyBalances ?? [0]),
      ...(comJuros?.monthlyBalances ?? [0]),
      1
    );
    return { data: a, data2: b, maxValue: peak * 1.1 };
  }, [semJuros, comJuros]);

  const hasBalance = maxValue > 1.1;

  if (!hasBalance || data.length < 2) {
    return (
      <SurfaceCard style={styles.card}>
        <Text style={styles.title}>Saldo investido mês a mês</Text>
        <Text style={styles.empty}>
          Sem capital investido para projetar. Informe um valor disponível em conta
          para ver a evolução do saldo.
        </Text>
      </SurfaceCard>
    );
  }

  return (
    <SurfaceCard style={styles.card}>
      <Text style={styles.title}>Saldo investido mês a mês</Text>
      <View style={styles.legend}>
        <LegendItem color={SCENARIO_COLORS.parcelado_sem_juros} label="Sem juros" />
        <LegendItem color={SCENARIO_COLORS.parcelado_com_juros} label="Com juros" />
      </View>
      <View style={styles.chartWrap} onLayout={onLayout}>
        {plotWidth > 0 ? (
          <LineChart
            data={data}
            data2={data2}
            parentWidth={plotWidth}
            adjustToWidth
            height={CHART_HEIGHT}
            isAnimated={false}
            color1={SCENARIO_COLORS.parcelado_sem_juros}
            color2={SCENARIO_COLORS.parcelado_com_juros}
            thickness1={2}
            thickness2={2}
            hideDataPoints
            yAxisColor={colors.border}
            xAxisColor={colors.border}
            yAxisTextStyle={styles.axis}
            hideRules
            noOfSections={4}
            maxValue={maxValue}
            backgroundColor="transparent"
            initialSpacing={8}
            endSpacing={8}
            yAxisLabelWidth={0}
            hideYAxisText
          />
        ) : null}
      </View>
      <Text style={styles.caption}>
        Pico investido: {formatCurrency((maxValue / 1.1))}. O saldo cai conforme as
        parcelas são debitadas.
      </Text>
    </SurfaceCard>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.sm },
  title: { color: c.text, fontSize: font.lg, fontWeight: '700' },
  legend: { flexDirection: 'row', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { color: c.textMuted, fontSize: font.sm },
  chartWrap: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: radius.md,
    minHeight: CHART_HEIGHT,
  },
  axis: { color: c.textSubtle, fontSize: 10 },
  caption: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  empty: { color: c.textMuted, fontSize: font.md, lineHeight: 20 },
});
}

