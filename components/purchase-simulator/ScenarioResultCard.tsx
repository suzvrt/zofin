import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components/SurfaceCard';
import { colors, font, radius, spacing } from '@/constants/theme';
import type { ScenarioOutcome } from '@/services/purchase-simulator';
import { formatCurrency } from '@/utils/format';

import { SCENARIO_LABELS } from './labels';

type Props = {
  scenario: ScenarioOutcome;
  isWinner: boolean;
};

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, muted && styles.rowValueMuted]}>{value}</Text>
    </View>
  );
}

export function ScenarioResultCard({ scenario, isWinner }: Props) {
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

      <Row
        label={scenario.id === 'a_vista' ? 'Pagamento único' : 'Parcela'}
        value={formatCurrency(scenario.installmentValue)}
      />
      <Row label="Total pago" value={formatCurrency(scenario.totalPaid)} />
      <Row
        label="Rendimento líquido"
        value={scenario.netYield > 0 ? `+${formatCurrency(scenario.netYield)}` : '—'}
        muted={scenario.netYield <= 0}
      />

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

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.sm },
  cardWinner: { borderWidth: 1, borderColor: colors.primary },
  cardDisabled: { opacity: 0.7 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { color: colors.text, fontSize: font.lg, fontWeight: '700' },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryMuted,
  },
  badgeText: {
    color: colors.primary,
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
  rowLabel: { color: colors.textMuted, fontSize: font.md },
  rowValue: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  rowValueMuted: { color: colors.textSubtle, fontWeight: '500' },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  realCostLabel: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  realCostValue: { color: colors.text, fontSize: font.xl, fontWeight: '800' },
  realCostValueWinner: { color: colors.primary },
  disabledText: { color: colors.textMuted, fontSize: font.md, lineHeight: 20 },
});
