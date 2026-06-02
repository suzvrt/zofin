import React, { useEffect, useMemo, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { useFormStyles } from '@/hooks/useFormStyles';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import {
  createAccount,
  deleteAccount,
  updateAccount,
} from '@/services/accounts';
import { getCdiAnnualRatePercent } from '@/services/investment-settings';
import { Account, AccountType, YieldType } from '@/types';
import { centsToReais, reaisToCents } from '@/utils/currency';

type Props = {
  visible: boolean;
  onClose: () => void;
  account?: Account | null;
  onSaved?: () => void;
  onDeleted?: () => void;
};

export function AccountFormSheet({  visible,
  onClose,
  account,
  onSaved,
  onDeleted,
}: Props) {
  const formStyles = useFormStyles();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { confirm, alert } = useConfirmDialog();
  const { markAttempted, resetAttempted, fieldError } = useFormValidation();

  const [name, setName] = useState('');
  const [initialBalanceCents, setInitialBalanceCents] = useState(0);
  const [accountType, setAccountType] = useState<AccountType>('transactional');
  const [yieldType, setYieldType] = useState<YieldType>('cdi_percent');
  const [percentageOfCDI, setPercentageOfCDI] = useState('100');
  const [fixedAnnual, setFixedAnnual] = useState('');
  const [loading, setLoading] = useState(false);

  const isEditing = account != null;
  const isYield = accountType === 'yield_account';
  const cdiPercent = getCdiAnnualRatePercent();

  useEffect(() => {
    if (!visible) return;

    if (account) {
      setName(account.name);
      setInitialBalanceCents(
        account.initialBalance > 0 ? reaisToCents(account.initialBalance) : 0
      );
      setAccountType(account.accountType);
      setYieldType(account.yieldType ?? 'cdi_percent');
      setPercentageOfCDI(
        account.percentageOfCDI != null ? String(account.percentageOfCDI) : '100'
      );
      setFixedAnnual(
        account.fixedAnnualRate != null
          ? String(
              (account.fixedAnnualRate > 1
                ? account.fixedAnnualRate
                : account.fixedAnnualRate * 100
              ).toFixed(2)
            )
          : ''
      );
    } else {
      setName('');
      setInitialBalanceCents(0);
      setAccountType('transactional');
      setYieldType('cdi_percent');
      setPercentageOfCDI('100');
      setFixedAnnual('');
    }
    resetAttempted();
  }, [visible, account, resetAttempted]);

  const formErrors = useMemo(() => {
    const errors: {
      name?: string;
      percentageOfCDI?: string;
      fixedAnnual?: string;
    } = {};

    if (!name.trim()) errors.name = 'Campo obrigatório';

    if (isYield && yieldType === 'cdi_percent') {
      const parsed = parseFloat(percentageOfCDI.replace(',', '.'));
      if (isNaN(parsed) || parsed <= 0) {
        errors.percentageOfCDI = percentageOfCDI.trim()
          ? 'Informe um valor válido'
          : 'Campo obrigatório';
      }
    }

    if (isYield && yieldType === 'fixed_annual') {
      const parsed = parseFloat(fixedAnnual.replace(',', '.'));
      if (isNaN(parsed) || parsed <= 0) {
        errors.fixedAnnual = fixedAnnual.trim()
          ? 'Informe um valor válido'
          : 'Campo obrigatório';
      }
    }

    return errors;
  }, [name, isYield, yieldType, percentageOfCDI, fixedAnnual]);

  const hasFormErrors = Object.keys(formErrors).length > 0;

  function handleClose() {
    Keyboard.dismiss();
    onClose();
  }

  function buildInput() {
    return {
      name: name.trim(),
      initialBalance: centsToReais(initialBalanceCents),
      accountType,
      yieldType: isYield ? yieldType : null,
      percentageOfCDI:
        isYield && yieldType === 'cdi_percent'
          ? parseFloat(percentageOfCDI.replace(',', '.'))
          : null,
      fixedAnnualRate:
        isYield && yieldType === 'fixed_annual'
          ? parseFloat(fixedAnnual.replace(',', '.'))
          : null,
    };
  }

  function handleSave() {
    markAttempted();
    if (hasFormErrors) return;

    const input = buildInput();
    setLoading(true);
    if (account) {
      updateAccount(account.id, input);
    } else {
      createAccount(input);
    }
    setLoading(false);
    Keyboard.dismiss();
    onClose();
    onSaved?.();
  }

  function handleDelete() {
    if (!account) return;

    confirm({
      title: 'Excluir conta',
      message: `Deseja excluir "${account.name}"? Todas as transações relacionadas também serão removidas.`,
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        try {
          deleteAccount(account.id);
          Keyboard.dismiss();
          onClose();
          onDeleted?.();
        } catch (e) {
          alert({
            title: 'Erro',
            message: e instanceof Error ? e.message : 'Não foi possível excluir.',
            variant: 'error',
          });
        }
      },
    });
  }

  return (
    <AppBottomSheet visible={visible} onClose={handleClose}>
      <View style={styles.sheetContent}>
        <Text style={styles.sheetTitle}>
          {isEditing ? 'Editar conta' : 'Nova conta'}
        </Text>

        <FormField label="Nome da conta" error={fieldError(formErrors.name)}>
          <FormInput
            value={name}
            onChangeText={setName}
            placeholder="Ex: Nubank, Mercado Pago..."
            returnKeyType="next"
            error={fieldError(formErrors.name)}
          />
        </FormField>

        <View style={styles.fieldGroup}>
          <Text style={formStyles.label}>Tipo</Text>
          <View style={styles.typeToggle}>
            <Pressable
              onPress={() => setAccountType('transactional')}
              style={[
                styles.typeBtn,
                accountType === 'transactional' && styles.typeBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.typeBtnLabel,
                  accountType === 'transactional' && styles.typeBtnLabelActive,
                ]}
              >
                Comum
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setAccountType('yield_account')}
              style={[
                styles.typeBtn,
                accountType === 'yield_account' && styles.typeBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.typeBtnLabel,
                  accountType === 'yield_account' && styles.typeBtnLabelActive,
                ]}
              >
                Remunerada
              </Text>
            </Pressable>
          </View>
        </View>

        {isYield ? (
          <>
            <View style={styles.fieldGroup}>
              <Text style={formStyles.label}>Rentabilidade</Text>
              <View style={styles.typeToggle}>
                <Pressable
                  onPress={() => setYieldType('cdi_percent')}
                  style={[
                    styles.typeBtn,
                    yieldType === 'cdi_percent' && styles.typeBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.typeBtnLabel,
                      yieldType === 'cdi_percent' && styles.typeBtnLabelActive,
                    ]}
                  >
                    % do CDI
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setYieldType('fixed_annual')}
                  style={[
                    styles.typeBtn,
                    yieldType === 'fixed_annual' && styles.typeBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.typeBtnLabel,
                      yieldType === 'fixed_annual' && styles.typeBtnLabelActive,
                    ]}
                  >
                    Taxa fixa
                  </Text>
                </Pressable>
              </View>
              <Text style={formStyles.hintText}>
                CDI global: {cdiPercent.toFixed(2)}% a.a. (ajuste na aba Invest.)
              </Text>
            </View>

            {yieldType === 'cdi_percent' ? (
              <FormField label="% do CDI" error={fieldError(formErrors.percentageOfCDI)}>
                <FormInput
                  value={percentageOfCDI}
                  onChangeText={setPercentageOfCDI}
                  keyboardType="decimal-pad"
                  placeholder="105"
                  error={fieldError(formErrors.percentageOfCDI)}
                />
              </FormField>
            ) : (
              <FormField label="Taxa fixa (% a.a.)" error={fieldError(formErrors.fixedAnnual)}>
                <FormInput
                  value={fixedAnnual}
                  onChangeText={setFixedAnnual}
                  keyboardType="decimal-pad"
                  placeholder="12"
                  error={fieldError(formErrors.fixedAnnual)}
                />
              </FormField>
            )}
          </>
        ) : null}

        <FormField
          label="Saldo inicial"
          hint="Saldo atual = inicial + transações. Rendimento é apenas projeção."
        >
          <CurrencyInput
            valueCents={initialBalanceCents}
            onChangeCents={setInitialBalanceCents}
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />
        </FormField>

        <View style={styles.actions}>
          <Button
            label="Cancelar"
            onPress={handleClose}
            variant="ghost"
            style={styles.flex1}
          />
          <Button
            label={isEditing ? 'Salvar' : 'Criar'}
            onPress={handleSave}
            loading={loading}
            style={styles.flex1}
          />
        </View>

        {isEditing ? (
          <Pressable onPress={handleDelete} style={styles.deleteBtn}>
            <MaterialIcons name="delete-outline" size={18} color={colors.expense} />
            <Text style={styles.deleteBtnLabel}>Excluir conta</Text>
          </Pressable>
        ) : null}
      </View>
    </AppBottomSheet>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  fieldGroup: { gap: spacing.xs },
  typeToggle: {
    flexDirection: 'row',
    backgroundColor: c.card,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: c.border,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  typeBtnActive: { backgroundColor: c.primaryMuted },
  typeBtnLabel: { color: c.textMuted, fontSize: font.sm, fontWeight: '600' },
  typeBtnLabelActive: { color: c.primary },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex1: { flex: 1 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  deleteBtnLabel: { color: c.expense, fontSize: font.md, fontWeight: '500' },
});
}

