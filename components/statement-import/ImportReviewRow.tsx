import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { CategoryPicker } from '@/components/CategoryPicker';
import { CurrencyInput } from '@/components/CurrencyInput';
import { DateField } from '@/components/form/DateField';
import { FormField } from '@/components/form/FormField';
import { useFormStyles } from '@/hooks/useFormStyles';
import { GroupedListItem } from '@/components/list/GroupedListItem';
import { GroupedListRow } from '@/components/list/GroupedListRow';
import {
  buildItemInstallmentSchedule,
  totalPurchaseAmount,
} from '@/imports/statement-import/installment-preview';
import type {
  ReviewImportItem,
  StatementEntryKind,
} from '@/imports/statement-import/types';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { currencyToCents } from '@/utils/currency';
import { formatCurrency, formatDate } from '@/utils/format';

const ENTRY_KIND_LABEL: Partial<Record<StatementEntryKind, string>> = {
  payment: 'Pagamento',
  international: 'Internacional',
  iof: 'IOF',
  fee: 'Encargo',
};

type Props = {
  item: ReviewImportItem;
  invoiceCompetence: string | null;
  isFirst?: boolean;
  onChange: (patch: Partial<ReviewImportItem>) => void;
  onRemove: () => void;
};

export function ImportReviewRow({item,
  invoiceCompetence,
  isFirst = false,
  onChange,
  onRemove,
}: Props) {
  const formStyles = useFormStyles();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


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

  const subtitleParts: string[] = [];
  if (item.totalInstallments > 1) {
    subtitleParts.push(`Total da compra: ${formatCurrency(totalPreview)}`);
  }
  if (schedule && schedule.length > 1) {
    const future = schedule
      .filter((l) => l.isFuture)
      .map((l) => l.competenceLabel)
      .join(', ');
    if (future) subtitleParts.push(`Futuras: ${future}`);
  }
  if (item.entryKind && item.entryKind !== 'purchase') {
    subtitleParts.push(ENTRY_KIND_LABEL[item.entryKind] ?? item.entryKind);
  }
  if (item.isDuplicate) {
    subtitleParts.push('Possível duplicata');
  }

  return (
    <View
      style={[
        item.isDuplicate && styles.duplicateRow,
        item.excluded && styles.excludedRow,
      ]}
    >
      <GroupedListItem
        isFirst={isFirst}
        onPress={() => setExpanded((e) => !e)}
        accessibilityRole="button"
        accessibilityHint="Toque para editar o lançamento"
      >
        <GroupedListRow
          title={item.description}
          meta={`${formatDate(item.purchaseDate)} · ${parcelLabel}`}
          subtitle={subtitleParts.length > 0 ? subtitleParts.join(' · ') : undefined}
          amount={formatCurrency(item.amount)}
          amountColor={item.isDuplicate ? colors.textMuted : undefined}
          showLeadingIcon={false}
          interactive
          subtitleStyle={item.isDuplicate ? styles.duplicateSubtitle : undefined}
          trailing={
            item.isDuplicate ? (
              <MaterialIcons name="warning" size={16} color={colors.expense} />
            ) : undefined
          }
        />
      </GroupedListItem>

      {expanded ? (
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

          {schedule && schedule.length > 0 ? (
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
          ) : null}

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
      ) : null}
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  duplicateRow: {
    backgroundColor: `${c.expense}08`,
  },
  excludedRow: {
    opacity: 0.35,
  },
  duplicateSubtitle: {
    color: c.expense,
  },
  editBlock: {
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: c.border,
    marginTop: spacing.xs,
  },
  installmentRow: { flexDirection: 'row', gap: spacing.sm },
  flex1: { flex: 1 },
  scheduleBox: {
    backgroundColor: `${c.primary}11`,
    borderRadius: 8,
    padding: spacing.sm,
    gap: 4,
  },
  scheduleTitle: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  scheduleLine: { color: c.textSubtle, fontSize: font.sm },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  removeLabel: { color: c.expense, fontSize: font.sm, fontWeight: '500' },
});
}


