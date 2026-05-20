import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FAB } from '@/components/FAB';
import { CARD_COLORS } from '@/constants/cardColors';
import { colors, font, radius, spacing } from '@/constants/theme';
import { usePressAnimation } from '@/hooks/usePressAnimation';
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
import { parseAmount, parseDay } from '@/utils/parse';

export default function CardsScreen() {
  const router = useRouter();
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editing, setEditing] = useState<CreditCard | null>(null);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [limit, setLimit] = useState('');
  const [accountId, setAccountId] = useState<number | null>(null);
  const [closingDay, setClosingDay] = useState('5');
  const [dueDay, setDueDay] = useState('12');
  const [color, setColor] = useState<string>(CARD_COLORS[0]);
  const [active, setActive] = useState(true);

  const load = useCallback(() => {
    setCards(getCreditCards());
    const accs = getAccounts();
    setAccounts(accs);
    if (accs.length > 0 && accountId === null) setAccountId(accs[0].id);
  }, [accountId]);

  useFocusEffect(load);

  function resetForm() {
    setName('');
    setBrand('');
    setLimit('');
    setClosingDay('5');
    setDueDay('12');
    setColor(CARD_COLORS[0]);
    setActive(true);
    if (accounts.length > 0) setAccountId(accounts[0].id);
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
    setLimit(String(card.creditLimit));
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

  function handleSave() {
    const creditLimit = parseAmount(limit);
    const close = parseDay(closingDay);
    const due = parseDay(dueDay);
    if (!name.trim() || creditLimit === null || close === null || due === null || !accountId) {
      return;
    }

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
      load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setLoading(false);
    }
  }

  function handleDelete() {
    if (!editing) return;
    Alert.alert(
      'Excluir cartão',
      `Deseja excluir "${editing.name}"? Só é possível se não houver faturas em aberto.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            try {
              deleteCreditCard(editing.id);
              Keyboard.dismiss();
              setSheetVisible(false);
              load();
            } catch (e) {
              Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível excluir.');
            }
          },
        },
      ]
    );
  }

  const canSave =
    name.trim().length > 0 &&
    !!accountId &&
    parseAmount(limit) !== null &&
    parseDay(closingDay) !== null &&
    parseDay(dueDay) !== null;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={cards}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <Text style={styles.screenTitle}>Cartões</Text>
        }
        renderItem={({ item }) => (
          <CreditCardRow
            card={item}
            onPress={() => {
              haptic.select();
              router.push({
                pathname: '/card/[id]',
                params: { id: String(item.id) },
              });
            }}
            onLongPress={() => openEdit(item)}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListEmptyComponent={
          <EmptyState
            icon="credit-card"
            message="Nenhum cartão cadastrado"
            subtitle='Toque em "+" para adicionar um cartão de crédito.'
          />
        }
      />

      <FAB onPress={openCreate} />

      <AppBottomSheet visible={sheetVisible} onClose={handleClose}>
        <View style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>
            {editing ? 'Editar cartão' : 'Novo cartão'}
          </Text>

          <Field label="Nome">
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ex: Nubank Ultravioleta"
              placeholderTextColor={colors.textSubtle}
            />
          </Field>

          <Field label="Bandeira (opcional)">
            <TextInput
              style={styles.input}
              value={brand}
              onChangeText={setBrand}
              placeholder="Ex: Visa, Mastercard"
              placeholderTextColor={colors.textSubtle}
            />
          </Field>

          <Field label="Limite (R$)">
            <TextInput
              style={styles.input}
              value={limit}
              onChangeText={setLimit}
              placeholder="0,00"
              placeholderTextColor={colors.textSubtle}
              keyboardType="decimal-pad"
            />
          </Field>

          <Field label="Conta para pagamento da fatura">
            {accounts.length === 0 ? (
              <Text style={styles.warn}>Cadastre uma conta primeiro.</Text>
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
          </Field>

          <View style={styles.row}>
            <Field label="Fechamento (dia)" style={styles.flex1}>
              <TextInput
                style={styles.input}
                value={closingDay}
                onChangeText={setClosingDay}
                keyboardType="number-pad"
                maxLength={2}
                placeholderTextColor={colors.textSubtle}
              />
            </Field>
            <Field label="Vencimento (dia)" style={styles.flex1}>
              <TextInput
                style={styles.input}
                value={dueDay}
                onChangeText={setDueDay}
                keyboardType="number-pad"
                maxLength={2}
                placeholderTextColor={colors.textSubtle}
              />
            </Field>
          </View>

          <Field label="Cor">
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
          </Field>

          {editing && (
            <View style={styles.activeRow}>
              <Text style={styles.inputLabel}>Cartão ativo</Text>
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
              disabled={!canSave}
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

function Field({
  label,
  children,
  style,
}: {
  label: string;
  children: React.ReactNode;
  style?: object;
}) {
  return (
    <View style={[styles.fieldGroup, style]}>
      <Text style={styles.inputLabel}>{label}</Text>
      {children}
    </View>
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
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation('card');
  const accent = card.color ?? colors.primary;
  const used = card.usedLimit ?? 0;
  const available = card.creditLimit - used;
  const usagePct = card.creditLimit > 0 ? Math.min(used / card.creditLimit, 1) : 0;

  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View style={animatedStyle}>
        <View style={[styles.cardVisual, { borderColor: `${accent}44` }]}>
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
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 100 },
  screenTitle: {
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  cardVisual: {
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    overflow: 'hidden',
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
  fieldGroup: { gap: spacing.xs },
  inputLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
  input: {
    backgroundColor: colors.card,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontSize: font.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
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
  warn: { color: colors.expense, fontSize: font.sm },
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
