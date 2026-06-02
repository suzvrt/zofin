import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CategoryPicker } from '@/components/CategoryPicker';
import { DateField } from '@/components/form/DateField';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { useFormStyles } from '@/hooks/useFormStyles';
import { ProjectionTypePicker } from '@/components/forecasting/ProjectionTypePicker';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { createFutureTransaction } from '@/services/forecasting';
import type {
  FutureRecurrence,
  FutureTransactionDirection,
  ProjectionType,
} from '@/types/forecasting';
import { todayIso } from '@/utils/date-input';
import { centsToReaisOrNull } from '@/utils/currency';

type Props = {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
  defaultDirection?: FutureTransactionDirection;
};

const RECURRENCE_OPTIONS: { id: FutureRecurrence; label: string }[] = [
  { id: 'none', label: 'Única' },
  { id: 'monthly', label: 'Mensal' },
  { id: 'yearly', label: 'Anual' },
];

export function NewFutureTransactionSheet({visible,
  onClose,
  onCreated,
  defaultDirection = 'expense',
}: Props) {
  const formStyles = useFormStyles();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const { alert } = useConfirmDialog();
  const [direction, setDirection] = useState<FutureTransactionDirection>(defaultDirection);
  const [projectionType, setProjectionType] = useState<ProjectionType>('confirmed_future');
  const [amountCents, setAmountCents] = useState(0);
  const [description, setDescription] = useState('');
  const [scheduledDate, setScheduledDate] = useState(todayIso());
  const [recurrence, setRecurrence] = useState<FutureRecurrence>('none');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const { markAttempted, resetAttempted, fieldError } = useFormValidation();

  const parsedAmount = centsToReaisOrNull(amountCents);
  const amountError = parsedAmount != null ? null : 'Informe um valor válido';
  const descriptionError = description.trim() ? null : 'Informe uma descrição';

  useEffect(() => {
    if (!visible) return;
    setDirection(defaultDirection);
    setProjectionType(
      defaultDirection === 'income' ? 'predicted_future' : 'confirmed_future'
    );
    setAmountCents(0);
    setDescription('');
    setScheduledDate(todayIso());
    setRecurrence('none');
    setCategoryId(null);
    resetAttempted();
  }, [visible, defaultDirection, resetAttempted]);

  async function handleSave() {
    markAttempted();
    if (amountError || descriptionError || !scheduledDate || parsedAmount == null) return;
    setSaving(true);
    try {
      createFutureTransaction({
        direction,
        projectionType,
        amount: parsedAmount,
        description: description.trim(),
        scheduledDate,
        recurrence,
        categoryId,
      });
      onCreated();
      onClose();
    } catch (e) {
      alert({
        title: 'Erro',
        message: e instanceof Error ? e.message : 'Não foi possível salvar.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppBottomSheet visible={visible} onClose={onClose}>
      <View style={styles.sheetContent}>
        <Text style={styles.sheetTitle}>Projeção futura</Text>
        <Text style={styles.disclaimer}>
          Projeções não alteram seu saldo real nem entram nos gastos do mês.
        </Text>

        <View style={styles.directionRow}>
          <Button
            label="Despesa"
            variant={direction === 'expense' ? 'primary' : 'ghost'}
            onPress={() => setDirection('expense')}
            style={styles.directionBtn}
          />
          <Button
            label="Receita"
            variant={direction === 'income' ? 'primary' : 'ghost'}
            onPress={() => setDirection('income')}
            style={styles.directionBtn}
          />
        </View>

        <ProjectionTypePicker value={projectionType} onChange={setProjectionType} />

        <FormField label="Valor" error={fieldError(amountError)}>
          <CurrencyInput valueCents={amountCents} onChangeCents={setAmountCents} />
        </FormField>

        <FormField label="Descrição" error={fieldError(descriptionError)}>
          <FormInput
            value={description}
            onChangeText={setDescription}
            placeholder="Ex.: salário, IPVA, assinatura"
          />
        </FormField>

        <DateField
          label="Data prevista"
          value={scheduledDate}
          onChange={setScheduledDate}
          required
          hint="Até 6 meses à frente"
        />

        <View style={styles.fieldGroup}>
          <Text style={formStyles.label}>Recorrência</Text>
          <View style={styles.recurrenceRow}>
            {RECURRENCE_OPTIONS.map((opt) => (
              <Button
                key={opt.id}
                label={opt.label}
                variant={recurrence === opt.id ? 'primary' : 'ghost'}
                onPress={() => setRecurrence(opt.id)}
                style={styles.recurrenceBtn}
              />
            ))}
          </View>
        </View>

        <CategoryPicker
          value={categoryId}
          onChange={setCategoryId}
          label="Categoria (opcional)"
        />

        <Button label="Salvar projeção" onPress={handleSave} loading={saving} />
      </View>
    </AppBottomSheet>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  disclaimer: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
  },
  directionRow: { flexDirection: 'row', gap: spacing.sm },
  directionBtn: { flex: 1 },
  fieldGroup: { gap: spacing.sm },
  recurrenceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  recurrenceBtn: { minWidth: 88 },
});
}


