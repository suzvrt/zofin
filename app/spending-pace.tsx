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
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { getFinancialCycleDashboard } from '@/services/financial-cycle';
import {
  getCycleBudgetSnapshot,
  getCycleSavingsGoal,
  setCycleSavingsGoal,
} from '@/services/salary-cycle';
import type { DynamicBudgetSnapshot, FinancialCycleDashboard } from '@/types';
import { centsToReais, reaisToCents } from '@/utils/currency';
import { formatCurrency, formatFullDate } from '@/utils/format';

function createFlowStyles(c: ThemeColors) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: spacing.md,
    },
    label: { color: c.textMuted, fontSize: font.md, flex: 1 },
    value: { color: c.text, fontSize: font.md, fontWeight: '600' },
  });
}

function FlowLine({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  const flowStyles = useThemedStyles(createFlowStyles);
  return (
    <View style={flowStyles.row}>
      <Text style={flowStyles.label}>{label}</Text>
      <Text style={[flowStyles.value, valueColor ? { color: valueColor } : null]}>
        {value}
      </Text>
    </View>
  );
}

export default function SpendingPaceScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { alert } = useConfirmDialog();
  const { scrollStyle, dividerColor, ScreenBackdrop } = useGlassScreen();
  const [dash, setDash] = useState<FinancialCycleDashboard>(() =>
    getFinancialCycleDashboard()
  );
  const [snapshot, setSnapshot] = useState<DynamicBudgetSnapshot | null>(() =>
    getCycleBudgetSnapshot()
  );
  const [savingsCents, setSavingsCents] = useState(() =>
    reaisToCents(getCycleSavingsGoal())
  );

  const load = useCallback(() => {
    setDash(getFinancialCycleDashboard());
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
        message: 'Reserva de poupança do ciclo atualizada.',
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
          message="Configure seu ciclo"
          subtitle="Escolha o tipo de ciclo para acompanhar ritmo e teto variável."
        />
        <View style={styles.footer}>
          <Button
            label="Configurar ciclo"
            onPress={() => router.push('/cycle-settings')}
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
          Ciclo {cycleRange} · próximo marco {formatFullDate(dash.cycle.nextCycleDate)}
        </Text>

        <SurfaceCard style={styles.section}>
          <Text style={styles.sectionTag}>Entradas e saídas do ciclo</Text>
          <FlowLine
            label="Receita no ciclo"
            value={formatCurrency(dash.lastIncomeAmount)}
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
            label="A pagar neste ciclo"
            value={`− ${formatCurrency(dash.pendingObligationsTotal)}`}
            valueColor={colors.expense}
          />
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />
          <FlowLine
            label="Disponível planejado"
            value={formatCurrency(dash.availableToSpend)}
            valueColor={
              dash.availableToSpend >= 0 ? colors.income : colors.expense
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
            label="Reserva de poupança neste ciclo"
            hint="Padrão: R$ 0. Valor reservado — não entra no disponível para gastar."
          >
            <CurrencyInput valueCents={savingsCents} onChangeCents={setSavingsCents} />
          </FormField>
          <Button label="Salvar poupança" onPress={handleSaveSavings} />
        </SurfaceCard>

        <Pressable
          style={styles.linkRow}
          onPress={() => router.push('/budget')}
        >
          <Text style={styles.linkText}>Limites de gasto por categoria</Text>
          <MaterialIcons name="chevron-right" size={20} color={colors.textSubtle} />
        </Pressable>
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
  subtitle: {
    color: c.textMuted,
    fontSize: font.sm,
    lineHeight: 20,
  },
  section: { padding: spacing.md, gap: spacing.md },
  sectionTag: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: c.border,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  linkText: { color: c.textMuted, fontSize: font.md },
  footer: { padding: spacing.md },
});
}


