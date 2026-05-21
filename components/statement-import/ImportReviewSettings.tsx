import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/Card';
import { DateField } from '@/components/form/DateField';
import {
  buildImportSummaryPreview,
  buildItemInstallmentSchedule,
} from '@/imports/statement-import/installment-preview';
import type { ReviewImportItem } from '@/imports/statement-import/types';
import { colors, font, spacing } from '@/constants/theme';
import { formatCompetenceLabel } from '@/utils/billing';
import { formatCurrency } from '@/utils/format';

type Props = {
  invoiceCompetenceIso: string;
  onCompetenceChange: (iso: string) => void;
  competenceError?: string;
  invoiceAlreadyPaid: boolean;
  onInvoiceAlreadyPaidChange: (value: boolean) => void;
  items: ReviewImportItem[];
};

function isoToCompetence(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function ImportReviewSettings({
  invoiceCompetenceIso,
  onCompetenceChange,
  competenceError,
  invoiceAlreadyPaid,
  onInvoiceAlreadyPaidChange,
  items,
}: Props) {
  const competence = isoToCompetence(invoiceCompetenceIso);
  const competenceLabel = competence
    ? formatCompetenceLabel(competence)
    : '—';

  const summary = useMemo(() => {
    if (!competence) return null;
    return buildImportSummaryPreview(items, competence);
  }, [competence, items]);

  const sampleSchedules = useMemo(() => {
    if (!competence) return [];
    const active = items.filter((i) => !i.isDuplicate).slice(0, 3);
    return active
      .filter((i) => i.totalInstallments > 1)
      .map((item) => ({
        item,
        schedule: buildItemInstallmentSchedule(item, competence),
      }));
  }, [competence, items]);

  return (
    <Card style={styles.card}>
      <Text style={styles.sectionTitle}>Fatura desta importação</Text>

      <DateField
        label="Competência da fatura"
        mode="month-year"
        value={invoiceCompetenceIso}
        onChange={onCompetenceChange}
        error={competenceError}
        touched={Boolean(competenceError)}
        required
        hint="Mês da fatura que você está importando (ex.: Abril/2026)"
      />

      <Pressable
        style={styles.paidRow}
        onPress={() => onInvoiceAlreadyPaidChange(!invoiceAlreadyPaid)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: invoiceAlreadyPaid }}
      >
        <MaterialIcons
          name={invoiceAlreadyPaid ? 'check-box' : 'check-box-outline-blank'}
          size={22}
          color={invoiceAlreadyPaid ? colors.primary : colors.textMuted}
        />
        <View style={styles.paidTextWrap}>
          <Text style={styles.paidLabel}>Esta fatura já foi paga</Text>
          <Text style={styles.paidHint}>
            Compras e parcelas futuras entram no histórico, mas {competenceLabel}{' '}
            não aparecerá em contas a pagar nem debitará sua conta.
          </Text>
        </View>
      </Pressable>

      {competence && summary ? (
        <View style={styles.previewBlock}>
          <Text style={styles.previewTitle}>Resumo antes de importar</Text>
          <Text style={styles.previewLine}>
            <Text style={styles.previewBold}>Competência: </Text>
            {competenceLabel}
          </Text>
          <Text style={styles.previewLine}>
            <Text style={styles.previewBold}>Status: </Text>
            {invoiceAlreadyPaid ? 'Fatura quitada (sem pendência)' : 'Fatura em aberto'}
          </Text>
          <Text style={styles.previewLine}>
            <Text style={styles.previewBold}>Compras: </Text>
            {summary.parcelledCount} parcelada(s), {summary.installmentOnlyCount} à vista
          </Text>
          {summary.futureInstallmentLines > 0 && (
            <Text style={styles.previewLine}>
              <Text style={styles.previewBold}>Parcelas futuras: </Text>
              {summary.futureInstallmentLines} lançamento(s) em{' '}
              {summary.competenceLabels.slice(1).join(', ') ||
                summary.competenceLabels[0]}
            </Text>
          )}
          {summary.competenceLabels.length > 0 && (
            <Text style={styles.previewSub}>
              Faturas afetadas: {summary.competenceLabels.join(' · ')}
            </Text>
          )}

          {sampleSchedules.length > 0 && (
            <View style={styles.samples}>
              <Text style={styles.samplesTitle}>Exemplo de parcelamento</Text>
              {sampleSchedules.map(({ item, schedule }) => (
                <View key={item.id} style={styles.sampleItem}>
                  <Text style={styles.sampleDesc} numberOfLines={1}>
                    {item.description}
                  </Text>
                  {schedule.map((line) => (
                    <Text key={line.installmentNumber} style={styles.sampleLine}>
                      {line.installmentNumber}/{item.totalInstallments} ·{' '}
                      {line.competenceLabel} · {formatCurrency(line.amount)}
                      {line.isCurrent ? ' (esta fatura)' : line.isFuture ? ' (futura)' : ''}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          )}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: font.md,
    fontWeight: '600',
  },
  paidRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  paidTextWrap: { flex: 1, gap: 4 },
  paidLabel: {
    color: colors.text,
    fontSize: font.sm,
    fontWeight: '600',
  },
  paidHint: {
    color: colors.textMuted,
    fontSize: font.sm,
    lineHeight: 18,
  },
  previewBlock: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  previewTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  previewLine: { color: colors.text, fontSize: font.sm },
  previewBold: { fontWeight: '600' },
  previewSub: { color: colors.textSubtle, fontSize: font.sm, marginTop: 4 },
  samples: { marginTop: spacing.sm, gap: spacing.sm },
  samplesTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  sampleItem: { gap: 2 },
  sampleDesc: {
    color: colors.text,
    fontSize: font.sm,
    fontWeight: '500',
  },
  sampleLine: { color: colors.textSubtle, fontSize: font.sm, paddingLeft: spacing.xs },
});
