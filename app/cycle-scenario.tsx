import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Stack } from 'expo-router';

import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { SurfaceCard } from '@/components/SurfaceCard';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { evaluateSpendingScenario } from '@/services/financial-cycle/scenario';
import type { SpendingScenarioResult } from '@/services/financial-cycle/scenario';
import { formatCurrency } from '@/utils/format';

export default function CycleScenarioScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const [extraCents, setExtraCents] = useState(0);
  const [deferredCents, setDeferredCents] = useState(0);
  const [result, setResult] = useState<SpendingScenarioResult | null>(null);

  const run = useCallback(() => {
    setResult(
      evaluateSpendingScenario({
        extraExpense: extraCents / 100,
        deferredObligation: deferredCents / 100,
      })
    );
  }, [extraCents, deferredCents]);

  useFocusEffect(run);

  return (
    <>
      <Stack.Screen options={{ title: 'Simular cenário' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.intro}>
            Veja como uma despesa extra ou o adiamento de uma obrigação afetaria seu
            disponível planejado neste ciclo.
          </Text>

          <SurfaceCard style={styles.card}>
            <FormField label="Despesa extra neste ciclo">
              <CurrencyInput valueCents={extraCents} onChangeCents={setExtraCents} />
            </FormField>
            <FormField
              label="Obrigação adiada (reduz compromissos)"
              hint="Valor que não vencerá mais neste ciclo"
            >
              <CurrencyInput
                valueCents={deferredCents}
                onChangeCents={setDeferredCents}
              />
            </FormField>
            <Button label="Simular" onPress={run} />
          </SurfaceCard>

          {result?.configured && (
            <SurfaceCard style={styles.resultCard}>
              <Text style={styles.sectionLabel}>Resultado</Text>
              <View style={styles.baselineRow}>
                <Text style={styles.baselineLabel}>Disponível atual</Text>
                <Text style={styles.baselineValue}>
                  {formatCurrency(result.baselineAvailable)}
                </Text>
              </View>
              <View style={styles.baselineRow}>
                <Text style={styles.baselineLabel}>Após cenário</Text>
                <Text
                  style={[
                    styles.baselineValue,
                    {
                      color:
                        result.scenarioAvailable >= 0
                          ? colors.income
                          : colors.expense,
                    },
                  ]}
                >
                  {formatCurrency(result.scenarioAvailable)}
                </Text>
              </View>
              <Text style={styles.resultMessage}>{result.message}</Text>
            </SurfaceCard>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  intro: { color: c.textMuted, fontSize: font.md, lineHeight: 22 },
  card: { padding: spacing.md, gap: spacing.md },
  resultCard: { padding: spacing.md, gap: spacing.md },
  sectionLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  baselineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  baselineLabel: { color: c.textMuted, fontSize: font.md },
  baselineValue: { color: c.text, fontSize: font.md, fontWeight: '700' },
  resultMessage: { color: c.text, fontSize: font.md, lineHeight: 22 },
});
}


