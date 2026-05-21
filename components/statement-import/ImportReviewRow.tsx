import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { CategoryPicker } from '@/components/CategoryPicker';
import { CurrencyInput } from '@/components/CurrencyInput';
import { Card } from '@/components/Card';
import { DateField } from '@/components/form/DateField';
import { FormField } from '@/components/form/FormField';
import { formStyles } from '@/components/form/form-styles';
import {
  buildItemInstallmentSchedule,
  totalPurchaseAmount,
} from '@/imports/statement-import/installment-preview';
import type { ReviewImportItem } from '@/imports/statement-import/types';
import { colors, font, spacing } from '@/constants/theme';
import { currencyToCents } from '@/utils/currency';
import { formatCurrency, formatDate } from '@/utils/format';

type Props = {
  item: ReviewImportItem;
  invoiceCompetence: string | null;
  onChange: (patch: Partial<ReviewImportItem>) => void;
  onRemove: () => void;
};

export function ImportReviewRow({
  item,
  invoiceCompetence,
  onChange,
  onRemove,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  const parcelLabel =
    item.totalInstallments > 1
      ? `${item.currentInstallment}/${item.totalInstallments}`
      : 'à vista';

  const totalPreview =
    item.totalInstallments > 1 ? totalPurchaseAmount(item) : item.amount;

  const schedule = useMemo(() => {
    if (!invoiceCompetence || item.totalInstallments <= 1) return null;
    return buildItemInstallmentSchedule(item, invoiceCompetence);
  }, [invoiceCompetence, item]);

  return (
    <Card
      style={[
        styles.card,
        item.isDuplicate && styles.cardDuplicate,
        item.excluded && styles.cardExcluded,
      ]}
    >
      <Pressable
        onPress={() => setExpanded((e) => !e)}
        style={styles.header}
        accessibilityRole="button"
      >
        <View style={styles.headerMain}>
          <Text style={styles.title} numberOfLines={2}>
            {item.description}
          </Text>
          <Text style={styles.meta}>
            {formatDate(item.purchaseDate)} · {parcelLabel} ·{' '}
            {formatCurrency(item.amount)}
          </Text>
          {item.totalInstallments > 1 && (
            <Text style={styles.metaSub}>
              Total estimado da compra: {formatCurrency(totalPreview)}
            </Text>
          )}
          {schedule && schedule.length > 1 && (
            <Text style={styles.metaSub}>
              Futuras:{' '}
              {schedule
                .filter((l) => l.isFuture)
                .map((l) => l.competenceLabel)
                .join(', ')}
            </Text>
          )}
          {item.isDuplicate && (
            <View style={styles.badgeRow}>
              <MaterialIcons name="warning" size={16} color={colors.expense} />
              <Text style={styles.duplicateText}>Possível duplicata</Text>
            </View>
          )}
        </View>
        <MaterialIcons
          name={expanded ? 'expand-less' : 'expand-more'}
          size={24}
          color={colors.textMuted}
        />
      </Pressable>

      {expanded && (
        <View style={styles.editBlock}>
          <FormField label="Descrição">
            <TextInput
              style={formStyles.input}
              value={item.description}
              onChangeText={(description) => onChange({ description })}
              placeholder="Estabelecimento"
              placeholderTextColor={colors.textSubtle}
            />
          </FormField>

          <FormField label="Valor (parcela)">
            <CurrencyInput
              valueCents={currencyToCents(item.amount)}
              onChangeCents={(cents) =>
                onChange({ amount: cents > 0 ? cents / 100 : 0 })
              }
            />
          </FormField>

          <DateField
            label="Data da compra"
            value={item.purchaseDate}
            onChange={(purchaseDate) => onChange({ purchaseDate })}
          />

          <View style={styles.installmentRow}>
            <FormField label="Parcela atual" style={styles.flex1}>
              <TextInput
                style={formStyles.input}
                value={String(item.currentInstallment)}
                onChangeText={(text) => {
                  const n = parseInt(text, 10);
                  if (!isNaN(n) && n >= 1) onChange({ currentInstallment: n });
                }}
                keyboardType="number-pad"
                placeholder="1"
                placeholderTextColor={colors.textSubtle}
              />
            </FormField>
            <FormField label="Total parcelas" style={styles.flex1}>
              <TextInput
                style={formStyles.input}
                value={String(item.totalInstallments)}
                onChangeText={(text) => {
                  const n = parseInt(text, 10);
                  if (!isNaN(n) && n >= 1) onChange({ totalInstallments: n });
                }}
                keyboardType="number-pad"
                placeholder="1"
                placeholderTextColor={colors.textSubtle}
              />
            </FormField>
          </View>

          {schedule && schedule.length > 0 && (
            <View style={styles.scheduleBox}>
              <Text style={styles.scheduleTitle}>Parcelas nesta importação</Text>
              {schedule.map((line) => (
                <Text key={line.installmentNumber} style={styles.scheduleLine}>
                  {line.installmentNumber}/{item.totalInstallments} → {line.competenceLabel}{' '}
                  · {formatCurrency(line.amount)}
                  {line.isCurrent ? ' · nesta fatura' : ''}
                </Text>
              ))}
            </View>
          )}

          <CategoryPicker
            value={item.categoryId}
            onChange={(categoryId) => onChange({ categoryId })}
            allowNone
          />

          <Pressable onPress={onRemove} style={styles.removeBtn}>
            <MaterialIcons name="delete-outline" size={20} color={colors.expense} />
            <Text style={styles.removeLabel}>Remover da importação</Text>
          </Pressable>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.sm,
    gap: 0,
    padding: spacing.md,
  },
  cardDuplicate: {
    borderColor: `${colors.expense}55`,
    borderWidth: 1,
  },
  cardExcluded: {
    opacity: 0.35,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  headerMain: { flex: 1, gap: 4 },
  title: {
    color: colors.text,
    fontSize: font.md,
    fontWeight: '600',
  },
  meta: { color: colors.textMuted, fontSize: font.sm },
  metaSub: { color: colors.textSubtle, fontSize: font.sm },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  duplicateText: {
    color: colors.expense,
    fontSize: font.sm,
    fontWeight: '500',
  },
  editBlock: { marginTop: spacing.md, gap: spacing.md },
  installmentRow: { flexDirection: 'row', gap: spacing.sm },
  flex1: { flex: 1 },
  scheduleBox: {
    backgroundColor: `${colors.primary}11`,
    borderRadius: 8,
    padding: spacing.sm,
    gap: 4,
  },
  scheduleTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  scheduleLine: { color: colors.textSubtle, fontSize: font.sm },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  removeLabel: { color: colors.expense, fontSize: font.sm, fontWeight: '500' },
});
