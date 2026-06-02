import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';

import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import {
  SimulatorInputCard,
  type SimulatorDraft,
} from '@/components/purchase-simulator/SimulatorInputCard';
import { ScenarioResultCard } from '@/components/purchase-simulator/ScenarioResultCard';
import { WinnerHighlight } from '@/components/purchase-simulator/WinnerHighlight';
import { CostComparisonBars } from '@/components/purchase-simulator/CostComparisonBars';
import { BalanceEvolutionChart } from '@/components/purchase-simulator/BalanceEvolutionChart';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { getTotalBalance } from '@/services/accounts';
import { getCdiAnnualRatePercent } from '@/services/investment-settings';
import { simulatePurchase } from '@/services/purchase-simulator';
import { centsToReais, reaisToCents } from '@/utils/currency';

function buildInitialDraft(): SimulatorDraft {
  const totalBalance = getTotalBalance();
  const cdiPercent = getCdiAnnualRatePercent();
  return {
    productCents: 0,
    availableCents: totalBalance > 0 ? reaisToCents(totalBalance) : 0,
    installments: '12',
    interestPercent: '0',
    cdiPercent: cdiPercent ? String(Number(cdiPercent.toFixed(2))) : '13.65',
    reference: { kind: 'cdb', cdiPercent: 100 },
  };
}

export default function PurchaseSimulatorScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const [draft, setDraft] = useState<SimulatorDraft>(buildInitialDraft);
  const [showEvolution, setShowEvolution] = useState(false);

  const onChange = useCallback((patch: Partial<SimulatorDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const result = useMemo(() => {
    const product = centsToReais(draft.productCents);
    const installments = parseInt(draft.installments, 10);
    if (!(product > 0) || !(installments >= 1)) return null;

    return simulatePurchase({
      productValue: product,
      installments,
      monthlyInterest: (parseFloat(draft.interestPercent) || 0) / 100,
      reference: draft.reference,
      cdiAnnual: (parseFloat(draft.cdiPercent) || 0) / 100,
      availableCash: centsToReais(draft.availableCents),
    });
  }, [draft]);

  return (
    <>
      <Stack.Screen options={{ title: 'Simular compra' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.intro}>
            Compare pagar à vista, parcelar sem juros ou parcelar com juros — levando em
            conta quanto seu dinheiro renderia investido.
          </Text>

          <SimulatorInputCard draft={draft} onChange={onChange} />

          {result ? (
            <>
              <WinnerHighlight
                winnerId={result.winnerId}
                explanation={result.winnerExplanation}
              />

              <View style={styles.cards}>
                {result.scenarios.map((scenario) => (
                  <ScenarioResultCard
                    key={scenario.id}
                    scenario={scenario}
                    isWinner={scenario.id === result.winnerId}
                  />
                ))}
              </View>

              <CostComparisonBars
                scenarios={result.scenarios}
                winnerId={result.winnerId}
              />

              <Button
                label={showEvolution ? 'Ocultar evolução do saldo' : 'Ver evolução do saldo'}
                variant="ghost"
                onPress={() => setShowEvolution((v) => !v)}
              />

              {showEvolution ? (
                <BalanceEvolutionChart scenarios={result.scenarios} />
              ) : null}
            </>
          ) : (
            <Text style={styles.placeholder}>
              Informe o valor do produto e o número de parcelas para ver a comparação.
            </Text>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2, gap: spacing.md },
  intro: { color: c.textMuted, fontSize: font.md, lineHeight: 21 },
  cards: { gap: spacing.md },
  placeholder: {
    color: c.textSubtle,
    fontSize: font.md,
    lineHeight: 21,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
});
}

