import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';

import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { GroupedListSwipeRow } from '@/components/list/GroupedListSwipeRow';
import { ListSectionHeader } from '@/components/list/ListSectionHeader';
import {
  ListSwipeActionsRow,
  ListSwipeDeleteAction,
  ListSwipePayAction,
  ListSwipeUndoAction,
} from '@/components/list/list-swipe-actions';
import { PayableGroupedRow } from '@/components/list/PayableGroupedRow';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { PayableItem } from '@/types/payables';

const UPCOMING_ENTER_STAGGER_MS = 40;
const UPCOMING_ENTER_DURATION_MS = 220;

export type PayableGroupEntry = {
  payable: PayableItem;
  animateEnter?: boolean;
  enterIndex?: number;
};

type PayableSwipeHandlers = {
  onPay: (payable: PayableItem) => void;
  onPress: (payable: PayableItem) => void;
  onUndo: (payable: PayableItem) => void;
  onDelete: (payable: PayableItem) => void;
};

type Props = PayableSwipeHandlers & {
  title: string;
  count: number;
  payables: PayableGroupEntry[];
  toggle?: {
    showAll: boolean;
    hiddenCount: number;
    onPress: () => void;
  };
};

export function PayableGroupSection({title,
  count,
  payables,
  toggle,
  onPay,
  onPress,
  onUndo,
  onDelete,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  return (
    <GroupedListSection standalone>
      <ListSectionHeader title={title} count={count} />
      <GroupedListCard>
        {payables.map((entry, index) => {
          const row = (
            <PayableSwipeRow
              payable={entry.payable}
              isFirst={index === 0}
              onPay={() => onPay(entry.payable)}
              onPress={() => onPress(entry.payable)}
              onUndo={() => onUndo(entry.payable)}
              onDelete={() => onDelete(entry.payable)}
            />
          );

          if (entry.animateEnter) {
            const delay = (entry.enterIndex ?? 0) * UPCOMING_ENTER_STAGGER_MS;
            return (
              <Animated.View
                key={entry.payable.id}
                entering={FadeIn.duration(UPCOMING_ENTER_DURATION_MS).delay(delay)}
              >
                {row}
              </Animated.View>
            );
          }

          return <React.Fragment key={entry.payable.id}>{row}</React.Fragment>;
        })}
        {toggle ? (
          <View style={styles.toggleWrap}>
            <UpcomingListToggle
              showAll={toggle.showAll}
              hiddenCount={toggle.hiddenCount}
              onPress={toggle.onPress}
            />
          </View>
        ) : null}
      </GroupedListCard>
    </GroupedListSection>
  );
}

function PayableSwipeRow({
  payable,
  isFirst,
  onPay,
  onPress,
  onUndo,
  onDelete,
}: {
  payable: PayableItem;
  isFirst: boolean;
  onPay: () => void;
  onPress: () => void;
  onUndo: () => void;
  onDelete: () => void;
}) {
  const isPaid = payable.status === 'paid';
  const canDeleteInstance =
    !isPaid && payable.sourceType === 'recurring_bill';

  return (
    <GroupedListSwipeRow
      isFirst={isFirst}
      onPress={onPress}
      renderRightActions={() =>
        isPaid ? (
          <ListSwipeUndoAction onPress={onUndo} />
        ) : canDeleteInstance ? (
          <ListSwipeActionsRow>
            <ListSwipeDeleteAction onPress={onDelete} />
            <ListSwipePayAction onPress={onPay} />
          </ListSwipeActionsRow>
        ) : (
          <ListSwipePayAction onPress={onPay} />
        )
      }
    >
      <PayableGroupedRow item={payable} />
    </GroupedListSwipeRow>
  );
}

function UpcomingListToggle({
  showAll,
  hiddenCount,
  onPress,
}: {
  showAll: boolean;
  hiddenCount: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      onPress={onPress}
      style={styles.togglePress}
      accessibilityRole="button"
      accessibilityLabel={
        showAll
          ? `Mostrar todos, mais ${hiddenCount} pagamentos`
          : 'Mostrar menos pagamentos'
      }
    >
      <Text style={styles.toggleText}>
        {showAll ? 'Mostrar todos' : 'Mostrar menos'}
      </Text>
      <MaterialIcons
        name={showAll ? 'expand-more' : 'expand-less'}
        size={20}
        color={colors.primary}
      />
    </Pressable>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  toggleWrap: {
    borderTopWidth: 1,
    borderTopColor: c.border,
    paddingVertical: spacing.xs,
  },
  togglePress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  toggleText: {
    color: c.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
});
}


