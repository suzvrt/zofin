import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { useRouter } from 'expo-router';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { CurrencyInput } from '@/components/CurrencyInput';
import { DateField } from '@/components/form/DateField';
import { FormInput } from '@/components/form/FormInput';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { formatCurrency } from '@/utils/format';
import { usePressAnimation } from '@/hooks/usePressAnimation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { haptic } from '@/utils/haptics';
import {
  confirmFinancialPending,
  getOpenFinancialPendings,
  type FinancialPendingItem,
} from '@/services/financial-pending';
import { centsToReais, reaisToCents } from '@/utils/currency';
import { todayIso } from '@/utils/date-input';

type PendingFormState = {
  pending: FinancialPendingItem;
  valueCents: number;
  creditDate: string;
  notes: string;
};

export default function FinancialPendingScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const { alert } = useConfirmDialog();
  const [items, setItems] = useState<FinancialPendingItem[]>(() =>
    getOpenFinancialPendings()
  );
  const [sheetState, setSheetState] = useState<PendingFormState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const hasItems = items.length > 0;

  const refresh = useCallback(() => {
    setItems(getOpenFinancialPendings());
  }, []);

  const openConfirmSheet = useCallback((pending: FinancialPendingItem) => {
    setSheetState({
      pending,
      valueCents: reaisToCents(
        pending.kind === 'fixed_income' ? pending.principal : pending.estimatedYield
      ),
      creditDate: todayIso(),
      notes: '',
    });
  }, []);

  const openDetails = useCallback(
    (pending: FinancialPendingItem) => {
      if (pending.kind === 'fixed_income' && pending.investmentId) {
        router.push(`/investment/${pending.investmentId}`);
        return;
      }
      if (pending.kind === 'yield_account' && pending.accountId) {
        router.push(`/account/${pending.accountId}`);
        return;
      }
      // fallback: keep user on current screen
    },
    [router]
  );

  const closeSheet = () => setSheetState(null);

  const handleSubmit = () => {
    if (!sheetState) return;
    const { pending, valueCents, creditDate, notes } = sheetState;
    const amount = centsToReais(valueCents);
    if (amount <= 0) {
      alert({
        title: 'Valor inválido',
        message: 'Informe um valor de rendimento maior que zero.',
        variant: 'error',
      });
      return;
    }

    setSubmitting(true);
    try {
      confirmFinancialPending({
        pendingId: pending.id,
        amount,
        creditDate,
        description: notes || undefined,
      });
      haptic.medium();
      closeSheet();
      refresh();
    } catch (e) {
      alert({
        title: 'Erro ao confirmar',
        message: e instanceof Error ? e.message : 'Não foi possível confirmar o rendimento.',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <FlatList
        style={listStyle}
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Pendências financeiras</Text>
            <Text style={styles.subtitle}>
              Confirme rendimentos acumulados de contas remuneradas e renda fixa.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <PendingRow
            item={item}
            onPress={() => openConfirmSheet(item)}
            onOpenDetails={openDetails}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <EmptyState
            icon="task-alt"
            message="Nenhuma pendência no momento"
            subtitle="Os rendimentos serão listados aqui quando precisarem de confirmação."
          />
        }
      />

      <AppBottomSheet visible={sheetState != null} onClose={closeSheet}>
        {sheetState && (
          <PendingConfirmSheet
            state={sheetState}
            onChange={setSheetState}
            onSubmit={handleSubmit}
            submitting={submitting}
          />
        )}
      </AppBottomSheet>
    </SafeAreaView>
  );
}

function PendingRow({
  item,
  onPress,
  onOpenDetails,
}: {
  item: FinancialPendingItem;
  onPress: () => void;
  onOpenDetails: (item: FinancialPendingItem) => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation('card');

  const indicatorColor =
    item.staleness === 'stale_60'
      ? colors.expense
      : item.staleness === 'stale_30'
      ? colors.primary
      : colors.income;

  const statusLabel =
    item.staleness === 'stale_60'
      ? 'Mais de 60 dias sem atualização'
      : item.staleness === 'stale_30'
      ? 'Mais de 30 dias sem atualização'
      : 'Atualizado recentemente';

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
        <SurfaceCard style={styles.rowCard}>
          <View style={[styles.statusPill, { backgroundColor: `${indicatorColor}1A` }]}>
            <View
              style={[styles.statusDot, { backgroundColor: indicatorColor }]}
            />
            <Text style={[styles.statusText, { color: indicatorColor }]}>
              {statusLabel}
            </Text>
          </View>

          <View style={styles.rowHeader}>
            <Text style={styles.rowTitle}>{item.title}</Text>
            <Text style={styles.rowType}>{item.typeLabel}</Text>
          </View>

          <View style={styles.rowMetrics}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>
                {item.kind === 'yield_account' ? 'Saldo atual' : 'Valor aplicado'}
              </Text>
              <Text style={styles.metricValue}>
                {formatCurrency(item.principal)}
              </Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Estimativa</Text>
              <Text style={[styles.metricValue, { color: colors.income }]}>
                {formatCurrency(item.estimatedYield)}
              </Text>
            </View>
          </View>

          <View style={styles.rowFooter}>
            <Text style={styles.lastUpdateLabel}>
              Última atualização:{' '}
              <Text style={styles.lastUpdateValue}>
                {item.daysSinceLastUpdate === 0
                  ? 'hoje'
                  : item.daysSinceLastUpdate === 1
                  ? 'há 1 dia'
                  : `há ${item.daysSinceLastUpdate} dias`}
              </Text>
            </Text>
            <View style={styles.rowFooterActions}>
              <Pressable
                onPress={(event) => {
                  event.stopPropagation();
                  onOpenDetails(item);
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Ver detalhes"
              >
                <Text style={styles.rowFooterSecondaryCta}>Detalhes</Text>
              </Pressable>

              <View style={styles.rowFooterCta}>
                <Text style={styles.rowFooterCtaText}>Confirmar</Text>
                <MaterialIcons
                  name="chevron-right"
                  size={18}
                  color={colors.primary}
                />
              </View>
            </View>
          </View>
        </SurfaceCard>
      </Animated.View>
    </Pressable>
  );
}

function PendingConfirmSheet({
  state,
  onChange,
  onSubmit,
  submitting,
}: {
  state: PendingFormState;
  onChange: (next: PendingFormState | null) => void;
  onSubmit: () => void;
  submitting: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  const estimatedLabel = useMemo(
    () => formatCurrency(state.pending.estimatedYield),
    [state.pending.estimatedYield]
  );
  const principalLabel = useMemo(
    () => formatCurrency(state.pending.principal),
    [state.pending.principal]
  );

  const handleValueChange = (valueCents: number) => {
    onChange({ ...state, valueCents });
  };

  const handleDateChange = (creditDate: string) => {
    onChange({ ...state, creditDate });
  };

  const handleNotesChange = (notes: string) => {
    onChange({ ...state, notes });
  };

  return (
    <View style={styles.sheetContent}>
      <Text style={styles.sheetTitle}>Confirmar rendimento</Text>
      <Text style={styles.sheetSubtitle}>{state.pending.title}</Text>
      <Text style={styles.sheetType}>{state.pending.typeLabel}</Text>

      <View style={styles.sheetFieldGroup}>
        <Text style={styles.sheetLabel}>Estimado (referência)</Text>
        <Text style={styles.sheetEstimated}>{estimatedLabel}</Text>
      </View>

      <View style={styles.sheetFieldGroup}>
        <Text style={styles.sheetLabel}>
          {state.pending.kind === 'fixed_income' ? 'Valor atual' : 'Valor recebido'}
        </Text>
        <CurrencyInput
          valueCents={state.valueCents}
          onChangeCents={handleValueChange}
          returnKeyType="next"
        />
        {state.pending.kind === 'fixed_income' ? (
          <Text style={styles.sheetHint}>
            Valor anterior: {principalLabel}
          </Text>
        ) : null}
      </View>

      <View style={styles.sheetFieldGroup}>
        <DateField
          label="Data de crédito"
          value={state.creditDate}
          onChange={handleDateChange}
          required
        />
      </View>

      <View style={styles.sheetFieldGroup}>
        <Text style={styles.sheetLabel}>Observações (opcional)</Text>
        <FormInput
          value={state.notes}
          onChangeText={handleNotesChange}
          placeholder="Ex: Rendimentos de maio/2026..."
          multiline
          numberOfLines={3}
          style={styles.notesInput}
        />
      </View>

      <View style={styles.sheetActions}>
        <Button
          label="Cancelar"
          variant="ghost"
          onPress={() => onChange(null)}
        />
        <Button
          label="Confirmar"
          onPress={onSubmit}
          loading={submitting}
        />
      </View>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: c.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  header: {
    gap: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  title: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
  },
  subtitle: {
    color: c.textSubtle,
    fontSize: font.sm,
  },
  rowCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  rowHeader: {
    gap: 2,
  },
  rowTitle: {
    color: c.text,
    fontSize: font.lg,
    fontWeight: '600',
  },
  rowType: {
    color: c.textSubtle,
    fontSize: font.sm,
  },
  rowMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  metric: {
    flex: 1,
  },
  metricLabel: {
    color: c.textSubtle,
    fontSize: font.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metricValue: {
    color: c.text,
    fontSize: font.md,
    fontWeight: '600',
    marginTop: 2,
  },
  rowFooter: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lastUpdateLabel: {
    color: c.textSubtle,
    fontSize: font.sm,
  },
  lastUpdateValue: {
    color: c.textMuted,
    fontSize: font.sm,
  },
  rowFooterCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowFooterCtaText: {
    color: c.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
  rowFooterActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowFooterSecondaryCta: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
  },
  sheetContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  sheetTitle: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
  },
  sheetSubtitle: {
    color: c.textMuted,
    fontSize: font.md,
  },
  sheetType: {
    color: c.textSubtle,
    fontSize: font.sm,
  },
  sheetFieldGroup: {
    gap: spacing.xs,
  },
  sheetLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  sheetEstimated: {
    color: c.text,
    fontSize: font.md,
    fontWeight: '600',
  },
  sheetHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    marginTop: 2,
  },
  notesInput: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  sheetActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  // (no home styles here; kept local to Home screen)
});
}



