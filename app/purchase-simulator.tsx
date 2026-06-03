import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { CashDiscountInsightCard } from '@/components/purchase-simulator/CashDiscountInsightCard';
import { CostComparisonBars } from '@/components/purchase-simulator/CostComparisonBars';
import { EntradaOptimizerCard } from '@/components/purchase-simulator/EntradaOptimizerCard';
import { HybridPaymentCard } from '@/components/purchase-simulator/HybridPaymentCard';
import { HybridResultCard } from '@/components/purchase-simulator/HybridResultCard';
import {
  SimulatorInputCard,
  userMinDiscountFromKey,
  type SimulatorDraft,
} from '@/components/purchase-simulator/SimulatorInputCard';
import { ScenarioResultCard } from '@/components/purchase-simulator/ScenarioResultCard';
import { WinnerHighlight } from '@/components/purchase-simulator/WinnerHighlight';
import type { HybridDraft } from '@/components/purchase-simulator/simulator-draft';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { getTotalBalance } from '@/services/accounts';
import { getCdiAnnualRatePercent } from '@/services/investment-settings';
import {
  motoExampleHybridInput,
  optimizeDownPayment,
  simulateHybridPurchase,
  simulatePurchase,
} from '@/services/purchase-simulator';
import { centsToReais, reaisToCents } from '@/utils/currency';

function buildInitialDraft(): SimulatorDraft {
  const totalBalance = getTotalBalance();
  const cdiPercent = getCdiAnnualRatePercent();
  return {
    mode: 'simple',
    productCents: 0,
    availableCents: totalBalance > 0 ? reaisToCents(totalBalance) : 0,
    installments: '12',
    interestPercent: '0',
    cdiPercent: cdiPercent ? String(Number(cdiPercent.toFixed(2))) : '13.65',
    reference: { kind: 'cdb', cdiPercent: 100 },
    offeredCashCents: 0,
    userMinDiscountKey: 'none',
  };
}

function buildInitialHybridDraft(): HybridDraft {
  return {
    listPriceCents: 0,
    downPaymentCents: 0,
    interestFreeCents: 0,
    interestFreeInstallments: '3',
    financedCents: 0,
    financedInstallments: '12',
    cardFixedPercent: '3.5',
    cardPerInstallmentPercent: '1.5',
  };
}

export default function PurchaseSimulatorScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();

  const [draft, setDraft] = useState<SimulatorDraft>(buildInitialDraft);
  const [hybridDraft, setHybridDraft] = useState<HybridDraft>(buildInitialHybridDraft);
  const onChange = useCallback((patch: Partial<SimulatorDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const onHybridChange = useCallback((patch: Partial<HybridDraft>) => {
    setHybridDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const fillMotoExample = useCallback(() => {
    const available = centsToReais(draft.availableCents) || 15000;
    const cdi = (parseFloat(draft.cdiPercent) || 13.65) / 100;
    const example = motoExampleHybridInput(available, draft.reference, cdi);
    setHybridDraft({
      listPriceCents: reaisToCents(example.listPrice),
      downPaymentCents: reaisToCents(example.downPayment),
      interestFreeCents: reaisToCents(example.interestFreePrincipal),
      interestFreeInstallments: String(example.interestFreeInstallments),
      financedCents: reaisToCents(example.financedPrincipal),
      financedInstallments: String(example.financedInstallments),
      cardFixedPercent: String(example.cardFixedPercent),
      cardPerInstallmentPercent: String(example.cardPerInstallmentPercent),
    });
    setDraft((prev) => ({
      ...prev,
      mode: 'hybrid',
      availableCents: reaisToCents(Math.max(available, example.downPayment)),
    }));
  }, [draft.availableCents, draft.cdiPercent, draft.reference]);

  const simpleResult = useMemo(() => {
    if (draft.mode !== 'simple') return null;
    const product = centsToReais(draft.productCents);
    const installments = parseInt(draft.installments, 10);
    if (!(product > 0) || !(installments >= 1)) return null;

    const offered =
      draft.offeredCashCents > 0 ? centsToReais(draft.offeredCashCents) : null;

    return simulatePurchase({
      productValue: product,
      installments,
      monthlyInterest: (parseFloat(draft.interestPercent) || 0) / 100,
      reference: draft.reference,
      cdiAnnual: (parseFloat(draft.cdiPercent) || 0) / 100,
      availableCash: centsToReais(draft.availableCents),
      offeredCashPrice: offered,
      userMinDiscountPercent: userMinDiscountFromKey(draft.userMinDiscountKey),
    });
  }, [draft]);

  const hybridResult = useMemo(() => {
    if (draft.mode !== 'hybrid') return null;
    const listPrice = centsToReais(hybridDraft.listPriceCents);
    if (listPrice <= 0) return null;

    const input = {
      listPrice,
      downPayment: centsToReais(hybridDraft.downPaymentCents),
      interestFreePrincipal: centsToReais(hybridDraft.interestFreeCents),
      interestFreeInstallments: parseInt(hybridDraft.interestFreeInstallments, 10) || 1,
      financedPrincipal: centsToReais(hybridDraft.financedCents),
      financedInstallments: parseInt(hybridDraft.financedInstallments, 10) || 1,
      cardFixedPercent: parseFloat(hybridDraft.cardFixedPercent) || 0,
      cardPerInstallmentPercent: parseFloat(hybridDraft.cardPerInstallmentPercent) || 0,
      reference: draft.reference,
      cdiAnnual: (parseFloat(draft.cdiPercent) || 0) / 100,
      availableCash: centsToReais(draft.availableCents),
    };

    const simulation = simulateHybridPurchase(input);
    const entradaInsight = simulation.structureValid
      ? optimizeDownPayment(input)
      : null;

    return { ...simulation, entradaInsight };
  }, [draft, hybridDraft]);

  const hasResult =
    draft.mode === 'simple' ? simpleResult != null : hybridResult?.structureValid === true;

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
            Veja se o desconto à vista da loja supera o que você ganha deixando o dinheiro
            rendendo ao parcelar — ou monte um plano com entrada e parcelas mistas.
          </Text>

          <View style={styles.segmentRow}>
            <Pressable
              style={[styles.segment, draft.mode === 'simple' && styles.segmentActive]}
              onPress={() => onChange({ mode: 'simple' })}
            >
              <Text
                style={[
                  styles.segmentText,
                  draft.mode === 'simple' && styles.segmentTextActive,
                ]}
              >
                Simples
              </Text>
            </Pressable>
            <Pressable
              style={[styles.segment, draft.mode === 'hybrid' && styles.segmentActive]}
              onPress={() => onChange({ mode: 'hybrid' })}
            >
              <Text
                style={[
                  styles.segmentText,
                  draft.mode === 'hybrid' && styles.segmentTextActive,
                ]}
              >
                Entrada + parcelas
              </Text>
            </Pressable>
          </View>

          {draft.mode === 'hybrid' ? (
            <HybridPaymentCard
              draft={hybridDraft}
              onChange={onHybridChange}
              onFillMotoExample={fillMotoExample}
            />
          ) : null}

          <SimulatorInputCard draft={draft} onChange={onChange} />

          {draft.mode === 'simple' && simpleResult ? (
            <>
              {simpleResult.cashDiscount ? (
                <CashDiscountInsightCard insight={simpleResult.cashDiscount} />
              ) : null}

              <WinnerHighlight
                winnerId={simpleResult.winnerId}
                explanation={simpleResult.winnerExplanation}
              />

              <View style={styles.cards}>
                {simpleResult.scenarios.map((scenario) => (
                  <ScenarioResultCard
                    key={scenario.id}
                    scenario={scenario}
                    isWinner={scenario.id === simpleResult.winnerId}
                    cashDiscount={simpleResult.cashDiscount}
                  />
                ))}
              </View>

              <CostComparisonBars
                scenarios={simpleResult.scenarios}
                winnerId={simpleResult.winnerId}
              />
            </>
          ) : null}

          {draft.mode === 'hybrid' && hybridResult?.structureValid ? (
            <>
              {hybridResult.cashDiscount ? (
                <CashDiscountInsightCard insight={hybridResult.cashDiscount} />
              ) : null}

              <HybridResultCard scenario={hybridResult.scenario} />

              {hybridResult.entradaInsight ? (
                <EntradaOptimizerCard insight={hybridResult.entradaInsight} />
              ) : null}
            </>
          ) : null}

          {draft.mode === 'hybrid' &&
          hybridResult &&
          !hybridResult.structureValid &&
          hybridResult.structureError ? (
            <Text style={styles.error}>{hybridResult.structureError}</Text>
          ) : null}

          {!hasResult ? (
            <Text style={styles.placeholder}>
              {draft.mode === 'simple'
                ? 'Informe o valor do produto e o número de parcelas para ver a comparação.'
                : 'Informe a etiqueta e a estrutura do pagamento (entrada + blocos).'}
            </Text>
          ) : null}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    content: { padding: spacing.md, paddingBottom: spacing.xl * 2, gap: spacing.md },
    intro: { color: c.textMuted, fontSize: font.md, lineHeight: 21 },
    segmentRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      backgroundColor: c.card,
      borderRadius: radius.md,
      padding: spacing.xs,
      borderWidth: 1,
      borderColor: c.border,
    },
    segment: {
      flex: 1,
      paddingVertical: spacing.sm,
      alignItems: 'center',
      borderRadius: radius.sm,
    },
    segmentActive: { backgroundColor: c.primaryMuted },
    segmentText: { color: c.textMuted, fontSize: font.md, fontWeight: '600' },
    segmentTextActive: { color: c.text },
    cards: { gap: spacing.md },
    placeholder: {
      color: c.textSubtle,
      fontSize: font.md,
      lineHeight: 21,
      textAlign: 'center',
      paddingVertical: spacing.lg,
    },
    error: {
      color: c.expense,
      fontSize: font.md,
      lineHeight: 21,
      textAlign: 'center',
    },
  });
}
