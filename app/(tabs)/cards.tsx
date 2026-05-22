import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { formStyles } from '@/components/form/form-styles';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { useGlassUi } from '@/providers/InterfaceSettingsProvider';
import { glassVariants } from '@/constants/glass';
import { EmptyState } from '@/components/EmptyState';
import {
  TabListSkeletonHeader,
  TabListSkeletonRow,
  skeletonListKeys,
} from '@/components/Skeleton';
import { useTabScreenFocus } from '@/hooks/useTabScreenFocus';
import { getTabCache, setTabCache } from '@/services/tab-data-cache';
import { loadCardsTabCache, type CardsTabCache } from '@/services/tab-prefetch';
import { FAB } from '@/components/FAB';
import { CARD_COLORS } from '@/constants/cardColors';
import { tabScreenTitleBlock } from '@/constants/tab-screen-layout';
import { colors, font, radius, spacing } from '@/constants/theme';
import { useTabScreenLayout } from '@/hooks/useTabScreenLayout';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { PressableCard } from '@/components/PressableCard';
import { haptic } from '@/utils/haptics';
import { getAccounts } from '@/services/accounts';
import {
  createCreditCard,
  deleteCreditCard,
  getCreditCards,
  updateCreditCard,
} from '@/services/creditCards';
import { Account, CreditCard } from '@/types';
import { formatCurrency } from '@/utils/format';
import { centsToReais, reaisToCents } from '@/utils/currency';
import { parseDay } from '@/utils/parse';

export default function CardsScreen() {
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const tabLayout = useTabScreenLayout();
  const router = useRouter();
  const { confirm, alert } = useConfirmDialog();
  const initial = getTabCache<CardsTabCache>('cards');
  const [cards, setCards] = useState<CreditCard[]>(initial?.cards ?? []);
  const [accounts, setAccounts] = useState<Account[]>(initial?.accounts ?? []);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editing, setEditing] = useState<CreditCard | null>(null);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [limitCents, setLimitCents] = useState(0);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [closingDay, setClosingDay] = useState('5');
  const [dueDay, setDueDay] = useState('12');
  const [color, setColor] = useState<string>(CARD_COLORS[0]);
  const [active, setActive] = useState(true);
  const { markAttempted, resetAttempted, fieldError } = useFormValidation();

  const refresh = useCallback(() => {
    const next = loadCardsTabCache();
    setTabCache('cards', next);
    setCards(next.cards);
    const accs = next.accounts;
    setAccounts(accs);
    if (accs.length > 0 && accountId === null) setAccountId(accs[0].id);
  }, [accountId]);

  const { showPlaceholder } = useTabScreenFocus('cards', refresh);
  const isSkeleton = showPlaceholder && cards.length === 0;
  const listData = isSkeleton ? skeletonListKeys(3) : cards;

  function resetForm() {
    setName('');
    setBrand('');
    setLimitCents(0);
    setClosingDay('5');
    setDueDay('12');
    setColor(CARD_COLORS[0]);
    setActive(true);
    if (accounts.length > 0) setAccountId(accounts[0].id);
    resetAttempted();
  }

  function openCreate() {
    setEditing(null);
    resetForm();
    setSheetVisible(true);
  }

  function openEdit(card: CreditCard) {
    setEditing(card);
    setName(card.name);
    setBrand(card.brand ?? '');
    setLimitCents(reaisToCents(card.creditLimit));
    setAccountId(card.accountId);
    setClosingDay(String(card.closingDay));
    setDueDay(String(card.dueDay));
    setColor(card.color ?? CARD_COLORS[0]);
    setActive(card.active);
    setSheetVisible(true);
  }

  function handleClose() {
    Keyboard.dismiss();
    setSheetVisible(false);
  }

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

  function handleSave() {
    markAttempted();
    if (hasFormErrors) return;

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
      if (editing) {
        updateCreditCard(editing.id, payload);
      } else {
        createCreditCard(payload);
      }
      Keyboard.dismiss();
      setSheetVisible(false);
      refresh();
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
    if (!editing) return;
    confirm({
      title: 'Excluir cartão',
      message: `Deseja excluir "${editing.name}"? Só é possível se não houver faturas em aberto.`,
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        try {
          deleteCreditCard(editing.id);
          Keyboard.dismiss();
          setSheetVisible(false);
          refresh();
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
    <SafeAreaView style={styles.safe} edges={tabLayout.safeEdges}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <FlatList
        style={[tabLayout.listStyle, listStyle]}
        data={listData}
        keyExtractor={(item) => (isSkeleton ? item : String((item as CreditCard).id))}
        contentContainerStyle={tabLayout.contentContainerStyle}
        {...tabLayout.flatListProps}
        ListHeaderComponent={
          isSkeleton ? (
            <TabListSkeletonHeader variant="cards" />
          ) : (
            <Text style={styles.screenTitle}>Cartões</Text>
          )
        }
        renderItem={({ item }) =>
          isSkeleton ? (
            <TabListSkeletonRow variant="card" />
          ) : (
            <CreditCardRow
              card={item as CreditCard}
              onPress={() => {
                haptic.select();
                router.push({
                  pathname: '/card/[id]',
                  params: { id: String((item as CreditCard).id) },
                });
              }}
              onLongPress={() => openEdit(item as CreditCard)}
            />
          )
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListEmptyComponent={
          isSkeleton ? null : (
            <EmptyState
              icon="credit-card"
              message="Nenhum cartão cadastrado"
              subtitle='Toque em "+" para adicionar um cartão de crédito.'
            />
          )
        }
      />

      <FAB onPress={openCreate} />

      <AppBottomSheet visible={sheetVisible} onClose={handleClose}>
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>
            {editing ? 'Editar cartão' : 'Novo cartão'}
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

          {editing && (
            <View style={styles.activeRow}>
              <Text style={formStyles.label}>Cartão ativo</Text>
              <Switch
                value={active}
                onValueChange={setActive}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          )}

          <View style={styles.actions}>
            <Button label="Cancelar" onPress={handleClose} variant="ghost" style={styles.flex1} />
            <Button
              label={editing ? 'Salvar' : 'Criar'}
              onPress={handleSave}
              loading={loading}
              style={styles.flex1}
            />
          </View>

          {editing && (
            <Pressable onPress={handleDelete} style={styles.deleteBtn}>
              <MaterialIcons name="delete-outline" size={18} color={colors.expense} />
              <Text style={styles.deleteLabel}>Excluir cartão</Text>
            </Pressable>
          )}
        </View>
      </AppBottomSheet>
    </SafeAreaView>
  );
}

function CreditCardRow({
  card,
  onPress,
  onLongPress,
}: {
  card: CreditCard;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const { glassEnabled } = useGlassUi();
  const accent = card.color ?? colors.primary;
  const used = card.usedLimit ?? 0;
  const available = card.creditLimit - used;
  const usagePct = card.creditLimit > 0 ? Math.min(used / card.creditLimit, 1) : 0;

  return (
    <PressableCard onPress={onPress} onLongPress={onLongPress}>
        <View
          style={[
            styles.cardVisual,
            glassEnabled
              ? styles.cardVisualGlass
              : { borderColor: `${accent}44` },
          ]}
        >
          <View style={[styles.cardAccent, { backgroundColor: accent }]} />
          <View style={styles.cardBody}>
            <View style={styles.cardTop}>
              <View>
                <Text style={styles.cardName}>{card.name}</Text>
                {card.brand ? (
                  <Text style={styles.cardBrand}>{card.brand}</Text>
                ) : null}
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.textSubtle} />
            </View>
            <Text style={styles.cardLimit}>{formatCurrency(card.creditLimit)}</Text>
            <View style={styles.usageBar}>
              <View
                style={[
                  styles.usageFill,
                  { width: `${usagePct * 100}%`, backgroundColor: accent },
                ]}
              />
            </View>
            <View style={styles.cardFooter}>
              <Text style={styles.cardMeta}>
                Usado {formatCurrency(used)} · Disp. {formatCurrency(available)}
              </Text>
              <Text style={styles.cardMeta}>
                Fecha dia {card.closingDay} · Vence dia {card.dueDay}
              </Text>
            </View>
            {!card.active && (
              <View style={styles.inactiveBadge}>
                <Text style={styles.inactiveText}>Inativo</Text>
              </View>
            )}
          </View>
        </View>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  screenTitle: {
    ...tabScreenTitleBlock,
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  cardVisual: {
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardVisualGlass: {
    backgroundColor: glassVariants.base.androidBackground,
    borderColor: glassVariants.base.border,
  },
  cardAccent: { height: 4 },
  cardBody: { padding: spacing.lg, gap: spacing.sm },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardName: { color: colors.text, fontSize: font.lg, fontWeight: '600' },
  cardBrand: { color: colors.textMuted, fontSize: font.sm, marginTop: 2 },
  cardLimit: { color: colors.text, fontSize: font.xl, fontWeight: '700', letterSpacing: -0.5 },
  usageBar: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  usageFill: { height: '100%', borderRadius: 2 },
  cardFooter: { gap: 2 },
  cardMeta: { color: colors.textMuted, fontSize: font.sm },
  inactiveBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  inactiveText: { color: colors.textMuted, fontSize: font.sm },
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: colors.text, fontSize: font.xl, fontWeight: '700' },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex1: { flex: 1 },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.sm,
  },
  chipActive: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  chipLabel: { color: colors.textMuted, fontSize: font.md },
  chipLabelActive: { color: colors.primary, fontWeight: '600' },
  colorRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorDotSelected: { borderWidth: 2, borderColor: colors.text },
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
  deleteLabel: { color: colors.expense, fontSize: font.md, fontWeight: '500' },
});
