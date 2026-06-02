import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { RollingCurrencyCounter } from '@/components/RollingCurrencyCounter';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { FinancialCycleDashboard } from '@/types/financial-cycle';
import { formatFullDate } from '@/utils/format';

type Props = {
  dashboard: FinancialCycleDashboard;
  onConfigure: () => void;
  onShowBreakdown: () => void;
};

export function PlanHeroSection({dashboard,
  onConfigure,
  onShowBreakdown,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const { glassEnabled } = useGlassScreen();
  const appStateRef = useRef(AppState.currentState);
  const [counterAnimKey, setCounterAnimKey] = useState(1);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (
        /inactive|background/.test(prevState) &&
        nextState === 'active'
      ) {
        setCounterAnimKey((key) => key + 1);
      }
    });
    return () => subscription.remove();
  }, []);

  if (!dashboard.configured || !dashboard.cycle) {
    return (
      <Pressable onPress={onConfigure}>
        <SurfaceCard style={styles.setupCard}>
          <MaterialIcons name="calendar-today" size={28} color={colors.primary} />
          <View style={styles.setupText}>
            <Text style={styles.setupTitle}>Configure seu ciclo financeiro</Text>
            <Text style={styles.setupHint}>
              Escolha como organiza seu mês para saber quanto pode gastar com
              tranquilidade até o próximo ciclo.
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors.textSubtle} />
        </SurfaceCard>
      </Pressable>
    );
  }

  const { cycle } = dashboard;
  const available = dashboard.availableToSpend;
  const availableColor = available >= 0 ? colors.income : colors.expense;
  const cycleRange = `${formatFullDate(cycle.cycleStart)} → ${formatFullDate(cycle.cycleEnd)}`;

  return (
    <Pressable onPress={onShowBreakdown}>
      <SurfaceCard
        variant="elevated"
        style={[styles.heroCard, !glassEnabled && styles.heroCardSolid]}
      >
        <View style={styles.heroHeader}>
          <View style={styles.heroHeaderText}>
            <Text style={styles.heroLabel}>Disponível para gastar</Text>
            <Text style={styles.cycleMeta}>
              {dashboard.cycleLabel} · {cycleRange} · {cycle.daysRemaining} dia
              {cycle.daysRemaining !== 1 ? 's' : ''}
            </Text>
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              onConfigure();
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Configurar ciclo"
          >
            <MaterialIcons name="tune" size={20} color={colors.textSubtle} />
          </Pressable>
        </View>

        <RollingCurrencyCounter
          value={available}
          color={availableColor}
          animationKey={counterAnimKey}
        />

        <Text style={styles.subtitle}>
          Já descontadas contas e faturas deste ciclo
        </Text>

        <Pressable
          style={styles.breakdownCta}
          onPress={(e) => {
            e.stopPropagation?.();
            onShowBreakdown();
          }}
        >
          <Text style={styles.breakdownCtaText}>Ver composição</Text>
          <MaterialIcons name="chevron-right" size={18} color={colors.primary} />
        </Pressable>
      </SurfaceCard>
    </Pressable>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  setupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  setupText: { flex: 1, gap: spacing.xs },
  setupTitle: { color: c.text, fontSize: font.lg, fontWeight: '600' },
  setupHint: { color: c.textMuted, fontSize: font.sm, lineHeight: 20 },
  heroCard: {
    padding: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  heroCardSolid: {
    borderColor: c.primaryMuted,
    backgroundColor: c.surface,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroHeaderText: { flex: 1, gap: spacing.xs },
  heroLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  cycleMeta: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  subtitle: { color: c.textMuted, fontSize: font.sm, lineHeight: 18 },
  breakdownCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  breakdownCtaText: {
    color: c.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
});
}


