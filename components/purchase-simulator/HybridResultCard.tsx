import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { ScenarioOutcome } from '@/services/purchase-simulator';
import { formatCurrency } from '@/utils/format';

import { SCENARIO_LABELS } from './labels';

type Props = {
  scenario: ScenarioOutcome;
};

function Row({ label, value }: { label: string; value: string }) {
  const styles = useThemedStyles(createRowStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

function createRowStyles(c: ThemeColors) {
  return StyleSheet.create({
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    label: { color: c.textMuted, fontSize: font.md },
    value: { color: c.text, fontSize: font.md, fontWeight: '600' },
  });
}

export function HybridResultCard({ scenario }: Props) {
  const styles = useThemedStyles(createStyles);
  const b = scenario.hybridBreakdown;
  if (!b) return null;

  return (
    <SurfaceCard style={styles.card}>
      <Text style={styles.title}>{SCENARIO_LABELS.hibrido}</Text>
      <Row label="Entrada" value={formatCurrency(b.downPayment)} />
      <Row
        label={`Sem juros (${b.interestFree.installments}x)`}
        value={`${formatCurrency(b.interestFree.installmentValue)}/mês`}
      />
      <Row
        label={`Com juros (${b.financed.installments}x, ${b.financed.totalRatePercent.toFixed(1).replace('.', ',')}% total)`}
        value={`${formatCurrency(b.financed.installmentValue)}/mês`}
      />
      <Row label="Total pago" value={formatCurrency(scenario.totalPaid)} />
      <Row
        label="Rendimento líquido"
        value={scenario.netYield > 0 ? `+${formatCurrency(scenario.netYield)}` : '—'}
      />
      <View style={styles.divider} />
      <View style={styles.row}>
        <Text style={styles.realCostLabel}>Custo real</Text>
        <Text style={styles.realCostValue}>{formatCurrency(scenario.realCost)}</Text>
      </View>
    </SurfaceCard>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: { padding: spacing.md, gap: spacing.sm },
    title: { color: c.text, fontSize: font.lg, fontWeight: '700' },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: c.border,
      marginVertical: spacing.xs,
    },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    realCostLabel: { color: c.text, fontSize: font.md, fontWeight: '600' },
    realCostValue: { color: c.primaryEmphasis, fontSize: font.xl, fontWeight: '800' },
  });
}
