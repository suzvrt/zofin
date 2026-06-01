import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { MaterialIcons } from '@expo/vector-icons';

import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { ListSectionHeader } from '@/components/list/ListSectionHeader';
import { PayableGroupedRow } from '@/components/list/PayableGroupedRow';
import { groupedListStyles } from '@/components/list/grouped-list-styles';
import { colors, font, radius, spacing } from '@/constants/theme';
import type { PayableItem } from '@/types/payables';
import { haptic } from '@/utils/haptics';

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

export function PayableGroupSection({
  title,
  count,
  payables,
  toggle,
  onPay,
  onPress,
  onUndo,
  onDelete,
}: Props) {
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
    <View style={[groupedListStyles.itemWrap, !isFirst && groupedListStyles.itemBorder]}>
      <Swipeable
        renderRightActions={() =>
          isPaid ? (
            <Pressable style={styles.swipeUndo} onPress={onUndo}>
              <MaterialIcons name="undo" size={22} color={colors.inkOnDanger} />
              <Text style={styles.swipeUndoText}>Desfazer</Text>
            </Pressable>
          ) : canDeleteInstance ? (
            <View style={styles.swipeActionsRow}>
              <Pressable style={styles.swipeDelete} onPress={onDelete}>
                <MaterialIcons name="delete-outline" size={22} color={colors.inkOnDanger} />
                <Text style={styles.swipeDeleteText}>Excluir</Text>
              </Pressable>
              <Pressable style={styles.swipePay} onPress={onPay}>
                <MaterialIcons name="check" size={22} color={colors.inkOnPrimary} />
                <Text style={styles.swipePayText}>Pagar</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable style={styles.swipePay} onPress={onPay}>
              <MaterialIcons name="check" size={22} color={colors.inkOnPrimary} />
              <Text style={styles.swipePayText}>Pagar</Text>
            </Pressable>
          )
        }
        overshootRight={false}
        friction={2}
        rightThreshold={40}
        onSwipeableOpen={() => haptic.light()}
      >
        <Pressable
          onPress={onPress}
          style={({ pressed }) => [
            groupedListStyles.swipeForeground,
            pressed && groupedListStyles.pressed,
          ]}
        >
          <PayableGroupedRow item={payable} />
        </Pressable>
      </Swipeable>
    </View>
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

const styles = StyleSheet.create({
  toggleWrap: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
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
    color: colors.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
  swipeActionsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  swipePay: {
    backgroundColor: colors.income,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderRadius: radius.lg,
    gap: 4,
  },
  swipePayText: { color: colors.inkOnPrimary, fontSize: font.sm, fontWeight: '600' },
  swipeDelete: {
    backgroundColor: colors.expense,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderRadius: radius.lg,
    gap: 4,
  },
  swipeDeleteText: { color: colors.inkOnDanger, fontSize: font.sm, fontWeight: '600' },
  swipeUndo: {
    backgroundColor: colors.expense,
    justifyContent: 'center',
    alignItems: 'center',
    width: 88,
    borderRadius: radius.lg,
    gap: 4,
  },
  swipeUndoText: { color: colors.inkOnDanger, fontSize: font.sm, fontWeight: '600' },
});
