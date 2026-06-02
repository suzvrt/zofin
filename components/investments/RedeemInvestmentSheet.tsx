import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { FormField } from '@/components/form/FormField';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { getAccounts } from '@/services/accounts';
import { redeemInvestment } from '@/services/investment-services';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import type { Investment } from '@/types/investments';
import { formatCurrency } from '@/utils/format';

type Props = {
  investment: Investment | null;
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export function RedeemInvestmentSheet({investment,
  visible,
  onClose,
  onSuccess,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const { confirm, alert } = useConfirmDialog();
  const accounts = useMemo(() => getAccounts(), [visible]);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const defaultAccount =
    investment?.defaultDestinationAccountId ?? accounts[0]?.id ?? null;

  const selectedId = accountId ?? defaultAccount;

  function handleRedeem() {
    if (!investment) return;
    if (selectedId == null) {
      alert({
        title: 'Conta destino',
        message: 'Selecione a conta que receberá o crédito.',
        variant: 'info',
      });
      return;
    }

    confirm({
      title: investment.type === 'fii' ? 'Vender posição' : 'Resgatar investimento',
      message: `Creditar ${formatCurrency(investment.currentValue)} na conta selecionada? O patrimônio investido será encerrado.`,
      confirmLabel: 'Confirmar',
      onConfirm: async () => {
        setLoading(true);
        try {
          redeemInvestment({
            investmentId: investment.id,
            destinationAccountId: selectedId,
          });
          onSuccess();
          onClose();
        } catch (e) {
          alert({
            title: 'Erro',
            message: e instanceof Error ? e.message : 'Não foi possível resgatar.',
            variant: 'error',
          });
        } finally {
          setLoading(false);
        }
      },
    });
  }

  if (!investment) return null;

  const yieldEst = Math.max(0, investment.currentValue - investment.investedAmount);

  return (
    <AppBottomSheet visible={visible} onClose={onClose}>
      <View style={styles.content}>
        <Text style={styles.title}>
          {investment.type === 'fii' ? 'Vender' : 'Resgatar'}
        </Text>
        <Text style={styles.subtitle}>{investment.name}</Text>

        <View style={styles.summary}>
          <Row label="Valor a creditar" value={formatCurrency(investment.currentValue)} bold />
          <Row label="Capital aplicado" value={formatCurrency(investment.investedAmount)} />
          <Row
            label="Rendimento estimado"
            value={formatCurrency(yieldEst)}
            hint="Será registrado como rendimento realizado"
          />
          {investment.realizedYield > 0 && (
            <Row
              label="Já realizado antes"
              value={formatCurrency(investment.realizedYield)}
            />
          )}
        </View>

        <FormField label="Conta destino">
          <View style={styles.accountList}>
            {accounts.map((acc) => {
              const active = selectedId === acc.id;
              return (
                <Pressable
                  key={acc.id}
                  onPress={() => setAccountId(acc.id)}
                  style={[styles.accountChip, active && styles.accountChipActive]}
                >
                  <Text style={[styles.accountChipLabel, active && styles.accountChipLabelActive]}>
                    {acc.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </FormField>

        <View style={styles.actions}>
          <Button label="Cancelar" onPress={onClose} variant="ghost" style={styles.flex1} />
          <Button
            label="Confirmar"
            onPress={handleRedeem}
            loading={loading}
            style={styles.flex1}
          />
        </View>
      </View>
    </AppBottomSheet>
  );
}

function Row({
  label,
  value,
  bold,
  hint,
}: {
  label: string;
  value: string;
  bold?: boolean;
  hint?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row}>
      <View style={styles.flex1}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Text style={[styles.rowValue, bold && styles.rowValueBold]}>{value}</Text>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  title: { color: c.text, fontSize: font.xl, fontWeight: '700' },
  subtitle: { color: c.textMuted, fontSize: font.md },
  summary: {
    backgroundColor: c.card,
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: c.border,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  rowLabel: { color: c.textMuted, fontSize: font.sm },
  rowHint: { color: c.textSubtle, fontSize: font.sm, marginTop: 2 },
  rowValue: { color: c.text, fontSize: font.md, fontWeight: '500' },
  rowValueBold: { fontSize: font.lg, fontWeight: '700' },
  accountList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  accountChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  accountChipActive: {
    backgroundColor: c.primaryMuted,
    borderColor: c.primary,
  },
  accountChipLabel: { color: c.textMuted, fontSize: font.md },
  accountChipLabelActive: { color: c.primary, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex1: { flex: 1 },
});
}


