import React, { useCallback, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Stack } from 'expo-router';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { Button } from '@/components/Button';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { CurrencyInput } from '@/components/CurrencyInput';
import { EmptyState } from '@/components/EmptyState';
import { FinancialThermometer } from '@/components/FinancialThermometer';
import { FormField } from '@/components/form/FormField';
import { colors, font, spacing } from '@/constants/theme';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import {
  getCycleBudgetSnapshot,
  getCycleSavingsGoal,
  getSalaryCycleDashboard,
  setCycleSavingsGoal,
} from '@/services/salary-cycle';
import type { DynamicBudgetSnapshot, SalaryCycleDashboard } from '@/types';
import { centsToReais, reaisToCents } from '@/utils/currency';
import { formatCurrency, formatFullDate } from '@/utils/format';

function FlowLine({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={flowStyles.row}>
      <Text style={flowStyles.label}>{label}</Text>
      <Text style={[flowStyles.value, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
    </View>
  );
}

const flowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  label: { color: colors.textMuted, fontSize: font.md, flex: 1 },
  value: { color: colors.text, fontSize: font.md, fontWeight: '600' },
});

export default function SpendingPaceScreen() {
  const router = useRouter();
  const { alert } = useConfirmDialog();
  const { scrollStyle, dividerColor, ScreenBackdrop } = useGlassScreen();
  const [dash, setDash] = useState<SalaryCycleDashboard>(() =>
    getSalaryCycleDashboard()
  );
  const [snapshot, setSnapshot] = useState<DynamicBudgetSnapshot | null>(() =>
    getCycleBudgetSnapshot()
  );
  const [savingsCents, setSavingsCents] = useState(() =>
    reaisToCents(getCycleSavingsGoal())
  );

  const load = useCallback(() => {
    setDash(getSalaryCycleDashboard());
    setSnapshot(getCycleBudgetSnapshot());
    setSavingsCents(reaisToCents(getCycleSavingsGoal()));
  }, []);

  useFocusEffect(load);

  function handleSaveSavings() {
    Keyboard.dismiss();
    try {
      setCycleSavingsGoal(centsToReais(savingsCents));
      load();
      alert({
        title: 'Salvo',
        message: 'Meta de economia do ciclo atualizada.',
        variant: 'success',
      });
    } catch (e) {
      alert({
        title: 'Erro',
        message: e instanceof Error ? e.message : 'Não foi possível salvar.',
        variant: 'error',
      });
    }
  }

  if (!dash.configured || !dash.cycle) {
    return (
      <>
        <Stack.Screen options={{ title: 'Ritmo de gastos' }} />
        <ScreenContainer>
        <EmptyState
          icon="calendar-today"
          message="Configure o ciclo salarial"
          subtitle="Informe o dia do recebimento para acompanhar entradas, saídas e ritmo do ciclo."
        />
        <View style={styles.footer}>
          <Button
            label="Configurar ciclo"
            onPress={() => router.push('/salary-cycle-settings')}
          />
        </View>
        </ScreenContainer>
      </>
    );
  }

  const cycleRange = `${formatFullDate(dash.cycle.cycleStart)} → ${formatFullDate(dash.cycle.cycleEnd)}`;

  return (
    <>
      <Stack.Screen options={{ title: 'Ritmo de gastos' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
        <Text style={styles.subtitle}>
          Ciclo {cycleRange} · próximo salário {formatFullDate(dash.cycle.nextPayDate)}
        </Text>

        <SurfaceCard style={styles.section}>
          <Text style={styles.sectionTag}>Entradas e saídas do ciclo</Text>
          <FlowLine
            label="Salário no ciclo"
            value={formatCurrency(dash.lastSalaryAmount)}
            valueColor={colors.income}
          />
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />
          <FlowLine
            label="Gastos realizados"
            value={`− ${formatCurrency(dash.cycleExpenses)}`}
            valueColor={colors.expense}
          />
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />
          <FlowLine
            label="Contas até o próximo salário"
            value={`− ${formatCurrency(dash.pendingObligationsTotal)}`}
            valueColor={colors.expense}
          />
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />
          <FlowLine
            label="Disponível até o próximo salário"
            value={formatCurrency(dash.availableUntilNextSalary)}
            valueColor={
              dash.availableUntilNextSalary >= 0 ? colors.income : colors.expense
            }
          />
        </SurfaceCard>

        {snapshot && (
          <SurfaceCard style={styles.section}>
            <Text style={styles.sectionTag}>Ritmo do ciclo</Text>
            <FinancialThermometer snapshot={snapshot} period="cycle" />
          </SurfaceCard>
        )}

        <SurfaceCard style={styles.section}>
          <FormField
            label="Economia desejada neste ciclo"
            hint="Padrão: R$ 0. Reduz o orçamento variável disponível para gastos."
          >
            <CurrencyInput valueCents={savingsCents} onChangeCents={setSavingsCents} />
          </FormField>
          <Button label="Salvar meta" onPress={handleSaveSavings} />
        </SurfaceCard>

        <Pressable
          style={styles.linkRow}
          onPress={() => router.push('/budget')}
        >
          <Text style={styles.linkText}>Metas por categoria</Text>
          <MaterialIcons name="chevron-right" size={20} color={colors.textSubtle} />
        </Pressable>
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
  subtitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    lineHeight: 20,
  },
  section: { padding: spacing.md, gap: spacing.md },
  sectionTag: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  linkText: { color: colors.textMuted, fontSize: font.md },
  footer: { padding: spacing.md },
});
