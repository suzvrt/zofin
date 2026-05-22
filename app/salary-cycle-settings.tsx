import React, { useCallback, useMemo, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Stack } from 'expo-router';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { Button } from '@/components/Button';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { colors, font, spacing } from '@/constants/theme';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import {
  clearSalaryCycleSettings,
  getSalaryCycleSettings,
  getSalaryCycleDashboard,
  saveSalaryCycleSettings,
} from '@/services/salary-cycle';
import { centsToReais, reaisToCents } from '@/utils/currency';
import { formatCurrency, formatFullDate } from '@/utils/format';

export default function SalaryCycleSettingsScreen() {
  const router = useRouter();
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const { confirm, alert } = useConfirmDialog();
  const { markAttempted, fieldError } = useFormValidation();

  const [payDay, setPayDay] = useState('');
  const [incomeLabel, setIncomeLabel] = useState('');
  const [averageCents, setAverageCents] = useState(0);
  const [previewRange, setPreviewRange] = useState<string | null>(null);

  const load = useCallback(() => {
    const settings = getSalaryCycleSettings();
    if (settings) {
      setPayDay(String(settings.payDay));
      setIncomeLabel(settings.incomeLabel ?? '');
      setAverageCents(
        settings.averageSalaryAmount != null
          ? reaisToCents(settings.averageSalaryAmount)
          : 0
      );
      const dash = getSalaryCycleDashboard();
      if (dash.cycle) {
        setPreviewRange(
          `${formatFullDate(dash.cycle.cycleStart)} → ${formatFullDate(dash.cycle.cycleEnd)}`
        );
      }
    } else {
      setPayDay('');
      setIncomeLabel('');
      setAverageCents(0);
      setPreviewRange(null);
    }
  }, []);

  useFocusEffect(load);

  const formErrors = useMemo(() => {
    const errors: { payDay?: string } = {};
    const n = parseInt(payDay.trim(), 10);
    if (!payDay.trim() || isNaN(n) || n < 1 || n > 31) {
      errors.payDay = payDay.trim()
        ? 'Informe um dia entre 1 e 31.'
        : 'Campo obrigatório';
    }
    return errors;
  }, [payDay]);

  const hasFormErrors = Object.keys(formErrors).length > 0;

  function handleSave() {
    Keyboard.dismiss();
    markAttempted();
    if (hasFormErrors) return;

    const day = parseInt(payDay.trim(), 10);

    try {
      saveSalaryCycleSettings({
        payDay: day,
        incomeLabel: incomeLabel.trim() || null,
        averageSalaryAmount:
          averageCents > 0 ? centsToReais(averageCents) : null,
      });
      alert({
        title: 'Salvo',
        message: 'Ciclo salarial configurado.',
        variant: 'success',
        onDismiss: () => router.back(),
      });
    } catch (e) {
      alert({
        title: 'Erro',
        message: e instanceof Error ? e.message : 'Não foi possível salvar.',
        variant: 'error',
      });
    }
  }

  function handleClear() {
    confirm({
      title: 'Remover configuração',
      message: 'O indicador da Home voltará a pedir configuração do ciclo salarial.',
      confirmLabel: 'Remover',
      destructive: true,
      onConfirm: () => {
        clearSalaryCycleSettings();
        router.back();
      },
    });
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Ciclo salarial' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
        <Text style={styles.intro}>
          O app calcula quanto você ainda pode gastar com base no salário recebido no
          ciclo, menos gastos já feitos e contas que vencem antes do próximo pagamento.
          Receitas futuras não entram no cálculo.
        </Text>

        <SurfaceCard style={styles.formCard}>
          <FormField label="Dia do recebimento" error={fieldError(formErrors.payDay)}>
            <FormInput
              value={payDay}
              onChangeText={(t) => setPayDay(t.replace(/\D/g, '').slice(0, 2))}
              keyboardType="number-pad"
              placeholder="Ex.: 5"
              maxLength={2}
              error={fieldError(formErrors.payDay)}
            />
          </FormField>

          <FormField label="Nome da receita (opcional)">
            <FormInput
              value={incomeLabel}
              onChangeText={setIncomeLabel}
              placeholder="Ex.: Salário CLT"
            />
          </FormField>

          <FormField
            label="Valor médio do salário (opcional)"
            hint="Usado só se ainda não houver salário registrado no ciclo atual"
          >
            <CurrencyInput valueCents={averageCents} onChangeCents={setAverageCents} />
          </FormField>
        </SurfaceCard>

        {previewRange && (
          <SurfaceCard style={styles.previewCard}>
            <Text style={styles.previewLabel}>Ciclo atual detectado</Text>
            <Text style={styles.previewValue}>{previewRange}</Text>
            {averageCents > 0 && (
              <Text style={styles.previewHint}>
                Referência: {formatCurrency(centsToReais(averageCents))}
              </Text>
            )}
          </SurfaceCard>
        )}

        <Button label="Salvar" onPress={handleSave} />
        {getSalaryCycleSettings() && (
          <Pressable style={styles.clearBtn} onPress={handleClear}>
            <Text style={styles.clearText}>Remover configuração</Text>
          </Pressable>
        )}
      </ScrollView>
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  intro: {
    color: colors.textMuted,
    fontSize: font.md,
    lineHeight: 22,
  },
  formCard: { padding: spacing.md, gap: spacing.md },
  previewCard: { padding: spacing.md, gap: spacing.xs },
  previewLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  previewValue: { color: colors.text, fontSize: font.lg, fontWeight: '600' },
  previewHint: { color: colors.textSubtle, fontSize: font.sm },
  clearBtn: { alignItems: 'center', padding: spacing.md },
  clearText: { color: colors.expense, fontSize: font.md },
});
