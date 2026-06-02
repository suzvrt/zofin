import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import {
  mainTabScreenTitleBlock,
  tabScreenTitleBlock,
} from '@/constants/tab-screen-layout';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

/** Stable keys for FlatList skeleton rows (same container as real data). */
export const SKELETON_LIST_KEYS = ['__sk0__', '__sk1__', '__sk2__', '__sk3__', '__sk4__', '__sk5__'] as const;

export function skeletonListKeys(count: number): string[] {
  return SKELETON_LIST_KEYS.slice(0, count) as string[];
}

type SkeletonProps = {
  width?: number | `${number}%`;
  height?: number;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
};

export function Skeleton({
  width = '100%',
  height = 14,
  style,
  borderRadius = radius.sm,
}: SkeletonProps) {
  const styles = useThemedStyles(createStyles);
  const pulse = useSharedValue(0.35);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(0.65, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      -1,
      true
    );
  }, [pulse]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <Animated.View
      style={[
        styles.block,
        { width, height, borderRadius },
        animatedStyle,
        style,
      ]}
    />
  );
}

export type TabSkeletonHeaderVariant =
  | 'transactions'
  | 'cards'
  | 'accounts'
  | 'bills'
  | 'investments';

function TitleSkeleton({ width, marginBottom }: { width: `${number}%`; marginBottom?: number }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.titleBlock, marginBottom != null ? { marginBottom } : null]}>
      <Skeleton height={font.xxl} width={width} />
    </View>
  );
}

/** Header blocks aligned with each tab’s ListHeaderComponent spacing. */
export function TabListSkeletonHeader({ variant }: { variant: TabSkeletonHeaderVariant }) {
  const styles = useThemedStyles(createStyles);
  switch (variant) {
    case 'transactions':
      return <TitleSkeleton width="50%" />;

    case 'cards':
      return <TitleSkeleton width="48%" marginBottom={spacing.lg} />;

    case 'accounts':
      return (
        <>
          <TitleSkeleton width="42%" />
          <View style={styles.summaryCard}>
            <Skeleton height={12} width="40%" />
            <Skeleton height={font.xxl} width="55%" style={styles.summaryValue} />
            <Skeleton height={12} width="85%" />
          </View>
        </>
      );

    case 'bills':
      return (
        <View style={styles.headerBlock}>
          <View style={styles.titleBlockNested}>
            <Skeleton height={font.xxl} width="52%" />
          </View>
          <Skeleton height={font.sm} width="72%" />
        </View>
      );

    case 'investments':
      return (
        <>
          <View style={styles.titleRow}>
            <View style={[styles.titleBlockNested, styles.titleBlockFlex]}>
              <Skeleton height={font.xxl} width="100%" />
            </View>
            <Skeleton height={32} width={88} borderRadius={radius.md} />
          </View>
          <View style={styles.dashboardCard}>
            <Skeleton height={12} width="45%" />
            <Skeleton height={font.xxl} width="50%" style={styles.summaryValue} />
            <Skeleton height={14} width="60%" />
            <View style={styles.dashboardRow}>
              <Skeleton height={36} style={styles.flex1} />
              <Skeleton height={36} style={styles.flex1} />
            </View>
          </View>
          <Skeleton height={font.md} width="28%" style={styles.sectionTitle} />
        </>
      );
  }
}

export type TabSkeletonRowVariant = 'list' | 'card';

/** Row placeholders sized like real list / card rows. */
export function TabListSkeletonRow({
  variant,
}: { variant: TabSkeletonRowVariant }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  if (variant === 'card') {
    return (
      <View style={styles.cardRow}>
        <Skeleton height={4} width="100%" borderRadius={0} />
        <View style={styles.cardRowBody}>
          <Skeleton height={16} width="55%" />
          <Skeleton height={12} width="35%" />
          <Skeleton height={22} width="45%" style={styles.cardRowGap} />
          <Skeleton height={6} width="100%" borderRadius={radius.sm} />
          <Skeleton height={11} width="80%" style={styles.cardRowGap} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.listRow}>
      <Skeleton height={40} width={40} borderRadius={20} />
      <View style={styles.listRowText}>
        <Skeleton height={14} width="70%" />
        <Skeleton height={12} width="42%" />
      </View>
      <Skeleton height={14} width={56} />
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  block: {
    backgroundColor: c.border,
  },
  titleBlock: {
    ...tabScreenTitleBlock,
  },
  /** Title slot inside a parent that already applies marginTop (bills, investments). */
  titleBlockNested: {
    ...tabScreenTitleBlock,
    marginTop: 0,
  },
  titleBlockFlex: {
    flex: 1,
    marginBottom: 0,
  },
  summaryCard: {
    padding: spacing.lg,
    gap: spacing.xs,
    marginBottom: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  summaryValue: {
    marginTop: spacing.xs,
  },
  headerBlock: {
    ...mainTabScreenTitleBlock,
    gap: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  dashboardCard: {
    padding: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  dashboardRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  listRowText: {
    flex: 1,
    gap: spacing.xs,
  },
  cardRow: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  cardRowBody: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardRowGap: {
    marginTop: spacing.xs,
  },
});
}

