import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useThemedStyles } from '@/utils/themed-styles';
import {
  financedTotalWithStoreRate,
  storeCardTotalRatePercent,
} from '@/services/purchase-simulator';
import { formatCurrency } from '@/utils/format';
import { centsToReais } from '@/utils/currency';

import type { HybridDraft } from './simulator-draft';

type Props = {
  draft: HybridDraft;
  onChange: (patch: Partial<HybridDraft>) => void;
  onFillMotoExample: () => void;
};

export function HybridPaymentCard({ draft, onChange, onFillMotoExample }: Props) {
  const styles = useThemedStyles(createStyles);

  const onlyNumeric = (text: string) => text.replace(/[^0-9]/g, '');
  const onlyDecimal = (text: string) =>
    text.replace(',', '.').replace(/[^0-9.]/g, '');

  const listPrice = centsToReais(draft.listPriceCents);
  const down = centsToReais(draft.downPaymentCents);
  const freePrincipal = centsToReais(draft.interestFreeCents);
  const finPrincipal = centsToReais(draft.financedCents);
  const sum = down + freePrincipal + finPrincipal;
  const nFin = parseInt(draft.financedInstallments, 10) || 0;
  const fixedP = parseFloat(draft.cardFixedPercent) || 0;
  const perP = parseFloat(draft.cardPerInstallmentPercent) || 0;

  const preview = useMemo(() => {
    if (nFin < 1 || finPrincipal <= 0) return null;
    const rate = storeCardTotalRatePercent(nFin, fixedP, perP);
    const total = financedTotalWithStoreRate(finPrincipal, nFin, fixedP, perP);
    return { rate, total };
  }, [nFin, finPrincipal, fixedP, perP]);

  const structureHint = useMemo(() => {
    if (listPrice <= 0) return null;
    const diff = Math.abs(sum - listPrice);
    if (diff <= 0.02) return null;
    return `Soma ${formatCurrency(sum)} ≠ etiqueta ${formatCurrency(listPrice)}.`;
  }, [listPrice, sum]);

  const autoAdjustFinanced = () => {
    const remaining = Math.max(0, listPrice - down - freePrincipal);
    onChange({ financedCents: Math.round(remaining * 100) });
  };

  return (
    <SurfaceCard style={styles.card}>
      <Text style={styles.sectionTitle}>Estrutura do pagamento</Text>

      <FormField label="Preço de etiqueta">
        <CurrencyInput
          valueCents={draft.listPriceCents}
          onChangeCents={(c) => onChange({ listPriceCents: c })}
        />
      </FormField>

      <FormField label="Entrada (Pix / à vista na loja)">
        <CurrencyInput
          valueCents={draft.downPaymentCents}
          onChangeCents={(c) => onChange({ downPaymentCents: c })}
        />
      </FormField>

      <FormField label="Valor sem juros">
        <CurrencyInput
          valueCents={draft.interestFreeCents}
          onChangeCents={(c) => onChange({ interestFreeCents: c })}
        />
      </FormField>
      <FormField label="Parcelas (sem juros)">
        <FormInput
          value={draft.interestFreeInstallments}
          onChangeText={(t) => onChange({ interestFreeInstallments: onlyNumeric(t) })}
          keyboardType="number-pad"
          placeholder="3"
          maxLength={3}
        />
      </FormField>

      <FormField
        label="Valor com juros (cartão)"
        hint={structureHint ?? 'Pode ajustar automaticamente pelo restante.'}
      >
        <CurrencyInput
          valueCents={draft.financedCents}
          onChangeCents={(c) => onChange({ financedCents: c })}
        />
      </FormField>
      {structureHint ? (
        <Button label="Ajustar valor com juros" variant="ghost" onPress={autoAdjustFinanced} />
      ) : null}

      <View style={styles.row}>
        <FormField label="Parcelas" style={styles.rowItem}>
          <FormInput
            value={draft.financedInstallments}
            onChangeText={(t) => onChange({ financedInstallments: onlyNumeric(t) })}
            keyboardType="number-pad"
            placeholder="12"
            maxLength={3}
          />
        </FormField>
        <FormField
          label="Taxa fixa (%)"
          hint="Ex.: 3,5"
          style={styles.rowItem}
        >
          <FormInput
            value={draft.cardFixedPercent}
            onChangeText={(t) => onChange({ cardFixedPercent: onlyDecimal(t) })}
            keyboardType="decimal-pad"
            maxLength={5}
          />
        </FormField>
      </View>

      <FormField label="Taxa por parcela (%)" hint="+1,5% a cada parcela a partir de 2x">
        <FormInput
          value={draft.cardPerInstallmentPercent}
          onChangeText={(t) => onChange({ cardPerInstallmentPercent: onlyDecimal(t) })}
          keyboardType="decimal-pad"
          maxLength={5}
        />
      </FormField>

      {preview ? (
        <Text style={styles.preview}>
          Taxa total em {nFin}x: {preview.rate.toFixed(1).replace('.', ',')}% →{' '}
          {formatCurrency(preview.total)} no bloco com juros
        </Text>
      ) : null}

      <Button label="Preencher exemplo (moto)" variant="ghost" onPress={onFillMotoExample} />
    </SurfaceCard>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: { padding: spacing.md, gap: spacing.md },
    sectionTitle: { color: c.text, fontSize: font.lg, fontWeight: '700' },
    row: { flexDirection: 'row', gap: spacing.md },
    rowItem: { flex: 1 },
    preview: { color: c.textMuted, fontSize: font.md, lineHeight: 20 },
  });
}
