import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Stack } from 'expo-router';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { CategoryPieChart } from '@/components/analytics/CategoryPieChart';
import { PeriodFilter } from '@/components/analytics/PeriodFilter';
import { TopCategoriesList } from '@/components/analytics/TopCategoriesList';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import { GoalProgressBar } from '@/components/GoalProgressBar';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { formatPeriodRange } from '@/services/analytics-helpers/period';
import { getSpendingDashboard } from '@/services/analytics-services';
import type { PeriodPresetId, SpendingDashboard } from '@/types/analytics';
import { formatCurrency } from '@/utils/format';

export default function AnalyticsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const [preset, setPreset] = useState<PeriodPresetId>('active_cycle');
  const [dashboard, setDashboard] = useState<SpendingDashboard | null>(null);

  useFocusEffect(
    useCallback(() => {
      setDashboard(getSpendingDashboard(preset));
    }, [preset])
  );

  const periodLabel = useMemo(
    () => (dashboard ? formatPeriodRange(dashboard.period) : ''),
    [dashboard]
  );

  if (!dashboard) {
    return (
      <>
        <Stack.Screen options={{ title: 'Gastos' }} />
        <ScreenContainer>
          {ScreenBackdrop ? <ScreenBackdrop /> : null}
        </ScreenContainer>
      </>
    );
  }

  const hasSpending = dashboard.totalSpent > 0;
  const hasGoals = dashboard.goals.length > 0;

  return (
    <>
      <Stack.Screen options={{ title: 'Gastos' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>Total no período</Text>
          <Text style={styles.heroValue}>
            {formatCurrency(dashboard.totalSpent)}
          </Text>
          <Text style={styles.heroRange}>{periodLabel}</Text>
        </View>

        <PeriodFilter value={preset} onChange={setPreset} />

        <SurfaceCard style={styles.section}>
          <Text style={styles.sectionLabel}>Por categoria</Text>
          <CategoryPieChart
            categories={dashboard.chartCategories}
            total={dashboard.totalSpent}
          />
        </SurfaceCard>

        {hasSpending && dashboard.topCategories.length > 0 && (
          <View style={styles.block}>
            <Text style={styles.sectionLabel}>Principais categorias</Text>
            <TopCategoriesList
              categories={dashboard.topCategories}
              total={dashboard.totalSpent}
            />
          </View>
        )}

        {!hasSpending && (
          <EmptyState
            icon="pie-chart"
            message="Nenhum gasto registrado"
            subtitle="Despesas em conta e compras no cartão aparecem aqui."
          />
        )}

        {hasGoals ? (
          <View style={styles.block}>
            <View style={styles.goalsHeader}>
              <Text style={styles.sectionLabel}>Metas</Text>
              {dashboard.goalsReferenceCurrentMonth && (
                <Text style={styles.goalsNote}>mês atual</Text>
              )}
            </View>
            <SurfaceCard style={styles.goalsCard}>
              {dashboard.goals.map((p) => (
                <GoalProgressBar key={p.goal.id} progress={p} />
              ))}
            </SurfaceCard>
            <Pressable
              style={styles.manageGoals}
              onPress={() => router.push('/budget')}
            >
              <Text style={styles.manageGoalsText}>Gerenciar metas</Text>
              <MaterialIcons name="chevron-right" size={18} color={colors.textSubtle} />
            </Pressable>
          </View>
        ) : (
          <Pressable
            style={styles.manageGoalsStandalone}
            onPress={() => router.push('/budget')}
          >
            <Text style={styles.manageGoalsText}>Definir metas de gastos</Text>
            <MaterialIcons name="chevron-right" size={18} color={colors.textSubtle} />
          </Pressable>
        )}

        <Text style={styles.footnote}>
          Considera despesas em conta e compras no cartão na data de cada parcela.
          Pagamentos de fatura e transferências não entram.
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
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  hero: {
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  heroLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  heroValue: {
    color: c.text,
    fontSize: font.xxxl,
    fontWeight: '700',
    letterSpacing: -1,
  },
  heroRange: {
    color: c.textSubtle,
    fontSize: font.sm,
  },
  section: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  block: { gap: spacing.md },
  sectionLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  goalsHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  goalsNote: {
    color: c.textSubtle,
    fontSize: font.sm,
  },
  goalsCard: {
    padding: spacing.md,
    gap: spacing.md,
  },
  manageGoals: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  manageGoalsStandalone: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  manageGoalsText: {
    color: c.textMuted,
    fontSize: font.md,
  },
  footnote: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
    marginTop: spacing.sm,
  },
});
}

