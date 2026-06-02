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
import { DateField } from '@/components/form/DateField';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import {
  clearFinancialCycleSettings,
  getFinancialCycleSettings,
  getFinancialCycleDashboard,
  saveFinancialCycleSettings,
} from '@/services/financial-cycle';
import type { FinancialCycleType } from '@/types/financial-cycle';
import { centsToReais, reaisToCents } from '@/utils/currency';
import { formatCurrency, formatFullDate } from '@/utils/format';

const CYCLE_TYPES: { id: FinancialCycleType; label: string; hint: string }[] = [
  {
    id: 'salary',
    label: 'Ciclo salarial',
    hint: 'Do dia do pagamento até a véspera do próximo',
  },
  {
    id: 'calendar',
    label: 'Mês calendário',
    hint: 'Do dia 1 ao último dia do mês',
  },
  {
    id: 'custom',
    label: 'Personalizado',
    hint: 'Defina início e fim do ciclo',
  },
];

export default function CycleSettingsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const { confirm, alert } = useConfirmDialog();
  const { markAttempted, fieldError } = useFormValidation();

  const [cycleType, setCycleType] = useState<FinancialCycleType>('salary');
  const [payDay, setPayDay] = useState('');
  const [incomeLabel, setIncomeLabel] = useState('');
  const [averageCents, setAverageCents] = useState(0);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [previewRange, setPreviewRange] = useState<string | null>(null);

  const load = useCallback(() => {
    const settings = getFinancialCycleSettings();
    if (settings) {
      setCycleType(settings.cycleType);
      setPayDay(settings.payDay != null ? String(settings.payDay) : '');
      setIncomeLabel(settings.incomeLabel ?? '');
      setAverageCents(
        settings.averageIncomeAmount != null
          ? reaisToCents(settings.averageIncomeAmount)
          : 0
      );
      setCustomStart(settings.customCycleStart ?? '');
      setCustomEnd(settings.customCycleEnd ?? '');
      const dash = getFinancialCycleDashboard();
      if (dash.cycle) {
        setPreviewRange(
          `${formatFullDate(dash.cycle.cycleStart)} → ${formatFullDate(dash.cycle.cycleEnd)}`
        );
      }
    } else {
      setCycleType('salary');
      setPayDay('');
      setIncomeLabel('');
      setAverageCents(0);
      setCustomStart('');
      setCustomEnd('');
      setPreviewRange(null);
    }
  }, []);

  useFocusEffect(load);

  const formErrors = useMemo(() => {
    const errors: Record<string, string> = {};
    if (cycleType === 'salary') {
      const n = parseInt(payDay.trim(), 10);
      if (!payDay.trim() || isNaN(n) || n < 1 || n > 31) {
        errors.payDay = payDay.trim()
          ? 'Informe um dia entre 1 e 31.'
          : 'Campo obrigatório';
      }
    }
    if (cycleType === 'custom') {
      if (!customStart) errors.customStart = 'Informe o início';
      if (!customEnd) errors.customEnd = 'Informe o fim';
      if (customStart && customEnd && customEnd < customStart) {
        errors.customEnd = 'O fim deve ser após o início';
      }
    }
    return errors;
  }, [cycleType, payDay, customStart, customEnd]);

  const hasFormErrors = Object.keys(formErrors).length > 0;

  function handleSave() {
    Keyboard.dismiss();
    markAttempted();
    if (hasFormErrors) return;

    try {
      saveFinancialCycleSettings({
        cycleType,
        payDay:
          cycleType === 'salary' ? parseInt(payDay.trim(), 10) : null,
        incomeLabel: incomeLabel.trim() || null,
        averageIncomeAmount:
          averageCents > 0 ? centsToReais(averageCents) : null,
        customCycleStart: cycleType === 'custom' ? customStart : null,
        customCycleEnd: cycleType === 'custom' ? customEnd : null,
      });
      alert({
        title: 'Salvo',
        message: 'Ciclo financeiro configurado.',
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
      message: 'O Plano voltará a pedir configuração do ciclo.',
      confirmLabel: 'Remover',
      destructive: true,
      onConfirm: () => {
        clearFinancialCycleSettings();
        router.back();
      },
    });
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Ciclo financeiro' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.intro}>
            O Plano calcula quanto você pode gastar com tranquilidade neste ciclo,
            descontando gastos já feitos, compromissos e reserva de poupança.
          </Text>

          <Text style={styles.sectionLabel}>Tipo de ciclo</Text>
          <View style={styles.typeList}>
            {CYCLE_TYPES.map((t) => (
              <Pressable
                key={t.id}
                style={[
                  styles.typeCard,
                  cycleType === t.id && styles.typeCardActive,
                ]}
                onPress={() => setCycleType(t.id)}
              >
                <Text
                  style={[
                    styles.typeTitle,
                    cycleType === t.id && styles.typeTitleActive,
                  ]}
                >
                  {t.label}
                </Text>
                <Text style={styles.typeHint}>{t.hint}</Text>
              </Pressable>
            ))}
          </View>

          <SurfaceCard style={styles.formCard}>
            {cycleType === 'salary' && (
              <FormField label="Dia do recebimento" error={fieldError(formErrors.payDay)}>
                <FormInput
                  value={payDay}
                  onChangeText={(v) => setPayDay(v.replace(/\D/g, '').slice(0, 2))}
                  keyboardType="number-pad"
                  placeholder="Ex.: 5"
                  maxLength={2}
                  error={fieldError(formErrors.payDay)}
                />
              </FormField>
            )}

            {cycleType === 'custom' && (
              <>
                <DateField
                  label="Início do ciclo"
                  value={customStart}
                  onChange={setCustomStart}
                />
                <DateField
                  label="Fim do ciclo"
                  value={customEnd}
                  onChange={setCustomEnd}
                />
              </>
            )}

            <FormField label="Nome da receita (opcional)">
              <FormInput
                value={incomeLabel}
                onChangeText={setIncomeLabel}
                placeholder="Ex.: Salário CLT"
              />
            </FormField>

            <FormField
              label="Valor médio da receita (opcional)"
              hint="Usado se ainda não houver receita registrada no ciclo"
            >
              <CurrencyInput valueCents={averageCents} onChangeCents={setAverageCents} />
            </FormField>
          </SurfaceCard>

          {previewRange && (
            <SurfaceCard style={styles.previewCard}>
              <Text style={styles.previewLabel}>Ciclo atual</Text>
              <Text style={styles.previewValue}>{previewRange}</Text>
              {averageCents > 0 && (
                <Text style={styles.previewHint}>
                  Referência: {formatCurrency(centsToReais(averageCents))}
                </Text>
              )}
            </SurfaceCard>
          )}

          <Button label="Salvar" onPress={handleSave} />
          {getFinancialCycleSettings() && (
            <Pressable style={styles.clearBtn} onPress={handleClear}>
              <Text style={styles.clearText}>Remover configuração</Text>
            </Pressable>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  intro: { color: c.textMuted, fontSize: font.md, lineHeight: 22 },
  sectionLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  typeList: { gap: spacing.sm },
  typeCard: {
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    gap: spacing.xs,
  },
  typeCardActive: {
    borderColor: c.primary,
    backgroundColor: c.primaryMuted,
  },
  typeTitle: { color: c.text, fontSize: font.md, fontWeight: '600' },
  typeTitleActive: { color: c.primary },
  typeHint: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  formCard: { padding: spacing.md, gap: spacing.md },
  previewCard: { padding: spacing.md, gap: spacing.xs },
  previewLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  previewValue: { color: c.text, fontSize: font.lg, fontWeight: '600' },
  previewHint: { color: c.textSubtle, fontSize: font.sm },
  clearBtn: { alignItems: 'center', padding: spacing.md },
  clearText: { color: c.expense, fontSize: font.md },
});
}


