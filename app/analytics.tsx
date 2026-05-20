import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { CategoryPieChart } from '@/components/analytics/CategoryPieChart';
import { PeriodFilter } from '@/components/analytics/PeriodFilter';
import { TopCategoriesList } from '@/components/analytics/TopCategoriesList';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { GoalProgressBar } from '@/components/GoalProgressBar';
import { colors, font, spacing } from '@/constants/theme';
import { formatPeriodRange } from '@/services/analytics-helpers/period';
import { getSpendingDashboard } from '@/services/analytics-services';
import type { PeriodPresetId } from '@/types/analytics';
import { formatCurrency } from '@/utils/format';

export default function AnalyticsScreen() {
  const router = useRouter();
  const [preset, setPreset] = useState<PeriodPresetId>('current_month');
  const [dashboard, setDashboard] = useState(() =>
    getSpendingDashboard('current_month')
  );

  const load = useCallback(() => {
    setDashboard(getSpendingDashboard(preset));
  }, [preset]);

  useEffect(() => {
    setDashboard(getSpendingDashboard(preset));
  }, [preset]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const periodLabel = useMemo(
    () => formatPeriodRange(dashboard.period),
    [dashboard.period]
  );

  const hasSpending = dashboard.totalSpent > 0;
  const hasGoals = dashboard.goals.length > 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Gastos</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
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

        <Card style={styles.section}>
          <Text style={styles.sectionLabel}>Por categoria</Text>
          <CategoryPieChart
            categories={dashboard.chartCategories}
            total={dashboard.totalSpent}
          />
        </Card>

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
            <Card style={styles.goalsCard}>
              {dashboard.goals.map((p) => (
                <GoalProgressBar key={p.goal.id} progress={p} />
              ))}
            </Card>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  title: {
    flex: 1,
    color: colors.text,
    fontSize: font.lg,
    fontWeight: '600',
    textAlign: 'center',
  },
  headerSpacer: { width: 24 },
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
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  heroValue: {
    color: colors.text,
    fontSize: font.xxxl,
    fontWeight: '700',
    letterSpacing: -1,
  },
  heroRange: {
    color: colors.textSubtle,
    fontSize: font.sm,
  },
  section: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  block: { gap: spacing.md },
  sectionLabel: {
    color: colors.textMuted,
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
    color: colors.textSubtle,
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
    borderTopColor: colors.border,
  },
  manageGoalsText: {
    color: colors.textMuted,
    fontSize: font.md,
  },
  footnote: {
    color: colors.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
    marginTop: spacing.sm,
  },
});
