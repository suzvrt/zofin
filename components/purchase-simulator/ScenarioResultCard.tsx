import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { CashDiscountInsight, ScenarioOutcome } from '@/services/purchase-simulator';
import { formatCurrency } from '@/utils/format';

import { SCENARIO_LABELS } from './labels';

type Props = {
  scenario: ScenarioOutcome;
  isWinner: boolean;
  cashDiscount?: CashDiscountInsight | null;
};

function formatPct(value: number): string {
  const r = Math.round(value * 10) / 10;
  return r % 1 === 0 ? String(Math.round(r)) : r.toFixed(1).replace('.', ',');
}

export function ScenarioResultCard({ scenario, isWinner, cashDiscount }: Props) {
  const styles = useThemedStyles(createStyles);
  const title = SCENARIO_LABELS[scenario.id];

  if (!scenario.applicable) {
    return (
      <SurfaceCard style={[styles.card, styles.cardDisabled]}>
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
        </View>
        <Text style={styles.disabledText}>
          Indisponível: o saldo em conta não cobre o valor à vista do produto.
        </Text>
      </SurfaceCard>
    );
  }

  return (
    <SurfaceCard style={[styles.card, isWinner && styles.cardWinner]}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {isWinner ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Melhor</Text>
          </View>
        ) : null}
      </View>

      <ResultRow
        styles={styles}
        label={scenario.id === 'a_vista' ? 'Pagamento único' : 'Parcela'}
        value={formatCurrency(scenario.installmentValue)}
      />
      <ResultRow styles={styles} label="Total pago" value={formatCurrency(scenario.totalPaid)} />
      <ResultRow
        styles={styles}
        label="Rendimento líquido"
        value={scenario.netYield > 0 ? `+${formatCurrency(scenario.netYield)}` : '—'}
        muted={scenario.netYield <= 0}
      />

      {scenario.id === 'a_vista' && cashDiscount && !cashDiscount.cashWinsAtListPrice ? (
        <ResultRow
          styles={styles}
          label="Desconto mínimo (piso)"
          value={`~${formatPct(cashDiscount.minDiscountPercentToTie)}%`}
        />
      ) : null}

      <View style={styles.divider} />

      <View style={styles.row}>
        <Text style={styles.realCostLabel}>Custo real</Text>
        <Text style={[styles.realCostValue, isWinner && styles.realCostValueWinner]}>
          {formatCurrency(scenario.realCost)}
        </Text>
      </View>
    </SurfaceCard>
  );
}

function ResultRow({
  styles,
  label,
  value,
  muted,
}: {
  styles: ReturnType<typeof createStyles>;
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, muted && styles.rowValueMuted]}>{value}</Text>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: { padding: spacing.md, gap: spacing.sm },
    cardWinner: { borderWidth: 1, borderColor: c.primaryEmphasis },
    cardDisabled: { opacity: 0.7 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: { color: c.text, fontSize: font.lg, fontWeight: '700' },
    badge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
      borderRadius: radius.sm,
      backgroundColor: c.primaryMuted,
    },
    badgeText: {
      color: c.primaryEmphasis,
      fontSize: font.sm,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    rowLabel: { color: c.textMuted, fontSize: font.md },
    rowValue: { color: c.text, fontSize: font.md, fontWeight: '600' },
    rowValueMuted: { color: c.textSubtle, fontWeight: '500' },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: c.border,
      marginVertical: spacing.xs,
    },
    realCostLabel: { color: c.text, fontSize: font.md, fontWeight: '600' },
    realCostValue: { color: c.text, fontSize: font.xl, fontWeight: '800' },
    realCostValueWinner: { color: c.primaryEmphasis },
    disabledText: { color: c.textMuted, fontSize: font.md, lineHeight: 20 },
  });
}
