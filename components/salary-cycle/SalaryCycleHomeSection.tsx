import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { RollingCurrencyCounter } from '@/components/RollingCurrencyCounter';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { SalaryCycleDashboard } from '@/types/salary-cycle';
import { formatCurrency, formatFullDate } from '@/utils/format';

type Props = {
  dashboard: SalaryCycleDashboard;
  onConfigure: () => void;
};

function createMetricStyles(c: ThemeColors) {
  return StyleSheet.create({
    line: { gap: spacing.xs },
    label: {
      color: c.textMuted,
      fontSize: font.sm,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    value: { color: c.text, fontSize: font.lg, fontWeight: '600' },
    hint: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  });
}

function MetricLine({
  label,
  value,
  valueColor,
  hint,
}: {
  label: string;
  value: string;
  valueColor?: string;
  hint?: string;
}) {
  const metricStyles = useThemedStyles(createMetricStyles);
  return (
    <View style={metricStyles.line}>
      <Text style={metricStyles.label}>{label}</Text>
      <Text style={[metricStyles.value, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
      {hint ? <Text style={metricStyles.hint}>{hint}</Text> : null}
    </View>
  );
}

function pendingSummaryLabel(count: number): string {
  if (count === 1) return '1 pendente';
  return `${count} pendentes`;
}

export function SalaryCycleHomeSection({dashboard, onConfigure }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const router = useRouter();
  const { glassEnabled, dividerColor } = useGlassScreen();
  const appStateRef = useRef(AppState.currentState);
  const [counterAnimKey, setCounterAnimKey] = useState(1);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (
        /inactive|background/.test(prevState) &&
        nextState === 'active'
      ) {
        setCounterAnimKey((key) => key + 1);
      }
    });
    return () => subscription.remove();
  }, []);

  if (!dashboard.configured || !dashboard.cycle) {
    return (
      <Pressable onPress={onConfigure}>
        <SurfaceCard style={styles.setupCard}>
          <MaterialIcons name="calendar-today" size={28} color={colors.primary} />
          <View style={styles.setupText}>
            <Text style={styles.setupTitle}>Configure seu ciclo salarial</Text>
            <Text style={styles.setupHint}>
              Informe o dia em que você recebe para ver quanto ainda pode gastar até o
              próximo pagamento.
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors.textSubtle} />
        </SurfaceCard>
      </Pressable>
    );
  }

  const { cycle, settings } = dashboard;
  const available = dashboard.availableUntilNextSalary;
  const availableColor = available >= 0 ? colors.income : colors.expense;
  const incomeLabel = settings?.incomeLabel ?? 'Salário';
  const cycleRange = `${formatFullDate(cycle.cycleStart)} → ${formatFullDate(cycle.cycleEnd)}`;

  const salaryHint =
    dashboard.lastSalarySource === 'recorded'
      ? `${incomeLabel} no ciclo`
      : dashboard.lastSalarySource === 'average'
        ? `${incomeLabel} (média configurada)`
        : 'Registre seu salário no ciclo';

  const pendingSummary = `${pendingSummaryLabel(dashboard.pendingObligationsCount)} • ${formatCurrency(dashboard.pendingObligationsTotal)}`;

  return (
    <View style={styles.block}>
      <Pressable onPress={onConfigure}>
        <SurfaceCard
          variant="elevated"
          style={[
            styles.heroCard,
            !glassEnabled && styles.heroCardSolid,
          ]}
        >
          <View style={styles.heroHeader}>
            <View style={styles.heroHeaderText}>
              <Text style={styles.heroLabel}>Disponível até o próximo salário</Text>
              <Text style={styles.cycleMeta}>
                Ciclo {cycleRange} · próximo {formatFullDate(cycle.nextPayDate)}
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={20} color={colors.textSubtle} />
          </View>

        <RollingCurrencyCounter
          value={available}
          color={availableColor}
          animationKey={counterAnimKey}
        />

        <View style={styles.breakdown}>
          <MetricLine
            label="Salário restante"
            value={formatCurrency(dashboard.salaryRemaining)}
            hint={`${formatCurrency(dashboard.lastSalaryAmount)} ${salaryHint.toLowerCase()} − ${formatCurrency(dashboard.cycleExpenses)} gastos`}
          />
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />
          <Pressable
            style={({ pressed }) => [
              styles.accountsPressable,
              pressed && styles.accountsPressed,
            ]}
            onPress={() => router.push('/(tabs)/bills')}
          >
            <View style={styles.accountsRow}>
              <MetricLine
                label="Contas até o próximo salário"
                value={pendingSummary}
                valueColor={colors.expense}
                hint="Ver vencimentos, valores e status"
              />
              <MaterialIcons name="chevron-right" size={22} color={colors.textSubtle} />
            </View>
          </Pressable>
        </View>
        </SurfaceCard>
      </Pressable>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  block: { gap: spacing.md, marginBottom: spacing.md },
  setupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  setupText: { flex: 1, gap: spacing.xs },
  setupTitle: { color: c.text, fontSize: font.lg, fontWeight: '600' },
  setupHint: { color: c.textMuted, fontSize: font.sm, lineHeight: 20 },
  heroCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  heroCardSolid: {
    borderColor: c.primaryMuted,
    backgroundColor: c.surface,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroHeaderText: { flex: 1, gap: spacing.xs },
  heroLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  cycleMeta: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  breakdown: { gap: spacing.md },
  divider: {
    height: 1,
  },
  sectionTag: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  accountsPressable: {
    marginHorizontal: -spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: 8,
  },
  accountsPressed: { opacity: 0.85 },
  accountsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
}


