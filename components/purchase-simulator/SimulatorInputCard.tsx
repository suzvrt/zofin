import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { SurfaceCard } from '@/components/SurfaceCard';
import { colors, font, radius, spacing } from '@/constants/theme';
import type { InvestmentReference } from '@/services/purchase-simulator';
import { haptic } from '@/utils/haptics';

export type SimulatorDraft = {
  productCents: number;
  availableCents: number;
  installments: string;
  interestPercent: string;
  cdiPercent: string;
  reference: InvestmentReference;
};

type ReferenceOption = {
  key: string;
  label: string;
  value: InvestmentReference;
};

const REFERENCE_OPTIONS: ReferenceOption[] = [
  { key: 'cdb100', label: 'CDB 100% CDI', value: { kind: 'cdb', cdiPercent: 100 } },
  { key: 'cdb105', label: 'CDB 105% CDI', value: { kind: 'cdb', cdiPercent: 105 } },
  { key: 'cdb110', label: 'CDB 110% CDI', value: { kind: 'cdb', cdiPercent: 110 } },
  { key: 'poupanca', label: 'Poupança', value: { kind: 'poupanca' } },
];

function isSameReference(a: InvestmentReference, b: InvestmentReference): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'cdb' && b.kind === 'cdb') return a.cdiPercent === b.cdiPercent;
  return true;
}

type Props = {
  draft: SimulatorDraft;
  onChange: (patch: Partial<SimulatorDraft>) => void;
};

export function SimulatorInputCard({ draft, onChange }: Props) {
  const selectReference = useCallback(
    (value: InvestmentReference) => {
      haptic.light();
      onChange({ reference: value });
    },
    [onChange]
  );

  const onlyNumeric = useCallback((text: string) => text.replace(/[^0-9]/g, ''), []);
  const onlyDecimal = useCallback(
    (text: string) => text.replace(',', '.').replace(/[^0-9.]/g, ''),
    []
  );

  const isPoupanca = draft.reference.kind === 'poupanca';

  return (
    <SurfaceCard style={styles.card}>
      <FormField label="Valor do produto">
        <CurrencyInput
          valueCents={draft.productCents}
          onChangeCents={(c) => onChange({ productCents: c })}
        />
      </FormField>

      <FormField
        label="Disponível em conta"
        hint="Quanto você tem hoje. Se cobrir o valor, libera a opção à vista."
      >
        <CurrencyInput
          valueCents={draft.availableCents}
          onChangeCents={(c) => onChange({ availableCents: c })}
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
        <FormField label="Juros do parcelamento (% a.m.)" style={styles.rowItem}>
          <FormInput
            value={draft.interestPercent}
            onChangeText={(t) => onChange({ interestPercent: onlyDecimal(t) })}
            keyboardType="decimal-pad"
            placeholder="0"
            maxLength={6}
          />
        </FormField>
      </View>

      <FormField
        label="Investimento de referência"
        hint={
          isPoupanca
            ? 'Poupança: 0,5% a.m. fixo e isenta de IR.'
            : 'CDB com liquidez diária. IR regressivo sobre o rendimento.'
        }
      >
        <View style={styles.chips}>
          {REFERENCE_OPTIONS.map((option) => {
            const selected = isSameReference(draft.reference, option.value);
            return (
              <Pressable
                key={option.key}
                onPress={() => selectReference(option.value)}
                style={[styles.chip, selected && styles.chipSelected]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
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
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  rowItem: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  chipLabel: { color: colors.textMuted, fontSize: font.md, fontWeight: '500' },
  chipLabelSelected: { color: colors.text, fontWeight: '700' },
  inputDisabled: { opacity: 0.5 },
});
