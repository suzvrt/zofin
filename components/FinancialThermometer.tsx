import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { DynamicBudgetSnapshot, SpendingPaceStatus } from '@/types/budgeting';
import { formatCurrency } from '@/utils/format';

type Props = {
  snapshot: DynamicBudgetSnapshot;
  compact?: boolean;
  /** Escopo do período exibido (padrão: mês civil). */
  period?: 'month' | 'cycle';
};

const PERIOD_LABELS = {
  month: {
    spent: 'Gasto no mês',
    variableBudget: 'Orçamento variável do mês',
  },
  cycle: {
    spent: 'Gasto no ciclo',
    variableBudget: 'Orçamento variável do ciclo',
  },
} as const;

function paceColors(colors: ThemeColors): Record<SpendingPaceStatus, string> {
  return {
    comfortable: colors.income,
    on_track: colors.primary,
    above_pace: colors.warning,
    over_budget: colors.expense,
  };
}

function PaceIndicator({ status }: { status: SpendingPaceStatus }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const color = paceColors(colors)[status];
  const levels =
    status === 'comfortable'
      ? 1
      : status === 'on_track'
        ? 2
        : status === 'above_pace'
          ? 3
          : 4;

  return (
    <View style={styles.paceBars}>
      {[1, 2, 3, 4].map((level) => (
        <View
          key={level}
          style={[
            styles.paceBar,
            {
              height: 6 + level * 4,
              backgroundColor: level <= levels ? color : colors.border,
              opacity: level <= levels ? 1 : 0.4,
            },
          ]}
        />
      ))}
    </View>
  );
}

export function FinancialThermometer({
  snapshot,
  compact,
  period = 'month',
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const labels = PERIOD_LABELS[period];
  const {
    dynamicDailyBudget,
    spentThisMonth,
    remainingMonthlyBudget,
    variableBudgetTotal,
    percentUsed,
    paceStatus,
    paceMessage,
    daysRemaining,
  } = snapshot;

  const fillPercent = useMemo(
    () => `${Math.min(percentUsed * 100, 100)}%`,
    [percentUsed]
  );
  const barColor = paceColors(colors)[paceStatus];
  const overBudget = remainingMonthlyBudget < 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <View style={styles.dailyBlock}>
          <Text style={styles.dailyLabel}>Meta diária atual</Text>
          <Text style={[styles.dailyValue, { color: barColor }]}>
            {formatCurrency(Math.max(0, dynamicDailyBudget))}
          </Text>
          <Text style={styles.dailyHint}>
            {dynamicDailyBudget <= 0
              ? 'Valor ajustado ao ritmo — orçamento diário esgotado'
              : daysRemaining === 1
                ? '1 dia restante no ciclo'
                : `${daysRemaining} dias restantes no ciclo`}
          </Text>
        </View>
        <PaceIndicator status={paceStatus} />
      </View>

      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              width: fillPercent as `${number}%`,
              backgroundColor: barColor,
            },
          ]}
        />
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{labels.spent}</Text>
          <Text style={styles.statValue}>{formatCurrency(spentThisMonth)}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statLabel}>
            {overBudget ? 'Acima do plano' : 'Ainda pode gastar'}
          </Text>
          <Text
            style={[
              styles.statValue,
              overBudget && { color: colors.expense },
            ]}
          >
            {formatCurrency(Math.abs(remainingMonthlyBudget))}
          </Text>
        </View>
      </View>

      {!compact && (
        <>
          <Text style={[styles.message, { color: barColor }]}>{paceMessage}</Text>
          <Text style={styles.footerNote}>
            {labels.variableBudget}: {formatCurrency(variableBudgetTotal)}
          </Text>
        </>
      )}
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  wrap: { gap: spacing.md },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  dailyBlock: { flex: 1, gap: 2 },
  dailyLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
  },
  dailyValue: {
    fontSize: font.xxl,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  dailyHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    marginTop: 2,
  },
  paceBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    paddingBottom: 4,
  },
  paceBar: {
    width: 6,
    borderRadius: 3,
  },
  track: {
    height: 6,
    backgroundColor: c.border,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.sm,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stat: { flex: 1, gap: 2 },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: c.border,
    marginHorizontal: spacing.md,
  },
  statLabel: {
    color: c.textSubtle,
    fontSize: font.sm,
  },
  statValue: {
    color: c.text,
    fontSize: font.md,
    fontWeight: '600',
  },
  message: {
    fontSize: font.md,
    lineHeight: 20,
  },
  footerNote: {
    color: c.textSubtle,
    fontSize: font.sm,
  },
});
}

