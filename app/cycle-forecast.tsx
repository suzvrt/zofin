import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Stack } from 'expo-router';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { SurfaceCard } from '@/components/SurfaceCard';
import { FinancialThermometer } from '@/components/FinancialThermometer';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { getCycleForecast } from '@/services/financial-cycle/forecast';
import { getCycleHistoricalInsights } from '@/services/financial-cycle/historical-insights';
import { getCycleBudgetSnapshot } from '@/services/salary-cycle';
import type { CycleForecast } from '@/services/financial-cycle/forecast';
import type { CycleHistoricalInsight } from '@/services/financial-cycle/historical-insights';
import type { DynamicBudgetSnapshot } from '@/types';
import { formatCurrency } from '@/utils/format';

export default function CycleForecastScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const [forecast, setForecast] = useState<CycleForecast>(() => getCycleForecast());
  const [insights, setInsights] = useState<CycleHistoricalInsight>(() =>
    getCycleHistoricalInsights()
  );
  const [snapshot, setSnapshot] = useState<DynamicBudgetSnapshot | null>(() =>
    getCycleBudgetSnapshot()
  );

  const load = useCallback(() => {
    setForecast(getCycleForecast());
    setInsights(getCycleHistoricalInsights());
    setSnapshot(getCycleBudgetSnapshot());
  }, []);

  useFocusEffect(load);

  return (
    <>
      <Stack.Screen options={{ title: 'Previsão do ciclo' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <SurfaceCard style={styles.card}>
            <Text style={styles.sectionLabel}>Projeção</Text>
            <Text style={styles.message}>{forecast.message}</Text>
            {forecast.configured && (
              <View style={styles.numbers}>
                <Text style={styles.numberLine}>
                  {forecast.projectedSurplus >= 0 ? 'Sobra estimada: ' : 'Déficit estimado: '}
                  <Text
                    style={{
                      fontWeight: '700',
                      color:
                        forecast.projectedSurplus >= 0
                          ? colors.income
                          : colors.expense,
                    }}
                  >
                    {formatCurrency(Math.abs(forecast.projectedSurplus))}
                  </Text>
                </Text>
                {forecast.savingsGoal > 0 && (
                  <Text
                    style={[
                      styles.savingsLine,
                      {
                        color: forecast.onTrackForSavings
                          ? colors.income
                          : colors.expense,
                      },
                    ]}
                  >
                    Meta de poupança:{' '}
                    {forecast.onTrackForSavings ? 'no caminho' : 'atenção'} (
                    {formatCurrency(forecast.projectedSavings)} projetados)
                  </Text>
                )}
              </View>
            )}
          </SurfaceCard>

          {snapshot && (
            <SurfaceCard style={styles.card}>
              <Text style={styles.sectionLabel}>Ritmo atual</Text>
              <FinancialThermometer snapshot={snapshot} period="cycle" />
            </SurfaceCard>
          )}

          {insights.configured && (
            <SurfaceCard style={styles.card}>
              <Text style={styles.sectionLabel}>Padrões recentes</Text>
              <Text style={styles.insightText}>{insights.message}</Text>
              {insights.medianDailySpend > 0 && (
                <Text style={styles.insightMeta}>
                  Mediana: {formatCurrency(insights.medianDailySpend)}/dia
                </Text>
              )}
            </SurfaceCard>
          )}

          <Text style={styles.disclaimer}>
            Projeções são estimativas locais com base no seu ritmo atual — não garantem
            resultado futuro.
          </Text>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  card: { padding: spacing.md, gap: spacing.md },
  sectionLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  message: { color: c.text, fontSize: font.md, lineHeight: 22 },
  numbers: { gap: spacing.sm },
  numberLine: { color: c.text, fontSize: font.md },
  savingsLine: { fontSize: font.md, fontWeight: '600' },
  insightText: { color: c.text, fontSize: font.md, lineHeight: 22 },
  insightMeta: { color: c.textSubtle, fontSize: font.sm },
  disclaimer: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 20,
    marginTop: spacing.sm,
  },
});
}


