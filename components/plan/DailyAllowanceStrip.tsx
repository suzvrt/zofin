import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { FinancialThermometer } from '@/components/FinancialThermometer';
import { SurfaceCard } from '@/components/SurfaceCard';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { CycleForecast } from '@/services/financial-cycle/forecast';
import type { DynamicBudgetSnapshot } from '@/types/budgeting';
import { formatCurrency } from '@/utils/format';

type Props = {
  snapshot: DynamicBudgetSnapshot | null;
  forecast?: CycleForecast | null;
  onPressDetail: () => void;
  onPressForecast?: () => void;
  onConfigure: () => void;
};

export function DailyAllowanceStrip({snapshot,
  forecast,
  onPressDetail,
  onPressForecast,
  onConfigure,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  if (!snapshot) {
    return (
      <Pressable onPress={onConfigure}>
        <SurfaceCard style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            Configure o ciclo para ver sua meta diária
          </Text>
          <MaterialIcons name="chevron-right" size={18} color={colors.textSubtle} />
        </SurfaceCard>
      </Pressable>
    );
  }

  const dailyBudget = Math.max(0, snapshot.dynamicDailyBudget);
  const noDailyMargin = snapshot.dynamicDailyBudget <= 0;

  const showForecast =
    forecast?.configured && onPressForecast && forecast.message.length > 0;
  const forecastNegative =
    showForecast && forecast.projectedSurplus < 0;

  return (
    <SurfaceCard style={styles.card}>
      <Pressable onPress={onPressDetail}>
        <View style={styles.topRow}>
          <View style={styles.topText}>
            <Text style={styles.todayLabel}>Orçamento de hoje</Text>
            {noDailyMargin ? (
              <Text style={styles.todayExceeded}>
                Sem margem hoje — o ritmo do ciclo está abaixo
              </Text>
            ) : (
              <Text style={styles.todayValue}>
                Até {formatCurrency(dailyBudget)}
                <Text style={styles.todaySuffix}> por dia</Text>
              </Text>
            )}
          </View>
          <MaterialIcons name="chevron-right" size={20} color={colors.textSubtle} />
        </View>
        <FinancialThermometer snapshot={snapshot} compact period="cycle" />
      </Pressable>

      {showForecast ? (
        <>
          <View style={styles.divider} />
          <Pressable
            onPress={onPressForecast}
            style={styles.forecastRow}
            accessibilityRole="button"
            accessibilityLabel="Previsão de fechamento do ciclo"
          >
            <View
              style={[
                styles.forecastIcon,
                {
                  backgroundColor: forecastNegative
                    ? colors.expenseMuted
                    : colors.incomeMuted,
                },
              ]}
            >
              <MaterialIcons
                name={forecastNegative ? 'trending-down' : 'insights'}
                size={18}
                color={forecastNegative ? colors.expense : colors.income}
              />
            </View>
            <Text style={styles.forecastText} numberOfLines={2}>
              {forecast.message}
            </Text>
            <MaterialIcons
              name="chevron-right"
              size={18}
              color={colors.textSubtle}
            />
          </Pressable>
        </>
      ) : null}
    </SurfaceCard>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  card: {
    padding: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  emptyText: { color: c.textMuted, fontSize: font.md, flex: 1 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  topText: { flex: 1, gap: spacing.xs },
  todayLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  todayValue: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
  },
  todaySuffix: {
    fontSize: font.md,
    fontWeight: '500',
    color: c.textMuted,
  },
  todayExceeded: {
    color: c.textMuted,
    fontSize: font.md,
    lineHeight: 20,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: c.border,
    marginVertical: spacing.sm,
  },
  forecastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  forecastIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forecastText: {
    flex: 1,
    color: c.textMuted,
    fontSize: font.sm,
    lineHeight: 18,
  },
});
}


