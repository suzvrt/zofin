import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/Card';
import { DateField } from '@/components/form/DateField';
import { buildImportSummaryPreview } from '@/imports/statement-import/installment-preview';
import { computeImportPreviewInvoiceTotal } from '@/imports/statement-import/preview-totals';
import type { ReviewImportItem } from '@/imports/statement-import/types';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { formatCompetenceLabel, getStatementDueDateForCompetence } from '@/utils/billing';
import { formatCurrency, formatFullDate } from '@/utils/format';

type Props = {
  invoiceCompetenceIso: string;
  onCompetenceChange: (iso: string) => void;
  competenceError?: string;
  invoiceAlreadyPaid: boolean;
  onInvoiceAlreadyPaidChange: (value: boolean) => void;
  items: ReviewImportItem[];
  dueDay: number;
};

function isoToCompetence(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function ImportReviewSettings({invoiceCompetenceIso,
  onCompetenceChange,
  competenceError,
  invoiceAlreadyPaid,
  onInvoiceAlreadyPaidChange,
  items,
  dueDay,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const competence = isoToCompetence(invoiceCompetenceIso);
  const competenceLabel = competence
    ? formatCompetenceLabel(competence)
    : '—';

  const dueDateLabel = useMemo(() => {
    if (!competence || !dueDay) return null;
    return formatFullDate(getStatementDueDateForCompetence(competence, dueDay));
  }, [competence, dueDay]);

  const invoiceTotal = useMemo(
    () => computeImportPreviewInvoiceTotal(items),
    [items]
  );

  const summary = useMemo(() => {
    if (!competence) return null;
    return buildImportSummaryPreview(items, competence);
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

      {competence ? (
        <View style={styles.invoiceMeta}>
          {dueDateLabel ? (
            <Text style={styles.invoiceMetaLine}>Vencimento: {dueDateLabel}</Text>
          ) : null}
          {invoiceTotal != null ? (
            <Text style={styles.invoiceMetaLine}>
              Total da fatura: {formatCurrency(invoiceTotal)}
            </Text>
          ) : null}
        </View>
      ) : null}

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
        </View>
      ) : null}
    </Card>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  card: {
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  sectionTitle: {
    color: c.text,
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
    color: c.text,
    fontSize: font.sm,
    fontWeight: '600',
  },
  paidHint: {
    color: c.textMuted,
    fontSize: font.sm,
    lineHeight: 18,
  },
  invoiceMeta: {
    gap: 2,
    marginTop: -spacing.xs,
  },
  invoiceMetaLine: {
    color: c.textMuted,
    fontSize: font.sm,
  },
  previewBlock: {
    borderTopWidth: 1,
    borderTopColor: c.border,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  previewTitle: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  previewLine: { color: c.text, fontSize: font.sm },
  previewBold: { fontWeight: '600' },
  previewSub: { color: c.textSubtle, fontSize: font.sm, marginTop: 4 },
});
}


