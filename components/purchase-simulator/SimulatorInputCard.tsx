import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { HorizontalOptionChips } from '@/components/form/HorizontalOptionChips';
import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

import {
  REFERENCE_CHIP_OPTIONS,
  referenceToChipKey,
  chipKeyToReference,
  USER_MIN_DISCOUNT_OPTIONS,
  type ReferenceChipKey,
  type SimulatorDraft,
  type UserMinDiscountKey,
} from './simulator-draft';

export type { SimulatorDraft, HybridDraft } from './simulator-draft';
export { REFERENCE_CHIP_OPTIONS, userMinDiscountFromKey } from './simulator-draft';

type Props = {
  draft: SimulatorDraft;
  onChange: (patch: Partial<SimulatorDraft>) => void;
};

export function SimulatorInputCard({ draft, onChange }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const onlyNumeric = useCallback((text: string) => text.replace(/[^0-9]/g, ''), []);
  const onlyDecimal = useCallback(
    (text: string) => text.replace(',', '.').replace(/[^0-9.]/g, ''),
    []
  );

  const isPoupanca = draft.reference.kind === 'poupanca';

  return (
    <SurfaceCard style={styles.card}>
      {draft.mode === 'simple' ? (
        <>
          <FormField label="Valor do produto">
            <CurrencyInput
              valueCents={draft.productCents}
              onChangeCents={(c) => onChange({ productCents: c })}
            />
          </FormField>

          <View style={styles.row}>
            <FormField label="Parcelas" style={styles.rowItem}>
              <FormInput
                value={draft.installments}
                onChangeText={(t) => onChange({ installments: onlyNumeric(t) })}
                keyboardType="number-pad"
                placeholder="12"
                maxLength={3}
              />
            </FormField>
            <FormField
              label="Juros (% a.m.)"
              hint="Taxa mensal do parcelamento com juros"
              style={styles.rowItem}
            >
              <FormInput
                value={draft.interestPercent}
                onChangeText={(t) => onChange({ interestPercent: onlyDecimal(t) })}
                keyboardType="decimal-pad"
                placeholder="0"
                maxLength={6}
              />
            </FormField>
          </View>
        </>
      ) : null}

      <FormField
        label="Disponível em conta"
        hint="Quanto você tem hoje. Se cobrir o valor, libera a opção à vista."
      >
        <CurrencyInput
          valueCents={draft.availableCents}
          onChangeCents={(c) => onChange({ availableCents: c })}
        />
      </FormField>

      {draft.mode === 'simple' ? (
        <FormField
          label="Preço à vista na loja (opcional)"
          hint="Se a loja oferece desconto, informe o valor à vista."
        >
          <CurrencyInput
            valueCents={draft.offeredCashCents}
            onChangeCents={(c) => onChange({ offeredCashCents: c })}
          />
        </FormField>
      ) : null}

      <FormField
        label="Investimento de referência"
        hint={
          isPoupanca
            ? 'Poupança: 0,5% a.m. fixo e isenta de IR.'
            : 'CDB com liquidez diária. IR regressivo sobre o rendimento.'
        }
      >
        <HorizontalOptionChips
          options={[...REFERENCE_CHIP_OPTIONS]}
          selectedKey={referenceToChipKey(draft.reference)}
          onSelect={(key) =>
            onChange({ reference: chipKeyToReference(key as ReferenceChipKey) })
          }
          edgeFadeColor={colors.card}
        />
      </FormField>

      <FormField
        label="CDI anual (%)"
        hint={isPoupanca ? 'Não afeta a poupança.' : 'Taxa usada para o rendimento do CDB.'}
      >
        <FormInput
          value={draft.cdiPercent}
          onChangeText={(t) => onChange({ cdiPercent: onlyDecimal(t) })}
          keyboardType="decimal-pad"
          placeholder="13.65"
          maxLength={6}
          editable={!isPoupanca}
          style={isPoupanca ? styles.inputDisabled : undefined}
        />
      </FormField>

      {draft.mode === 'simple' ? (
        <FormField
          label="Só compro à vista se desconto ≥"
          hint="Regra pessoal — comparada ao piso financeiro."
        >
          <HorizontalOptionChips
            options={[...USER_MIN_DISCOUNT_OPTIONS]}
            selectedKey={draft.userMinDiscountKey}
            onSelect={(key) =>
              onChange({ userMinDiscountKey: key as UserMinDiscountKey })
            }
            edgeFadeColor={colors.card}
          />
        </FormField>
      ) : null}
    </SurfaceCard>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: { padding: spacing.md, gap: spacing.md },
    row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
    rowItem: { flex: 1 },
    inputDisabled: { opacity: 0.5 },
  });
}
