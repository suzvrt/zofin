import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { SurfaceCard } from '@/components/SurfaceCard';
import { EmptyState } from '@/components/EmptyState';
import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { DateField } from '@/components/form/DateField';
import { FormField } from '@/components/form/FormField';
import { CurrencyInput } from '@/components/CurrencyInput';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { formatCurrency, formatDateOnlyYmd, formatDateTime } from '@/utils/format';
import { todayIso } from '@/utils/date-input';
import { reaisToCents, centsToReais } from '@/utils/currency';
import { haptic } from '@/utils/haptics';
import {
  getInvestmentDetails,
  setInvestmentManualValue,
} from '@/services/investment-details';

type SheetState = {
  valueCents: number;
  dateIso: string;
};

export default function InvestmentDetailsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { listStyle, ScreenBackdrop } = useGlassScreen();
  const { alert } = useConfirmDialog();

  const investmentId = Number(id);
  const [version, setVersion] = useState(0);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [saving, setSaving] = useState(false);

  const data = useMemo(() => {
    if (!Number.isFinite(investmentId)) return null;
    try {
      return getInvestmentDetails(investmentId);
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [investmentId, version]);

  const investment = data?.investment ?? null;
  const snapshots = data?.snapshots ?? [];

  const openAdjust = useCallback(() => {
    if (!investment) return;
    setSheet({
      valueCents: reaisToCents(investment.currentValue),
      dateIso: todayIso(),
    });
  }, [investment]);

  const closeAdjust = () => setSheet(null);

  const handleSaveAdjust = () => {
    if (!investment || !sheet) return;
    const value = centsToReais(sheet.valueCents);
    if (value <= 0) {
      alert({
        title: 'Valor inválido',
        message: 'Informe um valor maior que zero.',
        variant: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      setInvestmentManualValue({
        investmentId: investment.id,
        currentValue: value,
        dateIso: sheet.dateIso,
      });
      haptic.medium();
      closeAdjust();
      setVersion((v) => v + 1);
    } catch (e) {
      alert({
        title: 'Erro',
        message: e instanceof Error ? e.message : 'Não foi possível ajustar o valor.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!investment) {
    return (
      <SafeAreaView style={styles.safe}>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <View style={styles.content}>
          <EmptyState
            icon="trending-up"
            message="Investimento não encontrado"
            subtitle="Volte e tente novamente."
          />
          <Button label="Voltar" onPress={() => router.back()} variant="ghost" />
        </View>
      </SafeAreaView>
    );
  }

  const isFixedIncome = investment.type === 'fixed_income';

  return (
    <SafeAreaView style={styles.safe}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <FlatList
        style={listStyle}
        data={snapshots}
        keyExtractor={(s) => String(s.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Text style={styles.title}>{investment.name}</Text>
              <Text style={styles.value}>{formatCurrency(investment.currentValue)}</Text>
              <Text style={styles.subtitle}>
                {investment.type === 'fixed_income' ? 'Renda fixa' : 'FII'}
              </Text>
            </View>

            <SurfaceCard style={styles.summary}>
              <Row label="Capital aplicado" value={formatCurrency(investment.investedAmount)} />
              <Row label="Realizado" value={formatCurrency(investment.realizedYield)} />
              <Row
                label="Estimado (não creditado)"
                value={formatCurrency(investment.unrealizedYield)}
              />
            </SurfaceCard>

            <View style={styles.actionsRow}>
              {isFixedIncome && (
                <Button label="Ajustar valor" onPress={openAdjust} />
              )}
              <Button
                label="Editar"
                variant="ghost"
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/investments',
                    params: { edit: String(investment.id) },
                  })
                }
              />
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Histórico de atualizações</Text>
              <Text style={styles.sectionHint}>snapshots</Text>
            </View>
          </>
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          <EmptyState
            icon="history"
            message="Sem histórico ainda"
            subtitle="Ajustes manuais e confirmações criam snapshots aqui."
          />
        }
        renderItem={({ item }) => (
          <SurfaceCard style={styles.snapshotRow}>
            <View style={styles.snapshotLeft}>
              <Text style={styles.snapshotValue}>{formatCurrency(item.value)}</Text>
              <Text style={styles.snapshotDate}>
                Data base: {formatDateOnlyYmd(item.date)}
              </Text>
              <Text style={styles.snapshotCreatedAt}>
                Registrado em: {formatDateTime(item.createdAt)}
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={18} color={colors.textSubtle} />
          </SurfaceCard>
        )}
      />

      <AppBottomSheet visible={sheet != null} onClose={closeAdjust}>
        {sheet && (
          <View style={styles.sheetContent}>
            <Text style={styles.sheetTitle}>Ajustar valor atual</Text>
            <Text style={styles.sheetSubtitle}>{investment.name}</Text>

            <FormField label="Valor atual">
              <CurrencyInput
                valueCents={sheet.valueCents}
                onChangeCents={(valueCents) => setSheet({ ...sheet, valueCents })}
              />
            </FormField>

            <DateField
              label="Data"
              value={sheet.dateIso}
              onChange={(dateIso) => setSheet({ ...sheet, dateIso })}
              required
            />

            <View style={styles.sheetActions}>
              <Button label="Cancelar" variant="ghost" onPress={closeAdjust} style={styles.flex1} />
              <Button label="Salvar" onPress={handleSaveAdjust} loading={saving} style={styles.flex1} />
            </View>
          </View>
        )}
      </AppBottomSheet>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  header: { gap: spacing.xs, marginTop: spacing.sm, marginBottom: spacing.sm },
  title: { color: c.text, fontSize: font.xl, fontWeight: '700' },
  value: { color: c.text, fontSize: font.xxl, fontWeight: '700', letterSpacing: -0.5 },
  subtitle: { color: c.textMuted, fontSize: font.sm },
  summary: { padding: spacing.md, gap: spacing.sm, borderRadius: radius.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  rowLabel: { color: c.textMuted, fontSize: font.sm },
  rowValue: { color: c.text, fontSize: font.sm, fontWeight: '600' },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md },
  sectionTitle: { color: c.textMuted, fontSize: font.sm, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase' },
  sectionHint: { color: c.textSubtle, fontSize: font.sm },
  snapshotRow: { padding: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  snapshotLeft: { gap: 2 },
  snapshotValue: { color: c.text, fontSize: font.md, fontWeight: '600' },
  snapshotDate: { color: c.textSubtle, fontSize: font.sm },
  snapshotCreatedAt: { color: c.textSubtle, fontSize: font.sm },
  sheetContent: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetTitle: { color: c.text, fontSize: font.xl, fontWeight: '700' },
  sheetSubtitle: { color: c.textMuted, fontSize: font.sm },
  sheetActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex1: { flex: 1 },
});
}



