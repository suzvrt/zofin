import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Stack } from 'expo-router';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { getFinancialCycleDashboard } from '@/services/financial-cycle/dashboard';
import { getCycleSavingsGoal } from '@/services/financial-settings';
import { getCycleBudgetSnapshot } from '@/services/salary-cycle';
import { getSpendingGoals } from '@/services/budgeting-services/spending-goals';
import { formatCurrency, formatFullDate } from '@/utils/format';

type PlanLink = {
  title: string;
  subtitle: string;
  route: string;
};

export default function CyclePlanScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const [summary, setSummary] = useState({
    configured: false,
    range: '',
    variableBudget: 0,
    savingsGoal: 0,
    limitsCount: 0,
  });

  const load = useCallback(() => {
    const dash = getFinancialCycleDashboard();
    const snapshot = getCycleBudgetSnapshot();
    const goals = getSpendingGoals(true);
    const savings = getCycleSavingsGoal();
    setSummary({
      configured: dash.configured && dash.cycle != null,
      range: dash.cycle
        ? `${formatFullDate(dash.cycle.cycleStart)} → ${formatFullDate(dash.cycle.cycleEnd)}`
        : '',
      variableBudget: snapshot?.variableBudgetTotal ?? 0,
      savingsGoal: savings,
      limitsCount: goals.length,
    });
  }, []);

  useFocusEffect(load);

  const links: PlanLink[] = [
    {
      title: 'Ciclo e receita',
      subtitle: 'Tipo de ciclo, dia de pagamento ou mês calendário',
      route: '/cycle-settings',
    },
    {
      title: 'Ritmo e teto variável',
      subtitle: 'Consumo do ciclo e meta diária dinâmica',
      route: '/spending-pace',
    },
    {
      title: 'Poupança e limites',
      subtitle: 'Reserva do ciclo e tetos por categoria',
      route: '/budget',
    },
    {
      title: 'Obrigações do ciclo',
      subtitle: 'Contas e faturas antes do fim do ciclo',
      route: '/(tabs)/bills',
    },
  ];

  return (
    <>
      <Stack.Screen options={{ title: 'Planejar ciclo' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.intro}>
            Defina como organiza este período. Poupança reserva dinheiro; limites
            são guardrails por categoria.
          </Text>

          {summary.configured ? (
            <SurfaceCard style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Ciclo ativo</Text>
              <Text style={styles.summaryValue}>{summary.range}</Text>
              <View style={styles.metrics}>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Teto variável</Text>
                  <Text style={styles.metricValue}>
                    {formatCurrency(summary.variableBudget)}
                  </Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Poupança reservada</Text>
                  <Text style={[styles.metricValue, { color: colors.primary }]}>
                    {formatCurrency(summary.savingsGoal)}
                  </Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Limites ativos</Text>
                  <Text style={styles.metricValue}>{summary.limitsCount}</Text>
                </View>
              </View>
            </SurfaceCard>
          ) : (
            <SurfaceCard style={styles.setupCard}>
              <Text style={styles.setupText}>
                Configure o ciclo para desbloquear o resumo do plano.
              </Text>
            </SurfaceCard>
          )}

          {links.map((link) => (
            <Pressable
              key={link.route}
              style={({ pressed }) => [styles.linkCard, pressed && styles.linkPressed]}
              onPress={() => router.push(link.route as never)}
            >
              <View style={styles.linkBody}>
                <Text style={styles.linkTitle}>{link.title}</Text>
                <Text style={styles.linkSubtitle}>{link.subtitle}</Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.textSubtle} />
            </Pressable>
          ))}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  intro: { color: c.textMuted, fontSize: font.md, lineHeight: 22 },
  summaryCard: { padding: spacing.md, gap: spacing.md },
  summaryLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryValue: { color: c.text, fontSize: font.lg, fontWeight: '600' },
  metrics: { gap: spacing.sm },
  metric: { flexDirection: 'row', justifyContent: 'space-between' },
  metricLabel: { color: c.textMuted, fontSize: font.md },
  metricValue: { color: c.text, fontSize: font.md, fontWeight: '600' },
  setupCard: { padding: spacing.md },
  setupText: { color: c.textMuted, fontSize: font.md },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: c.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    gap: spacing.md,
  },
  linkPressed: { opacity: 0.88 },
  linkBody: { flex: 1, gap: spacing.xs },
  linkTitle: { color: c.text, fontSize: font.md, fontWeight: '600' },
  linkSubtitle: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
});
}


