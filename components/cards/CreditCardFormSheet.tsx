import React, { useEffect, useMemo, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { useFormStyles } from '@/hooks/useFormStyles';
import { CARD_COLORS } from '@/constants/cardColors';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { getAccounts } from '@/services/accounts';
import {
  createCreditCard,
  deleteCreditCard,
  updateCreditCard,
} from '@/services/creditCards';
import { Account, CreditCard } from '@/types';
import { centsToReais, reaisToCents } from '@/utils/currency';
import { parseDay } from '@/utils/parse';

type Props = {
  visible: boolean;
  onClose: () => void;
  card?: CreditCard | null;
  onSaved?: () => void;
  onDeleted?: () => void;
};

export function CreditCardFormSheet({  visible,
  onClose,
  card,
  onSaved,
  onDeleted,
}: Props) {
  const formStyles = useFormStyles();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { confirm, alert } = useConfirmDialog();
  const { markAttempted, resetAttempted, fieldError } = useFormValidation();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [limitCents, setLimitCents] = useState(0);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [closingDay, setClosingDay] = useState('5');
  const [dueDay, setDueDay] = useState('12');
  const [color, setColor] = useState<string>(CARD_COLORS[0]);
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(false);

  const isEditing = card != null;

  useEffect(() => {
    if (!visible) return;

    const accs = getAccounts();
    setAccounts(accs);

    if (card) {
      setName(card.name);
      setBrand(card.brand ?? '');
      setLimitCents(reaisToCents(card.creditLimit));
      setAccountId(card.accountId);
      setClosingDay(String(card.closingDay));
      setDueDay(String(card.dueDay));
      setColor(card.color ?? CARD_COLORS[0]);
      setActive(card.active);
    } else {
      setName('');
      setBrand('');
      setLimitCents(0);
      setClosingDay('5');
      setDueDay('12');
      setColor(CARD_COLORS[0]);
      setActive(true);
      setAccountId(accs.length > 0 ? accs[0].id : null);
    }
    resetAttempted();
  }, [visible, card, resetAttempted]);

  const formErrors = useMemo(() => {
    const errors: {
      name?: string;
      limit?: string;
      account?: string;
      closingDay?: string;
      dueDay?: string;
    } = {};

    if (!name.trim()) errors.name = 'Campo obrigatório';

    if (limitCents <= 0) {
      errors.limit = 'Campo obrigatório';
    }

    if (accounts.length > 0 && !accountId) {
      errors.account = 'Selecione uma conta';
    }

    if (parseDay(closingDay) === null) {
      errors.closingDay = closingDay.trim() ? 'Dia inválido (1–31)' : 'Campo obrigatório';
    }

    if (parseDay(dueDay) === null) {
      errors.dueDay = dueDay.trim() ? 'Dia inválido (1–31)' : 'Campo obrigatório';
    }

    return errors;
  }, [name, limitCents, accounts.length, accountId, closingDay, dueDay]);

  const hasFormErrors = Object.keys(formErrors).length > 0;

  function handleClose() {
    Keyboard.dismiss();
    onClose();
  }

  function handleSave() {
    markAttempted();
    if (hasFormErrors) return;
    if (!accountId) return;

    const creditLimit = centsToReais(limitCents);
    const close = parseDay(closingDay)!;
    const due = parseDay(dueDay)!;

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        brand: brand.trim() || null,
        creditLimit,
        accountId,
        closingDay: close,
        dueDay: due,
        color,
        active,
      };
      if (card) {
        updateCreditCard(card.id, payload);
      } else {
        createCreditCard(payload);
      }
      Keyboard.dismiss();
      onClose();
      onSaved?.();
    } catch (e) {
      alert({
        title: 'Erro',
        message: e instanceof Error ? e.message : 'Não foi possível salvar.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  function handleDelete() {
    if (!card) return;

    confirm({
      title: 'Excluir cartão',
      message: `Deseja excluir "${card.name}"? Só é possível se não houver faturas em aberto.`,
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        try {
          deleteCreditCard(card.id);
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
          {isEditing ? 'Editar cartão' : 'Novo cartão'}
        </Text>

        <FormField label="Nome" error={fieldError(formErrors.name)}>
          <FormInput
            value={name}
            onChangeText={setName}
            placeholder="Ex: Nubank Ultravioleta"
            error={fieldError(formErrors.name)}
          />
        </FormField>

        <FormField label="Bandeira (opcional)">
          <FormInput
            value={brand}
            onChangeText={setBrand}
            placeholder="Ex: Visa, Mastercard"
          />
        </FormField>

        <FormField label="Limite (R$)" error={fieldError(formErrors.limit)}>
          <CurrencyInput
            valueCents={limitCents}
            onChangeCents={setLimitCents}
            error={fieldError(formErrors.limit)}
          />
        </FormField>

        <FormField label="Conta para pagamento da fatura" error={fieldError(formErrors.account)}>
          {accounts.length === 0 ? (
            <Text style={formStyles.errorText}>Cadastre uma conta primeiro.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {accounts.map((acc) => (
                <Pressable
                  key={acc.id}
                  onPress={() => setAccountId(acc.id)}
                  style={[styles.chip, accountId === acc.id && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipLabel,
                      accountId === acc.id && styles.chipLabelActive,
                    ]}
                  >
                    {acc.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </FormField>

        <View style={styles.row}>
          <FormField
            label="Fechamento (dia)"
            style={styles.flex1}
            error={fieldError(formErrors.closingDay)}
          >
            <FormInput
              value={closingDay}
              onChangeText={setClosingDay}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="5"
              error={fieldError(formErrors.closingDay)}
            />
          </FormField>
          <FormField
            label="Vencimento (dia)"
            style={styles.flex1}
            error={fieldError(formErrors.dueDay)}
          >
            <FormInput
              value={dueDay}
              onChangeText={setDueDay}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="12"
              error={fieldError(formErrors.dueDay)}
            />
          </FormField>
        </View>

        <FormField label="Cor">
          <View style={styles.colorRow}>
            {CARD_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={[
                  styles.colorDot,
                  { backgroundColor: c },
                  color === c && styles.colorDotSelected,
                ]}
              />
            ))}
          </View>
        </FormField>

        {isEditing ? (
          <View style={styles.activeRow}>
            <Text style={formStyles.label}>Cartão ativo</Text>
            <Switch
              value={active}
              onValueChange={setActive}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button label="Cancelar" onPress={handleClose} variant="ghost" style={styles.flex1} />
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
            <Text style={styles.deleteLabel}>Excluir cartão</Text>
          </Pressable>
        ) : null}
      </View>
    </AppBottomSheet>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: c.text, fontSize: font.xl, fontWeight: '700' },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex1: { flex: 1 },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    marginRight: spacing.sm,
  },
  chipActive: { backgroundColor: c.primaryMuted, borderColor: c.primary },
  chipLabel: { color: c.textMuted, fontSize: font.md },
  chipLabelActive: { color: c.primary, fontWeight: '600' },
  colorRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorDotSelected: { borderWidth: 2, borderColor: c.text },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  deleteLabel: { color: c.expense, fontSize: font.md, fontWeight: '500' },
});
}

