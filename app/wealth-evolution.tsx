import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';

import { RollingCurrencyCounter } from '@/components/RollingCurrencyCounter';
import { WealthLineChart } from '@/components/wealth/WealthLineChart';
import { WealthPeriodFilter } from '@/components/wealth/WealthPeriodFilter';
import { WealthSplitCollapsible } from '@/components/wealth/WealthSplitCollapsible';
import { WealthViewModePicker } from '@/components/wealth/WealthViewModePicker';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { PressableCard } from '@/components/PressableCard';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { useWealthScreenData } from '@/hooks/useWealthScreenData';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { formatCurrency } from '@/utils/format';
import type { WealthPeriodId, WealthViewMode } from '@/types/wealth';

function formatGrowthPct(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1).replace('.', ',')}%`;
}

function createMetricStyles(c: ThemeColors) {
  return StyleSheet.create({
    row: { gap: spacing.xs },
    label: {
      color: c.textMuted,
      fontSize: font.sm,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    value: {
      color: c.text,
      fontSize: font.lg,
      fontWeight: '700',
    },
  });
}

const GrowthMetric = React.memo(function GrowthMetric({
  label,
  text,
  valueColor,
}: {
  label: string;
  text: string;
  valueColor?: string;
}) {
  const metricStyles = useThemedStyles(createMetricStyles);
  return (
    <View style={metricStyles.row}>
      <Text style={metricStyles.label}>{label}</Text>
      <Text style={[metricStyles.value, valueColor ? { color: valueColor } : null]}>
        {text}
      </Text>
    </View>
  );
});

export default function WealthEvolutionScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { scrollStyle, dividerColor, ScreenBackdrop } = useGlassScreen();
  const [viewMode, setViewMode] = useState<WealthViewMode>('total');
  const [period, setPeriod] = useState<WealthPeriodId>('30d');
  const { series, transition } = useWealthScreenData(viewMode, period);

  const { metrics, points } = series;

  const growthColor = useMemo(
    () => (metrics.absoluteGrowth >= 0 ? colors.income : colors.expense),
    [metrics.absoluteGrowth]
  );

  const modeLabel = useMemo(() => {
    switch (viewMode) {
      case 'liquid':
        return 'Dinheiro disponível';
      case 'investments':
        return 'Investimentos';
      default:
        return 'Patrimônio total';
    }
  }, [viewMode]);

  const growthTexts = useMemo(
    () => ({
      absolute: `${metrics.absoluteGrowth >= 0 ? '+' : ''}${formatCurrency(metrics.absoluteGrowth)}`,
      percent: formatGrowthPct(metrics.percentGrowth),
    }),
    [metrics.absoluteGrowth, metrics.percentGrowth]
  );

  const showSplit = viewMode === 'total' && metrics.currentValue > 0;

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Evolução Patrimonial',
        }}
      />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.subtitle}>
            Patrimônio acumulado · saldo real em contas + investimentos
          </Text>

          <WealthViewModePicker value={viewMode} onChange={setViewMode} />

          <SurfaceCard variant="elevated" style={styles.heroCard}>
            <Text style={styles.heroLabel}>{modeLabel}</Text>

            <RollingCurrencyCounter
              value={metrics.currentValue}
              fromValue={transition.fromHeroValue}
              color={colors.text}
              animationKey={transition.counterAnimKey}
            />

            <View style={[styles.divider, { backgroundColor: dividerColor }]} />

            <View style={styles.metricsGrid}>
              <GrowthMetric
                label="Crescimento no período"
                text={growthTexts.absolute}
                valueColor={growthColor}
              />
              <GrowthMetric
                label="Variação percentual"
                text={growthTexts.percent}
                valueColor={growthColor}
              />
            </View>

            <WealthSplitCollapsible
              visible={showSplit}
              liquidShare={metrics.liquidShare}
              investmentsShare={metrics.investmentsShare}
              dividerColor={dividerColor}
            />
          </SurfaceCard>

          <WealthPeriodFilter value={period} onChange={setPeriod} />

          <SurfaceCard style={styles.chartCard}>
            <WealthLineChart points={points} />
          </SurfaceCard>

          <PressableCard onPress={() => router.push('/cashflow')}>
            <View style={styles.linkRow}>
              <View style={styles.linkText}>
                <Text style={styles.linkTitle}>Fluxo projetado</Text>
                <Text style={styles.linkHint}>
                  Obrigações futuras, receitas previstas e horizonte de caixa
                </Text>
              </View>
              <MaterialIcons
                name="chevron-right"
                size={22}
                color={colors.textMuted}
              />
            </View>
          </PressableCard>

          <Text style={styles.footnote}>
            Não inclui limite de cartão, faturas futuras, metas ou receitas
            previstas. Cálculos 100% locais.
          </Text>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
    gap: spacing.md,
  },
  subtitle: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
  },
  heroCard: { gap: spacing.md },
  heroLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  divider: { height: 1 },
  metricsGrid: { gap: spacing.md },
  chartCard: {
    paddingVertical: spacing.md,
    overflow: 'hidden',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  linkText: { flex: 1, gap: spacing.xs },
  linkTitle: {
    color: c.text,
    fontSize: font.lg,
    fontWeight: '600',
  },
  linkHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
  },
  footnote: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
}


