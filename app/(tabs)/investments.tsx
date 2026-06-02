import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { DateField } from '@/components/form/DateField';
import { CurrencyInput } from '@/components/CurrencyInput';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { useFormStyles } from '@/hooks/useFormStyles';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import {
  TabListSkeletonHeader,
  TabListSkeletonRow,
  skeletonListKeys,
} from '@/components/Skeleton';
import { useTabScreenFocus } from '@/hooks/useTabScreenFocus';
import { getTabCache, setTabCache } from '@/services/tab-data-cache';
import {
  loadInvestmentsTabCache,
  type InvestmentsTabCache,
} from '@/services/tab-prefetch';
import { FAB } from '@/components/FAB';
import { tabScreenTitleBlock } from '@/constants/tab-screen-layout';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useTabScreenLayout } from '@/hooks/useTabScreenLayout';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { haptic } from '@/utils/haptics';
import {
  getCdiAnnualRate,
  getCdiAnnualRatePercent,
  setCdiAnnualRate,
} from '@/services/investment-settings';
import { RedeemInvestmentSheet } from '@/components/investments/RedeemInvestmentSheet';
import { getAccounts } from '@/services/accounts';
import {
  createFii,
  createFixedIncome,
  deleteInvestment,
  updateFii,
  updateFixedIncome,
} from '@/services/investments';
import {
  FIXED_INCOME_SUBTYPE_LABELS,
  MATURITY_BEHAVIOR_LABELS,
  type FixedIncomeSubtype,
  type MaturityBehavior,
} from '@/constants/investment';
import type { Investment, InvestmentDashboard, RateType } from '@/types/investments';
import {
  projectMonthlyGain,
  resolveAnnualRate,
  subtypeLabel,
  typeLabel,
} from '@/utils/investment-calculations';
import { formatCurrency } from '@/utils/format';
import { todayIso } from '@/utils/date-input';
import { centsToReais, reaisToCents } from '@/utils/currency';

type SheetMode = 'create' | 'edit' | 'cdi' | null;
type FixedIncomeSubtypeKey = FixedIncomeSubtype;
type InvestKind = 'fixed_income' | 'fii';

export default function InvestmentsScreen() {
  const formStyles = useFormStyles();

  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const params = useLocalSearchParams<{ edit?: string }>();
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const tabLayout = useTabScreenLayout();
  const { confirm, alert } = useConfirmDialog();
  const initial = getTabCache<InvestmentsTabCache>('investments');
  const [items, setItems] = useState<Investment[]>(initial?.items ?? []);
  const [dashboard, setDashboard] = useState<InvestmentDashboard | null>(
    initial?.dashboard ?? null
  );
  const [sheetMode, setSheetMode] = useState<SheetMode>(null);
  const [editing, setEditing] = useState<Investment | null>(null);
  const [kind, setKind] = useState<InvestKind>('fixed_income');
  const [loading, setLoading] = useState(false);

  const [cdiInput, setCdiInput] = useState(initial?.cdiInput ?? '');
  const [name, setName] = useState('');
  const [subtype, setSubtype] = useState<FixedIncomeSubtype>('cdb');
  const [initialValueCents, setInitialValueCents] = useState(0);
  const [startDate, setStartDate] = useState(todayIso());
  const [notes, setNotes] = useState('');
  const [rateType, setRateType] = useState<RateType>('cdi_percent');
  const [cdiPercent, setCdiPercent] = useState('110');
  const [fixedAnnual, setFixedAnnual] = useState('');
  const [manualCurrentCents, setManualCurrentCents] = useState(0);
  const [ticker, setTicker] = useState('');
  const [quantity, setQuantity] = useState('');
  const [averagePriceCents, setAveragePriceCents] = useState(0);
  const [currentQuoteCents, setCurrentQuoteCents] = useState(0);
  const [monthlyDividendCents, setMonthlyDividendCents] = useState(0);
  const [institution, setInstitution] = useState('');
  const [maturityDate, setMaturityDate] = useState('');
  const [maturityBehavior, setMaturityBehavior] =
    useState<MaturityBehavior>('manual_redemption');
  const [destinationAccountId, setDestinationAccountId] = useState<number | null>(null);
  const [redeemTarget, setRedeemTarget] = useState<Investment | null>(null);
  const formValidation = useFormValidation();
  const cdiValidation = useFormValidation();

  const accounts = useMemo(() => getAccounts(), [sheetMode]);

  const refresh = useCallback(() => {
    const next = loadInvestmentsTabCache();
    setTabCache('investments', next);
    setItems(next.items);
    setDashboard(next.dashboard);
    setCdiInput(next.cdiInput);
  }, []);

  const { showPlaceholder } = useTabScreenFocus('investments', refresh);
  const isSkeleton = showPlaceholder && items.length === 0 && dashboard == null;
  const listData = isSkeleton ? skeletonListKeys(4) : items;

  function resetForm() {
    setName('');
    setSubtype('cdb');
    setInitialValueCents(0);
    setStartDate(todayIso());
    setNotes('');
    setRateType('cdi_percent');
    setCdiPercent('110');
    setFixedAnnual('');
    setManualCurrentCents(0);
    setTicker('');
    setQuantity('');
    setAveragePriceCents(0);
    setCurrentQuoteCents(0);
    setMonthlyDividendCents(0);
    setInstitution('');
    setMaturityDate('');
    setMaturityBehavior('manual_redemption');
    setDestinationAccountId(accounts[0]?.id ?? null);
    setKind('fixed_income');
    formValidation.resetAttempted();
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
    setStartDate(inv.startDate);
    setNotes(inv.notes ?? '');
    if (inv.type === 'fixed_income') {
      setSubtype(inv.subtype ?? 'cdb');
      setInitialValueCents(reaisToCents(inv.initialValue));
      setRateType(inv.rateType ?? 'cdi_percent');
      setCdiPercent(inv.cdiPercent != null ? String(inv.cdiPercent) : '100');
      setFixedAnnual(
        inv.fixedAnnualRate != null
          ? String((inv.fixedAnnualRate > 1 ? inv.fixedAnnualRate : inv.fixedAnnualRate * 100).toFixed(2))
          : ''
      );
      setManualCurrentCents(
        inv.manualCurrentValue != null ? reaisToCents(inv.manualCurrentValue) : 0
      );
      setInstitution(inv.institution ?? '');
      setMaturityDate(inv.maturityDate ?? '');
      setMaturityBehavior(inv.maturityBehavior ?? 'manual_redemption');
      setDestinationAccountId(inv.defaultDestinationAccountId ?? accounts[0]?.id ?? null);
    } else {
      setTicker(inv.ticker ?? '');
      setQuantity(inv.quantity != null ? String(inv.quantity) : '');
      setAveragePriceCents(
        inv.averagePrice != null ? reaisToCents(inv.averagePrice) : 0
      );
      setCurrentQuoteCents(
        inv.currentQuote != null ? reaisToCents(inv.currentQuote) : 0
      );
      setMonthlyDividendCents(
        inv.monthlyDividend != null ? reaisToCents(inv.monthlyDividend) : 0
      );
    }
    formValidation.resetAttempted();
    setSheetMode('edit');
  }

  function openCdiSettings() {
    setCdiInput(String(getCdiAnnualRatePercent().toFixed(2)));
    cdiValidation.resetAttempted();
    setSheetMode('cdi');
  }

  const cdiFormErrors = useMemo(() => {
    const parsed = parseFloat(cdiInput.replace(',', '.'));
    if (isNaN(parsed) || parsed <= 0) {
      return {
        cdi: cdiInput.trim() ? 'Informe um valor válido' : 'Campo obrigatório',
      };
    }
    return {};
  }, [cdiInput]);

  const formErrors = useMemo(() => {
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = 'Campo obrigatório';

    if (kind === 'fixed_income') {
      if (initialValueCents <= 0) {
        errors.initialValue = 'Campo obrigatório';
      }
      if (rateType === 'cdi_percent') {
        const p = parseFloat(cdiPercent.replace(',', '.'));
        if (isNaN(p) || p <= 0) {
          errors.cdiPercent = cdiPercent.trim()
            ? 'Informe um valor válido'
            : 'Campo obrigatório';
        }
      } else {
        const p = parseFloat(fixedAnnual.replace(',', '.'));
        if (isNaN(p) || p <= 0) {
          errors.fixedAnnual = fixedAnnual.trim()
            ? 'Informe um valor válido'
            : 'Campo obrigatório';
        }
      }
    } else {
      if (!ticker.trim()) errors.ticker = 'Campo obrigatório';
      const q = parseFloat(quantity.replace(',', '.'));
      if (isNaN(q) || q <= 0) {
        errors.quantity = quantity.trim()
          ? 'Informe um valor válido'
          : 'Campo obrigatório';
      }
      if (averagePriceCents <= 0) {
        errors.averagePrice = 'Campo obrigatório';
      }
      if (currentQuoteCents <= 0) {
        errors.currentQuote = 'Campo obrigatório';
      }
    }

    return errors;
  }, [
    name,
    kind,
    initialValueCents,
    rateType,
    cdiPercent,
    fixedAnnual,
    manualCurrentCents,
    ticker,
    quantity,
    averagePriceCents,
    currentQuoteCents,
    monthlyDividendCents,
  ]);

  const hasFormErrors = Object.keys(formErrors).length > 0;

  function handleClose() {
    Keyboard.dismiss();
    setSheetMode(null);
  }

  function handleSaveCdi() {
    cdiValidation.markAttempted();
    if (Object.keys(cdiFormErrors).length > 0) return;
    const parsed = parseFloat(cdiInput.replace(',', '.'));
    setCdiAnnualRate(parsed);
    setSheetMode(null);
    refresh();
  }

  function handleSave() {
    formValidation.markAttempted();
    if (hasFormErrors) return;

    setLoading(true);
    try {
      if (kind === 'fixed_income') {
        const initial = centsToReais(initialValueCents);
        const payload = {
          name: name.trim(),
          subtype,
          initialValue: initial,
          startDate,
          rateType,
          cdiPercent: rateType === 'cdi_percent' ? parseFloat(cdiPercent.replace(',', '.')) : undefined,
          fixedAnnualRate:
            rateType === 'fixed_annual'
              ? parseFloat(fixedAnnual.replace(',', '.')) / 100
              : undefined,
          manualCurrentValue:
            manualCurrentCents > 0 ? centsToReais(manualCurrentCents) : null,
          institution: institution.trim() || null,
          maturityDate: maturityDate.trim() || null,
          maturityBehavior,
          defaultDestinationAccountId: destinationAccountId,
          notes: notes.trim() || null,
        };
        if (editing) updateFixedIncome(editing.id, payload);
        else createFixedIncome(payload);
      } else {
        const q = parseFloat(quantity.replace(',', '.'));
        const avg = centsToReais(averagePriceCents);
        const quote = centsToReais(currentQuoteCents);
        const payload = {
          name: name.trim(),
          ticker: ticker.trim(),
          quantity: q,
          averagePrice: avg,
          currentQuote: quote,
          startDate,
          monthlyDividend:
            monthlyDividendCents > 0 ? centsToReais(monthlyDividendCents) : null,
          notes: notes.trim() || null,
        };
        if (editing) updateFii(editing.id, payload);
        else createFii(payload);
      }
      Keyboard.dismiss();
      setSheetMode(null);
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
      title: 'Excluir investimento',
      message: `Remover "${editing.name}"?`,
      confirmLabel: 'Excluir',
      destructive: true,
      onConfirm: () => {
        deleteInvestment(editing.id);
        Keyboard.dismiss();
        setSheetMode(null);
        refresh();
      },
    });
  }

  const sheetVisible = sheetMode !== null;

  // Deep link from details screen: / (tabs)/investments?edit=<id>
  React.useEffect(() => {
    const raw = params.edit;
    if (!raw) return;
    const id = Number(raw);
    if (!Number.isFinite(id)) return;
    const found = items.find((i) => i.id === id);
    if (found) {
      openEdit(found);
    }
    // Clear param to avoid reopening.
    router.setParams({ edit: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.edit, items]);

  return (
    <SafeAreaView style={styles.safe} edges={tabLayout.safeEdges}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <FlatList<Investment | string>
        style={[tabLayout.listStyle, listStyle]}
        data={listData}
        keyExtractor={(item) => (typeof item === 'string' ? item : String(item.id))}
        contentContainerStyle={tabLayout.contentContainerStyle}
        {...tabLayout.flatListProps}
        ListHeaderComponent={
          isSkeleton ? (
            <TabListSkeletonHeader variant="investments" />
          ) : (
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
          )
        }
        renderItem={({ item }) =>
          isSkeleton ? (
            <TabListSkeletonRow variant="list" />
          ) : (
            <InvestmentRow
              item={item as Investment}
              onPress={() => router.push(`/investment/${(item as Investment).id}`)}
            />
          )
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          isSkeleton ? null : (
            <EmptyState
              icon="trending-up"
              message="Nenhum investimento"
              subtitle='Patrimônio investido fica separado do saldo em contas. Toque em "+" para começar.'
            />
          )
        }
      />

      <FAB onPress={openCreate} />

      <RedeemInvestmentSheet
        investment={redeemTarget}
        visible={redeemTarget != null}
        onClose={() => setRedeemTarget(null)}
        onSuccess={refresh}
      />

      <AppBottomSheet visible={sheetVisible} onClose={handleClose}>
        {sheetMode === 'cdi' ? (
          <View style={styles.sheetContent}>
            <Text style={styles.sheetTitle}>Taxa CDI anual</Text>
            <Text style={styles.hint}>
              Usada para estimar renda fixa atrelada ao CDI. Não busca dados externos.
            </Text>
            <FormField label="CDI (% a.a.)" error={cdiValidation.fieldError(cdiFormErrors.cdi)}>
              <FormInput
                value={cdiInput}
                onChangeText={setCdiInput}
                keyboardType="decimal-pad"
                placeholder="14.15"
                error={cdiValidation.fieldError(cdiFormErrors.cdi)}
              />
            </FormField>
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

            <FormField label="Nome" error={formValidation.fieldError(formErrors.name)}>
              <FormInput
                value={name}
                onChangeText={setName}
                placeholder={kind === 'fii' ? 'Ex: Fundo XYZ' : 'Ex: CDB Banco X'}
                error={formValidation.fieldError(formErrors.name)}
              />
            </FormField>

            {kind === 'fixed_income' ? (
              <>
                <FormField label="Instituição (opcional)">
                  <FormInput
                    value={institution}
                    onChangeText={setInstitution}
                    placeholder="Ex: XP, Nubank"
                  />
                </FormField>

                <FormField label="Tipo">
                  <View style={styles.chipRow}>
                    {(Object.keys(FIXED_INCOME_SUBTYPE_LABELS) as FixedIncomeSubtypeKey[]).map(
                      (s) => (
                        <Pressable
                          key={s}
                          onPress={() => setSubtype(s)}
                          style={[styles.chip, subtype === s && styles.chipActive]}
                        >
                          <Text
                            style={[styles.chipLabel, subtype === s && styles.chipLabelActive]}
                          >
                            {FIXED_INCOME_SUBTYPE_LABELS[s]}
                          </Text>
                        </Pressable>
                      )
                    )}
                  </View>
                </FormField>

                <FormField
                  label="Valor inicial (R$)"
                  error={formValidation.fieldError(formErrors.initialValue)}
                >
                  <CurrencyInput
                    valueCents={initialValueCents}
                    onChangeCents={setInitialValueCents}
                    error={formValidation.fieldError(formErrors.initialValue)}
                  />
                </FormField>

                <FormField label="Rentabilidade">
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
                </FormField>

                {rateType === 'cdi_percent' ? (
                  <FormField
                    label="% do CDI"
                    error={formValidation.fieldError(formErrors.cdiPercent)}
                  >
                    <FormInput
                      value={cdiPercent}
                      onChangeText={setCdiPercent}
                      keyboardType="decimal-pad"
                      placeholder="110"
                      error={formValidation.fieldError(formErrors.cdiPercent)}
                    />
                  </FormField>
                ) : (
                  <FormField
                    label="Taxa fixa (% a.a.)"
                    error={formValidation.fieldError(formErrors.fixedAnnual)}
                  >
                    <FormInput
                      value={fixedAnnual}
                      onChangeText={setFixedAnnual}
                      keyboardType="decimal-pad"
                      placeholder="12"
                      error={formValidation.fieldError(formErrors.fixedAnnual)}
                    />
                  </FormField>
                )}

                <FormField
                  label="Valor atual manual (opcional)"
                  error={formValidation.fieldError(formErrors.manualCurrent)}
                >
                  <CurrencyInput
                    valueCents={manualCurrentCents}
                    onChangeCents={setManualCurrentCents}
                    placeholder="Deixe vazio para estimativa"
                    error={formValidation.fieldError(formErrors.manualCurrent)}
                  />
                </FormField>

                <DateField
                  label="Vencimento (opcional)"
                  value={maturityDate}
                  onChange={setMaturityDate}
                  touched={formValidation.attempted}
                />

                <FormField label="Ao vencer">
                  <View style={styles.chipRow}>
                    {(
                      Object.entries(MATURITY_BEHAVIOR_LABELS) as [
                        MaturityBehavior,
                        string,
                      ][]
                    ).map(([key, label]) => (
                      <Pressable
                        key={key}
                        onPress={() => setMaturityBehavior(key)}
                        style={[
                          styles.chip,
                          maturityBehavior === key && styles.chipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipLabel,
                            maturityBehavior === key && styles.chipLabelActive,
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </FormField>

                {maturityBehavior === 'auto_credit' && (
                  <FormField label="Conta destino padrão">
                    <View style={styles.chipRow}>
                      {accounts.map((acc) => (
                        <Pressable
                          key={acc.id}
                          onPress={() => setDestinationAccountId(acc.id)}
                          style={[
                            styles.chip,
                            destinationAccountId === acc.id && styles.chipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.chipLabel,
                              destinationAccountId === acc.id && styles.chipLabelActive,
                            ]}
                          >
                            {acc.name}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </FormField>
                )}
              </>
            ) : (
              <>
                <FormField label="Ticker" error={formValidation.fieldError(formErrors.ticker)}>
                  <FormInput
                    value={ticker}
                    onChangeText={setTicker}
                    autoCapitalize="characters"
                    placeholder="HGLG11"
                    error={formValidation.fieldError(formErrors.ticker)}
                  />
                </FormField>
                <View style={styles.row}>
                  <FormField
                    label="Quantidade"
                    style={styles.flex1}
                    error={formValidation.fieldError(formErrors.quantity)}
                  >
                    <FormInput
                      value={quantity}
                      onChangeText={setQuantity}
                      keyboardType="decimal-pad"
                      error={formValidation.fieldError(formErrors.quantity)}
                    />
                  </FormField>
                  <FormField
                    label="Preço médio"
                    style={styles.flex1}
                    error={formValidation.fieldError(formErrors.averagePrice)}
                  >
                    <CurrencyInput
                      valueCents={averagePriceCents}
                      onChangeCents={setAveragePriceCents}
                      error={formValidation.fieldError(formErrors.averagePrice)}
                    />
                  </FormField>
                </View>
                <FormField
                  label="Cotação atual"
                  error={formValidation.fieldError(formErrors.currentQuote)}
                >
                  <CurrencyInput
                    valueCents={currentQuoteCents}
                    onChangeCents={setCurrentQuoteCents}
                    error={formValidation.fieldError(formErrors.currentQuote)}
                  />
                </FormField>
                <FormField
                  label="Dividendo mensal (opcional)"
                  error={formValidation.fieldError(formErrors.monthlyDividend)}
                >
                  <CurrencyInput
                    valueCents={monthlyDividendCents}
                    onChangeCents={setMonthlyDividendCents}
                    placeholder="Renda passiva estimada"
                    error={formValidation.fieldError(formErrors.monthlyDividend)}
                  />
                </FormField>
              </>
            )}

            <DateField
              label="Data de início"
              value={startDate}
              onChange={setStartDate}
              required
              touched={formValidation.attempted}
            />

            <FormField label="Observações (opcional)">
              <FormInput
                style={formStyles.inputMultiline}
                value={notes}
                onChangeText={setNotes}
                multiline
              />
            </FormField>

            <View style={styles.actions}>
              <Button label="Cancelar" onPress={handleClose} variant="ghost" style={styles.flex1} />
              <Button
                label={editing ? 'Salvar' : 'Criar'}
                onPress={handleSave}
                loading={loading}
                style={styles.flex1}
              />
            </View>

            {editing && editing.status === 'active' && (
              <Button
                label={editing.type === 'fii' ? 'Vender posição' : 'Resgatar'}
                onPress={() => {
                  setSheetMode(null);
                  setRedeemTarget(editing);
                }}
                variant="ghost"
              />
            )}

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
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const total = data.totalInvested || 1;
  const fixedPct = (data.fixedIncomeTotal / total) * 100;
  const fiiPct = (data.fiiTotal / total) * 100;

  return (
    <SurfaceCard variant="elevated" style={styles.dashboard}>
      <Text style={styles.dashboardLabel}>Patrimônio investido</Text>
      <Text style={styles.dashboardValue}>{formatCurrency(data.totalInvested)}</Text>
      <Text
        style={[
          styles.dashboardReturn,
          { color: data.returnPct >= 0 ? colors.income : colors.expense },
        ]}
      >
        {data.returnPct >= 0 ? '+' : ''}
        {data.returnPct.toFixed(2)}% valorização estimada
      </Text>

      <View style={styles.patrimonyRow}>
        <View style={styles.patrimonyItem}>
          <Text style={styles.patrimonyLabel}>Realizado</Text>
          <Text style={[styles.patrimonyValue, { color: colors.income }]}>
            {formatCurrency(data.totalRealizedYield)}
          </Text>
        </View>
        <View style={styles.patrimonyItem}>
          <Text style={styles.patrimonyLabel}>Estimado (não creditado)</Text>
          <Text style={styles.patrimonyValue}>
            {formatCurrency(data.totalUnrealizedYield)}
          </Text>
        </View>
      </View>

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
    </SurfaceCard>
  );
}

function InvestmentRow({
  item,
  onPress,
}: {
  item: Investment;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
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
        <SurfaceCard style={styles.invRow}>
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
            {item.unrealizedYield > 0 && (
              <Text style={styles.invProj}>
                +{formatCurrency(item.unrealizedYield)} estimado
              </Text>
            )}
            {item.realizedYield > 0 && (
              <Text style={styles.invRealized}>
                {formatCurrency(item.realizedYield)} realizado
              </Text>
            )}
            {item.type === 'fixed_income' && monthlyProj > 0 && (
              <Text style={styles.invProj}>
                ~{formatCurrency(monthlyProj)}/mês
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
        </SurfaceCard>
      </Animated.View>
    </Pressable>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  screenTitle: {
    color: c.text,
    fontSize: font.xxl,
    fontWeight: '700',
    flex: 1,
  },
  cdiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  cdiBtnLabel: { color: c.textMuted, fontSize: font.sm, fontWeight: '500' },
  dashboard: { padding: spacing.lg, gap: spacing.sm, marginBottom: spacing.lg },
  dashboardLabel: { color: c.textMuted, fontSize: font.sm },
  dashboardValue: { color: c.text, fontSize: font.xxl, fontWeight: '700', letterSpacing: -0.5 },
  dashboardReturn: { fontSize: font.md, fontWeight: '600' },
  patrimonyRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  patrimonyItem: { flex: 1, gap: 2 },
  patrimonyLabel: { color: c.textSubtle, fontSize: font.sm },
  patrimonyValue: { color: c.text, fontSize: font.md, fontWeight: '600' },
  distRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  distItem: { flex: 1, gap: 4 },
  distLabel: { color: c.textMuted, fontSize: font.sm },
  distValue: { color: c.text, fontSize: font.md, fontWeight: '600' },
  distBar: {
    height: 3,
    backgroundColor: c.border,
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
  passiveText: { color: c.textMuted, fontSize: font.sm },
  dashboardNote: { color: c.textSubtle, fontSize: font.sm, marginTop: spacing.xs },
  sectionTitle: {
    color: c.textMuted,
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
    backgroundColor: c.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  invInfo: { flex: 1, gap: 2 },
  invName: { color: c.text, fontSize: font.md, fontWeight: '600' },
  invMeta: { color: c.textMuted, fontSize: font.sm },
  invProj: { color: c.textSubtle, fontSize: font.sm },
  invRealized: { color: c.income, fontSize: font.sm },
  invRight: { alignItems: 'flex-end', gap: 2 },
  invValue: { color: c.text, fontSize: font.md, fontWeight: '600' },
  invReturn: { fontSize: font.sm, fontWeight: '500' },
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: c.text, fontSize: font.xl, fontWeight: '700' },
  hint: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  kindToggle: {
    flexDirection: 'row',
    backgroundColor: c.card,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: c.border,
  },
  kindBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: radius.sm },
  kindBtnActive: { backgroundColor: c.primaryMuted },
  kindLabel: { color: c.textMuted, fontSize: font.sm, fontWeight: '600' },
  kindLabelActive: { color: c.primary },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex1: { flex: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  chipActive: { backgroundColor: c.primaryMuted, borderColor: c.primary },
  chipLabel: { color: c.textMuted, fontSize: font.md },
  chipLabelActive: { color: c.primary, fontWeight: '600' },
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

