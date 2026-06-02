import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { FinancialCycleDashboard } from '@/types/financial-cycle';
import { formatCurrency } from '@/utils/format';

type Props = {
  visible: boolean;
  dashboard: FinancialCycleDashboard;
  onClose: () => void;
};

function createLineStyles(c: ThemeColors) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: spacing.md,
      paddingVertical: spacing.sm,
    },
    labelCol: { flex: 1, gap: 2 },
    label: { color: c.text, fontSize: font.md },
    hint: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
    value: { color: c.text, fontSize: font.md, fontWeight: '600' },
  });
}

function Line({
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
  const lineStyles = useThemedStyles(createLineStyles);
  return (
    <View style={lineStyles.row}>
      <View style={lineStyles.labelCol}>
        <Text style={lineStyles.label}>{label}</Text>
        {hint ? <Text style={lineStyles.hint}>{hint}</Text> : null}
      </View>
      <Text style={[lineStyles.value, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
    </View>
  );
}

export function AvailableBreakdownSheet({visible, dashboard, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const incomeLabel = dashboard.settings?.incomeLabel ?? 'Receita do ciclo';
  const available = dashboard.availableToSpend;
  const availableColor = available >= 0 ? colors.income : colors.expense;

  return (
    <AppBottomSheet visible={visible} onClose={onClose}>
      <View style={styles.body}>
        <Text style={styles.sheetTitle}>Composição do disponível</Text>
        <Line
          label={incomeLabel}
          value={formatCurrency(dashboard.lastIncomeAmount)}
          hint={
            dashboard.lastIncomeSource === 'average'
              ? 'Valor médio configurado'
              : dashboard.lastIncomeSource === 'none'
                ? 'Registre a receita do ciclo'
                : 'Receita registrada no ciclo'
          }
        />
        <Line
          label="Gastos já realizados"
          value={`− ${formatCurrency(dashboard.cycleExpenses)}`}
          valueColor={colors.expense}
        />
        <Line
          label="A pagar neste ciclo"
          value={`− ${formatCurrency(dashboard.pendingObligationsTotal)}`}
          valueColor={colors.expense}
          hint={`${dashboard.pendingObligationsCount} compromisso(s) pendente(s)`}
        />
        {dashboard.savingsGoalReserved > 0 ? (
          <Line
            label="Reserva de poupança"
            value={`− ${formatCurrency(dashboard.savingsGoalReserved)}`}
            valueColor={colors.primary}
          />
        ) : null}
        <View style={styles.divider} />
        <Line
          label="Disponível planejado"
          value={formatCurrency(available)}
          valueColor={availableColor}
        />
        <Text style={styles.note}>
          Valor planejado com base nos seus lançamentos e vencimentos. Não é o saldo
          bancário. Compras no cartão entram pela competência da fatura.
        </Text>
      </View>
    </AppBottomSheet>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  body: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg, gap: spacing.sm },
  sheetTitle: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: c.border,
    marginVertical: spacing.xs,
  },
  note: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 20,
    marginTop: spacing.md,
  },
});
}


