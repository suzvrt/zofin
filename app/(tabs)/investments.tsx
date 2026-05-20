import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FAB } from '@/components/FAB';
import { colors, font, radius, spacing } from '@/constants/theme';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { haptic } from '@/utils/haptics';
import {
  getCdiAnnualRate,
  getCdiAnnualRatePercent,
  setCdiAnnualRate,
} from '@/services/investment-settings';
import {
  createFii,
  createFixedIncome,
  deleteInvestment,
  getDashboard,
  getInvestments,
  updateFii,
  updateFixedIncome,
} from '@/services/investments';
import type {
  FixedIncomeSubtype,
  Investment,
  InvestmentDashboard,
  RateType,
} from '@/types/investments';
import {
  projectMonthlyGain,
  resolveAnnualRate,
  subtypeLabel,
  typeLabel,
} from '@/utils/investment-calculations';
import { formatCurrency } from '@/utils/format';
import { parseAmount } from '@/utils/parse';

type SheetMode = 'create' | 'edit' | 'cdi' | null;
type InvestKind = 'fixed_income' | 'fii';

export default function InvestmentsScreen() {
  const [items, setItems] = useState<Investment[]>([]);
  const [dashboard, setDashboard] = useState<InvestmentDashboard | null>(null);
  const [sheetMode, setSheetMode] = useState<SheetMode>(null);
  const [editing, setEditing] = useState<Investment | null>(null);
  const [kind, setKind] = useState<InvestKind>('fixed_income');
  const [loading, setLoading] = useState(false);

  const [cdiInput, setCdiInput] = useState('');
  const [name, setName] = useState('');
  const [subtype, setSubtype] = useState<FixedIncomeSubtype>('cdb');
  const [initialValue, setInitialValue] = useState('');
  const [startDate, setStartDate] = useState(todayISO());
  const [notes, setNotes] = useState('');
  const [rateType, setRateType] = useState<RateType>('cdi_percent');
  const [cdiPercent, setCdiPercent] = useState('110');
  const [fixedAnnual, setFixedAnnual] = useState('');
  const [manualCurrent, setManualCurrent] = useState('');
  const [ticker, setTicker] = useState('');
  const [quantity, setQuantity] = useState('');
  const [averagePrice, setAveragePrice] = useState('');
  const [currentQuote, setCurrentQuote] = useState('');
  const [monthlyDividend, setMonthlyDividend] = useState('');

  const load = useCallback(() => {
    setItems(getInvestments());
    setDashboard(getDashboard());
    setCdiInput(String(getCdiAnnualRatePercent().toFixed(2)));
  }, []);

  useFocusEffect(load);

  function resetForm() {
    setName('');
    setSubtype('cdb');
    setInitialValue('');
    setStartDate(todayISO());
    setNotes('');
    setRateType('cdi_percent');
    setCdiPercent('110');
    setFixedAnnual('');
    setManualCurrent('');
    setTicker('');
    setQuantity('');
    setAveragePrice('');
    setCurrentQuote('');
    setMonthlyDividend('');
    setKind('fixed_income');
  }

  function openCreate() {
    setEditing(null);
    resetForm();
    setSheetMode('create');
  }

  function openEdit(inv: Investment) {
    setEditing(inv);
    setKind(inv.type);
    setName(inv.name);
    setStartDate(inv.startDate.slice(0, 10));
    setNotes(inv.notes ?? '');
    if (inv.type === 'fixed_income') {
      setSubtype(inv.subtype ?? 'cdb');
      setInitialValue(String(inv.initialValue));
      setRateType(inv.rateType ?? 'cdi_percent');
      setCdiPercent(inv.cdiPercent != null ? String(inv.cdiPercent) : '100');
      setFixedAnnual(
        inv.fixedAnnualRate != null
          ? String((inv.fixedAnnualRate > 1 ? inv.fixedAnnualRate : inv.fixedAnnualRate * 100).toFixed(2))
          : ''
      );
      setManualCurrent(
        inv.manualCurrentValue != null ? String(inv.manualCurrentValue) : ''
      );
    } else {
      setTicker(inv.ticker ?? '');
      setQuantity(inv.quantity != null ? String(inv.quantity) : '');
      setAveragePrice(inv.averagePrice != null ? String(inv.averagePrice) : '');
      setCurrentQuote(inv.currentQuote != null ? String(inv.currentQuote) : '');
      setMonthlyDividend(
        inv.monthlyDividend != null ? String(inv.monthlyDividend) : ''
      );
    }
    setSheetMode('edit');
  }

  function openCdiSettings() {
    setCdiInput(String(getCdiAnnualRatePercent().toFixed(2)));
    setSheetMode('cdi');
  }

  function handleClose() {
    Keyboard.dismiss();
    setSheetMode(null);
  }

  function handleSaveCdi() {
    const parsed = parseFloat(cdiInput.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) return;
    setCdiAnnualRate(parsed);
    setSheetMode(null);
    load();
  }

  function handleSave() {
    setLoading(true);
    try {
      if (kind === 'fixed_income') {
        const initial = parseAmount(initialValue);
        if (!name.trim() || initial === null) return;
        const payload = {
          name: name.trim(),
          subtype,
          initialValue: initial,
          startDate: new Date(startDate).toISOString(),
          rateType,
          cdiPercent: rateType === 'cdi_percent' ? parseFloat(cdiPercent.replace(',', '.')) : undefined,
          fixedAnnualRate:
            rateType === 'fixed_annual'
              ? parseFloat(fixedAnnual.replace(',', '.')) / 100
              : undefined,
          manualCurrentValue: manualCurrent.trim()
            ? parseAmount(manualCurrent)
            : null,
          notes: notes.trim() || null,
        };
        if (editing) updateFixedIncome(editing.id, payload);
        else createFixedIncome(payload);
      } else {
        const q = parseFloat(quantity.replace(',', '.'));
        const avg = parseAmount(averagePrice);
        const quote = parseAmount(currentQuote);
        if (!name.trim() || !ticker.trim() || isNaN(q) || q <= 0 || avg === null || quote === null) {
          return;
        }
        const payload = {
          name: name.trim(),
          ticker: ticker.trim(),
          quantity: q,
          averagePrice: avg,
          currentQuote: quote,
          startDate: new Date(startDate).toISOString(),
          monthlyDividend: monthlyDividend.trim()
            ? parseAmount(monthlyDividend)
            : null,
          notes: notes.trim() || null,
        };
        if (editing) updateFii(editing.id, payload);
        else createFii(payload);
      }
      Keyboard.dismiss();
      setSheetMode(null);
      load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setLoading(false);
    }
  }

  function handleDelete() {
    if (!editing) return;
    Alert.alert('Excluir investimento', `Remover "${editing.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          deleteInvestment(editing.id);
          Keyboard.dismiss();
          setSheetMode(null);
          load();
        },
      },
    ]);
  }

  const sheetVisible = sheetMode !== null;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <View style={styles.titleRow}>
              <Text style={styles.screenTitle}>Investimentos</Text>
              <Pressable onPress={openCdiSettings} hitSlop={8} style={styles.cdiBtn}>
                <MaterialIcons name="tune" size={20} color={colors.textMuted} />
                <Text style={styles.cdiBtnLabel}>CDI {getCdiAnnualRatePercent().toFixed(2)}%</Text>
              </Pressable>
            </View>

            {dashboard && <DashboardSummary data={dashboard} />}

            <Text style={styles.sectionTitle}>Posições</Text>
          </>
        }
        renderItem={({ item }) => (
          <InvestmentRow item={item} onPress={() => openEdit(item)} />
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <EmptyState
            icon="trending-up"
            message="Nenhum investimento"
            subtitle='Patrimônio investido fica separado do saldo em contas. Toque em "+" para começar.'
          />
        }
      />

      <FAB onPress={openCreate} />

      <AppBottomSheet visible={sheetVisible} onClose={handleClose}>
        {sheetMode === 'cdi' ? (
          <View style={styles.sheetContent}>
            <Text style={styles.sheetTitle}>Taxa CDI anual</Text>
            <Text style={styles.hint}>
              Usada para estimar renda fixa atrelada ao CDI. Não busca dados externos.
            </Text>
            <Field label="CDI (% a.a.)">
              <TextInput
                style={styles.input}
                value={cdiInput}
                onChangeText={setCdiInput}
                keyboardType="decimal-pad"
                placeholder="14.15"
                placeholderTextColor={colors.textSubtle}
              />
            </Field>
            <View style={styles.actions}>
              <Button label="Cancelar" onPress={handleClose} variant="ghost" style={styles.flex1} />
              <Button label="Salvar" onPress={handleSaveCdi} style={styles.flex1} />
            </View>
          </View>
        ) : (
          <View style={styles.sheetContent}>
            <Text style={styles.sheetTitle}>
              {editing ? 'Editar' : 'Novo'} investimento
            </Text>

            {!editing && (
              <View style={styles.kindToggle}>
                <Pressable
                  onPress={() => setKind('fixed_income')}
                  style={[styles.kindBtn, kind === 'fixed_income' && styles.kindBtnActive]}
                >
                  <Text style={[styles.kindLabel, kind === 'fixed_income' && styles.kindLabelActive]}>
                    Renda fixa
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setKind('fii')}
                  style={[styles.kindBtn, kind === 'fii' && styles.kindBtnActive]}
                >
                  <Text style={[styles.kindLabel, kind === 'fii' && styles.kindLabelActive]}>
                    FII
                  </Text>
                </Pressable>
              </View>
            )}

            <Field label="Nome">
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder={kind === 'fii' ? 'Ex: Fundo XYZ' : 'Ex: CDB Banco X'}
                placeholderTextColor={colors.textSubtle}
              />
            </Field>

            {kind === 'fixed_income' ? (
              <>
                <Field label="Tipo">
                  <View style={styles.chipRow}>
                    {(['cdb', 'savings'] as FixedIncomeSubtype[]).map((s) => (
                      <Pressable
                        key={s}
                        onPress={() => setSubtype(s)}
                        style={[styles.chip, subtype === s && styles.chipActive]}
                      >
                        <Text style={[styles.chipLabel, subtype === s && styles.chipLabelActive]}>
                          {subtypeLabel(s)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </Field>

                <Field label="Valor inicial (R$)">
                  <TextInput
                    style={styles.input}
                    value={initialValue}
                    onChangeText={setInitialValue}
                    keyboardType="decimal-pad"
                    placeholderTextColor={colors.textSubtle}
                  />
                </Field>

                <Field label="Rentabilidade">
                  <View style={styles.chipRow}>
                    <Pressable
                      onPress={() => setRateType('cdi_percent')}
                      style={[styles.chip, rateType === 'cdi_percent' && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipLabel,
                          rateType === 'cdi_percent' && styles.chipLabelActive,
                        ]}
                      >
                        % do CDI
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setRateType('fixed_annual')}
                      style={[styles.chip, rateType === 'fixed_annual' && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipLabel,
                          rateType === 'fixed_annual' && styles.chipLabelActive,
                        ]}
                      >
                        Taxa fixa a.a.
                      </Text>
                    </Pressable>
                  </View>
                </Field>

                {rateType === 'cdi_percent' ? (
                  <Field label="% do CDI">
                    <TextInput
                      style={styles.input}
                      value={cdiPercent}
                      onChangeText={setCdiPercent}
                      keyboardType="decimal-pad"
                      placeholder="110"
                      placeholderTextColor={colors.textSubtle}
                    />
                  </Field>
                ) : (
                  <Field label="Taxa fixa (% a.a.)">
                    <TextInput
                      style={styles.input}
                      value={fixedAnnual}
                      onChangeText={setFixedAnnual}
                      keyboardType="decimal-pad"
                      placeholder="12"
                      placeholderTextColor={colors.textSubtle}
                    />
                  </Field>
                )}

                <Field label="Valor atual manual (opcional)">
                  <TextInput
                    style={styles.input}
                    value={manualCurrent}
                    onChangeText={setManualCurrent}
                    keyboardType="decimal-pad"
                    placeholder="Deixe vazio para estimativa"
                    placeholderTextColor={colors.textSubtle}
                  />
                </Field>
              </>
            ) : (
              <>
                <Field label="Ticker">
                  <TextInput
                    style={styles.input}
                    value={ticker}
                    onChangeText={setTicker}
                    autoCapitalize="characters"
                    placeholder="HGLG11"
                    placeholderTextColor={colors.textSubtle}
                  />
                </Field>
                <View style={styles.row}>
                  <Field label="Quantidade" style={styles.flex1}>
                    <TextInput
                      style={styles.input}
                      value={quantity}
                      onChangeText={setQuantity}
                      keyboardType="decimal-pad"
                      placeholderTextColor={colors.textSubtle}
                    />
                  </Field>
                  <Field label="Preço médio" style={styles.flex1}>
                    <TextInput
                      style={styles.input}
                      value={averagePrice}
                      onChangeText={setAveragePrice}
                      keyboardType="decimal-pad"
                      placeholderTextColor={colors.textSubtle}
                    />
                  </Field>
                </View>
                <Field label="Cotação atual">
                  <TextInput
                    style={styles.input}
                    value={currentQuote}
                    onChangeText={setCurrentQuote}
                    keyboardType="decimal-pad"
                    placeholderTextColor={colors.textSubtle}
                  />
                </Field>
                <Field label="Dividendo mensal (opcional)">
                  <TextInput
                    style={styles.input}
                    value={monthlyDividend}
                    onChangeText={setMonthlyDividend}
                    keyboardType="decimal-pad"
                    placeholder="Renda passiva estimada"
                    placeholderTextColor={colors.textSubtle}
                  />
                </Field>
              </>
            )}

            <Field label="Data de início (AAAA-MM-DD)">
              <TextInput
                style={styles.input}
                value={startDate}
                onChangeText={setStartDate}
                placeholder="2026-01-01"
                placeholderTextColor={colors.textSubtle}
              />
            </Field>

            <Field label="Observações (opcional)">
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={notes}
                onChangeText={setNotes}
                multiline
                placeholderTextColor={colors.textSubtle}
              />
            </Field>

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
                <Text style={styles.deleteLabel}>Excluir investimento</Text>
              </Pressable>
            )}
          </View>
        )}
      </AppBottomSheet>
    </SafeAreaView>
  );
}

function DashboardSummary({ data }: { data: InvestmentDashboard }) {
  const total = data.totalInvested || 1;
  const fixedPct = (data.fixedIncomeTotal / total) * 100;
  const fiiPct = (data.fiiTotal / total) * 100;

  return (
    <Card style={styles.dashboard}>
      <Text style={styles.dashboardLabel}>Patrimônio investido</Text>
      <Text style={styles.dashboardValue}>{formatCurrency(data.totalInvested)}</Text>
      <Text
        style={[
          styles.dashboardReturn,
          { color: data.returnPct >= 0 ? colors.income : colors.expense },
        ]}
      >
        {data.returnPct >= 0 ? '+' : ''}
        {data.returnPct.toFixed(2)}% sobre valor inicial
      </Text>

      <View style={styles.distRow}>
        <View style={styles.distItem}>
          <Text style={styles.distLabel}>Renda fixa</Text>
          <Text style={styles.distValue}>{formatCurrency(data.fixedIncomeTotal)}</Text>
          <View style={styles.distBar}>
            <View style={[styles.distFill, { width: `${fixedPct}%`, backgroundColor: colors.primary }]} />
          </View>
        </View>
        <View style={styles.distItem}>
          <Text style={styles.distLabel}>FIIs</Text>
          <Text style={styles.distValue}>{formatCurrency(data.fiiTotal)}</Text>
          <View style={styles.distBar}>
            <View style={[styles.distFill, { width: `${fiiPct}%`, backgroundColor: colors.income }]} />
          </View>
        </View>
      </View>

      {data.fiiPassiveIncomeMonthly > 0 && (
        <View style={styles.passiveRow}>
          <MaterialIcons name="payments" size={16} color={colors.textMuted} />
          <Text style={styles.passiveText}>
            Renda passiva estimada: {formatCurrency(data.fiiPassiveIncomeMonthly)}/mês
          </Text>
        </View>
      )}

      <Text style={styles.dashboardNote}>
        Separado do saldo disponível em contas · estimativas locais
      </Text>
    </Card>
  );
}

function InvestmentRow({
  item,
  onPress,
}: {
  item: Investment;
  onPress: () => void;
}) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation('card');
  const cdi = getCdiAnnualRate();
  const annual =
    item.type === 'fixed_income'
      ? resolveAnnualRate(item.rateType, cdi, item.cdiPercent, item.fixedAnnualRate)
      : 0;
  const monthlyProj =
    item.type === 'fixed_income'
      ? projectMonthlyGain(item.currentValue, annual)
      : 0;
  const ret = item.estimatedReturnPct ?? 0;

  return (
    <Pressable
      onPress={() => {
        haptic.select();
        onPress();
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <Animated.View style={animatedStyle}>
        <Card style={styles.invRow}>
          <View style={styles.invIcon}>
            <MaterialIcons
              name={item.type === 'fii' ? 'apartment' : 'savings'}
              size={20}
              color={colors.primary}
            />
          </View>
          <View style={styles.invInfo}>
            <Text style={styles.invName}>{item.name}</Text>
            <Text style={styles.invMeta}>
              {item.type === 'fii'
                ? `${item.ticker} · ${item.quantity} cotas`
                : subtypeLabel(item.subtype)}
              {' · '}
              {typeLabel(item.type)}
            </Text>
            {item.type === 'fixed_income' && monthlyProj > 0 && (
              <Text style={styles.invProj}>
                Projeção ~{formatCurrency(monthlyProj)}/mês
              </Text>
            )}
            {item.type === 'fii' && (item.monthlyDividend ?? 0) > 0 && (
              <Text style={styles.invProj}>
                Dividendo {formatCurrency(item.monthlyDividend!)}/mês
              </Text>
            )}
          </View>
          <View style={styles.invRight}>
            <Text style={styles.invValue}>{formatCurrency(item.currentValue)}</Text>
            <Text
              style={[
                styles.invReturn,
                { color: ret >= 0 ? colors.income : colors.expense },
              ]}
            >
              {ret >= 0 ? '+' : ''}
              {ret.toFixed(1)}%
            </Text>
          </View>
        </Card>
      </Animated.View>
    </Pressable>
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

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 100 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  screenTitle: { color: colors.text, fontSize: font.xxl, fontWeight: '700' },
  cdiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cdiBtnLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '500' },
  dashboard: { padding: spacing.lg, gap: spacing.sm, marginBottom: spacing.lg },
  dashboardLabel: { color: colors.textMuted, fontSize: font.sm },
  dashboardValue: { color: colors.text, fontSize: font.xxl, fontWeight: '700', letterSpacing: -0.5 },
  dashboardReturn: { fontSize: font.md, fontWeight: '600' },
  distRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  distItem: { flex: 1, gap: 4 },
  distLabel: { color: colors.textMuted, fontSize: font.sm },
  distValue: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  distBar: {
    height: 3,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  distFill: { height: '100%' },
  passiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  passiveText: { color: colors.textMuted, fontSize: font.sm },
  dashboardNote: { color: colors.textSubtle, fontSize: font.sm, marginTop: spacing.xs },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
  },
  invRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  invIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  invInfo: { flex: 1, gap: 2 },
  invName: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  invMeta: { color: colors.textMuted, fontSize: font.sm },
  invProj: { color: colors.textSubtle, fontSize: font.sm },
  invRight: { alignItems: 'flex-end', gap: 2 },
  invValue: { color: colors.text, fontSize: font.md, fontWeight: '600' },
  invReturn: { fontSize: font.sm, fontWeight: '500' },
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: colors.text, fontSize: font.xl, fontWeight: '700' },
  hint: { color: colors.textSubtle, fontSize: font.sm, lineHeight: 18 },
  kindToggle: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kindBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: radius.sm },
  kindBtnActive: { backgroundColor: colors.primaryMuted },
  kindLabel: { color: colors.textMuted, fontSize: font.sm, fontWeight: '600' },
  kindLabelActive: { color: colors.primary },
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
  inputMultiline: { minHeight: 64, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex1: { flex: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  chipLabel: { color: colors.textMuted, fontSize: font.md },
  chipLabelActive: { color: colors.primary, fontWeight: '600' },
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
