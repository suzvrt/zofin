import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { SurfaceCard } from '@/components/SurfaceCard';
import { colors, font, radius, spacing } from '@/constants/theme';
import type { PlanNudge, PlanNudgeKind } from '@/services/plan-nudges';

const WARNING = '#B89A6A';

type NudgeTone = 'critical' | 'warning' | 'info';

const NUDGE_VISUAL: Record<
  PlanNudgeKind,
  { icon: keyof typeof MaterialIcons.glyphMap; tone: NudgeTone }
> = {
  over_budget: { icon: 'error-outline', tone: 'critical' },
  pace_high: { icon: 'warning-amber', tone: 'warning' },
  savings_at_risk: { icon: 'savings', tone: 'warning' },
  cycle_end_soon: { icon: 'event', tone: 'info' },
  cycle_start: { icon: 'info-outline', tone: 'info' },
};

const TONE_STYLE: Record<
  NudgeTone,
  {
    borderColor: string;
    iconBg: string;
    iconColor: string;
    titleColor: string;
  }
> = {
  critical: {
    borderColor: 'rgba(217, 124, 124, 0.45)',
    iconBg: 'rgba(217, 124, 124, 0.14)',
    iconColor: colors.expense,
    titleColor: colors.expense,
  },
  warning: {
    borderColor: 'rgba(184, 154, 106, 0.45)',
    iconBg: 'rgba(184, 154, 106, 0.14)',
    iconColor: WARNING,
    titleColor: WARNING,
  },
  info: {
    borderColor: colors.border,
    iconBg: colors.border,
    iconColor: colors.textMuted,
    titleColor: colors.text,
  },
};

type Props = {
  nudge: PlanNudge;
  onPress: () => void;
};

export function PlanNudgeBanner({ nudge, onPress }: Props) {
  const visual = NUDGE_VISUAL[nudge.kind];
  const tone = TONE_STYLE[visual.tone];

  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <SurfaceCard
        style={[styles.card, { borderColor: tone.borderColor }]}
      >
        <View style={styles.row}>
          <View style={[styles.iconWrap, { backgroundColor: tone.iconBg }]}>
            <MaterialIcons
              name={visual.icon}
              size={22}
              color={tone.iconColor}
            />
          </View>
          <View style={styles.body}>
            <Text style={[styles.title, { color: tone.titleColor }]}>
              {nudge.title}
            </Text>
            <Text style={styles.bodyText}>{nudge.body}</Text>
          </View>
          <MaterialIcons
            name="chevron-right"
            size={20}
            color={colors.textSubtle}
          />
        </View>
      </SurfaceCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: spacing.xs },
  title: { fontSize: font.md, fontWeight: '600' },
  bodyText: {
    color: colors.textMuted,
    fontSize: font.sm,
    lineHeight: 18,
  },
});
