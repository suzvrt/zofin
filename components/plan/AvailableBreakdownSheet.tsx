import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { colors, font, spacing } from '@/constants/theme';
import type { FinancialCycleDashboard } from '@/types/financial-cycle';
import { formatCurrency } from '@/utils/format';

type Props = {
  visible: boolean;
  dashboard: FinancialCycleDashboard;
  onClose: () => void;
};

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

const lineStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  labelCol: { flex: 1, gap: 2 },
  label: { color: colors.text, fontSize: font.md },
  hint: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
  value: { color: colors.text, fontSize: font.md, fontWeight: '600' },
});

export function AvailableBreakdownSheet({ visible, dashboard, onClose }: Props) {
  const incomeLabel = dashboard.settings?.incomeLabel ?? 'Receita do ciclo';
  const available = dashboard.availableToSpend;
  const availableColor = available >= 0 ? colors.income : colors.expense;

  return (
    <AppBottomSheet visible={visible} onClose={onClose} title="Composição do disponível">
      <View style={styles.body}>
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

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  note: {
    color: colors.textSubtle,
    fontSize: font.sm,
    lineHeight: 20,
    marginTop: spacing.md,
  },
});
