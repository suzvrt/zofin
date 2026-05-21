import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/Card';
import { colors, font, spacing } from '@/constants/theme';
import type { SalaryCycleDashboard } from '@/types/salary-cycle';
import { formatCurrency, formatFullDate } from '@/utils/format';

type Props = {
  dashboard: SalaryCycleDashboard;
  onConfigure: () => void;
};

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

const metricStyles = StyleSheet.create({
  line: { gap: spacing.xs },
  label: {
    color: colors.textMuted,
    fontSize: font.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: { color: colors.text, fontSize: font.lg, fontWeight: '600' },
  hint: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
});

export function SalaryCycleHomeSection({ dashboard, onConfigure }: Props) {
  const router = useRouter();

  if (!dashboard.configured || !dashboard.cycle) {
    return (
      <Pressable onPress={onConfigure}>
        <Card style={styles.setupCard}>
          <MaterialIcons name="calendar-today" size={28} color={colors.primary} />
          <View style={styles.setupText}>
            <Text style={styles.setupTitle}>Configure seu ciclo salarial</Text>
            <Text style={styles.setupHint}>
              Informe o dia em que você recebe para ver quanto ainda pode gastar até o
              próximo pagamento.
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors.textSubtle} />
        </Card>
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
      <Card style={styles.heroCard}>
        <Pressable
          style={styles.heroHeader}
          onPress={onConfigure}
          hitSlop={8}
        >
          <View style={styles.heroHeaderText}>
            <Text style={styles.heroLabel}>Disponível até o próximo salário</Text>
            <Text style={styles.cycleMeta}>
              Ciclo {cycleRange} · próximo {formatFullDate(cycle.nextPayDate)}
            </Text>
          </View>
          <MaterialIcons name="settings" size={20} color={colors.textSubtle} />
        </Pressable>

        <Text style={[styles.heroValue, { color: availableColor }]}>
          {formatCurrency(available)}
        </Text>

        <View style={styles.breakdown}>
          <MetricLine
            label="Salário restante"
            value={formatCurrency(dashboard.salaryRemaining)}
            hint={`${formatCurrency(dashboard.lastSalaryAmount)} ${salaryHint.toLowerCase()} − ${formatCurrency(dashboard.cycleExpenses)} gastos`}
          />
          <View style={styles.divider} />
          <Pressable
            style={({ pressed }) => [
              styles.accountsPressable,
              pressed && styles.accountsPressed,
            ]}
            onPress={() => router.push('/salary-cycle-bills')}
          >
            <View style={styles.accountsRow}>
              <View style={metricStyles.line}>
                <Text style={metricStyles.label}>Contas até o próximo salário</Text>
                <Text style={[metricStyles.value, { color: colors.expense }]}>
                  {pendingSummary}
                </Text>
                <Text style={metricStyles.hint}>Ver vencimentos, valores e status</Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.textSubtle} />
            </View>
          </Pressable>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md, marginBottom: spacing.md },
  setupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  setupText: { flex: 1, gap: spacing.xs },
  setupTitle: { color: colors.text, fontSize: font.lg, fontWeight: '600' },
  setupHint: { color: colors.textMuted, fontSize: font.sm, lineHeight: 20 },
  heroCard: {
    padding: spacing.lg,
    gap: spacing.md,
    borderColor: colors.primaryMuted,
    backgroundColor: colors.surface,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroHeaderText: { flex: 1, gap: spacing.xs },
  heroLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  cycleMeta: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
  heroValue: {
    fontSize: font.xxxl,
    fontWeight: '700',
    letterSpacing: -1,
  },
  breakdown: { gap: spacing.md },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  sectionTag: {
    color: colors.textMuted,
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
