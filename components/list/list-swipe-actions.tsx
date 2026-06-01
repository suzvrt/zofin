import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, font, radius, spacing } from '@/constants/theme';

type ActionProps = {
  onPress: () => void;
  label?: string;
};

export function ListSwipeActionsRow({ children }: { children: React.ReactNode }) {
  return <View style={styles.actionsRow}>{children}</View>;
}

export function ListSwipeDeleteAction({ onPress, label = 'Excluir' }: ActionProps) {
  return (
    <Pressable style={styles.delete} onPress={onPress}>
      <MaterialIcons name="delete-outline" size={20} color={colors.inkOnDanger} />
      <Text style={styles.deleteText}>{label}</Text>
    </Pressable>
  );
}

export function ListSwipePayAction({ onPress, label = 'Pagar' }: ActionProps) {
  return (
    <Pressable style={styles.pay} onPress={onPress}>
      <MaterialIcons name="check" size={20} color={colors.inkOnPrimary} />
      <Text style={styles.payText}>{label}</Text>
    </Pressable>
  );
}

export function ListSwipePrimaryAction({
  onPress,
  label,
  icon,
}: ActionProps & { icon: React.ComponentProps<typeof MaterialIcons>['name'] }) {
  return (
    <Pressable style={styles.primary} onPress={onPress}>
      <MaterialIcons name={icon} size={20} color={colors.inkOnPrimary} />
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

export function ListSwipeUndoAction({ onPress, label = 'Desfazer' }: ActionProps) {
  return (
    <Pressable style={styles.undo} onPress={onPress}>
      <MaterialIcons name="undo" size={22} color={colors.inkOnDanger} />
      <Text style={styles.undoText}>{label}</Text>
    </Pressable>
  );
}

const actionBase = {
  justifyContent: 'center' as const,
  alignItems: 'center' as const,
  borderRadius: radius.lg,
  gap: 4,
  height: '100%' as const,
};

const styles = StyleSheet.create({
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    height: '100%',
    alignItems: 'stretch',
  },
  delete: {
    ...actionBase,
    width: 80,
    backgroundColor: colors.expense,
  },
  deleteText: { color: colors.inkOnDanger, fontSize: font.sm, fontWeight: '600' },
  pay: {
    ...actionBase,
    width: 80,
    backgroundColor: colors.income,
  },
  payText: { color: colors.inkOnPrimary, fontSize: font.sm, fontWeight: '600' },
  primary: {
    ...actionBase,
    width: 80,
    backgroundColor: colors.primary,
  },
  primaryText: { color: colors.inkOnPrimary, fontSize: font.sm, fontWeight: '600' },
  undo: {
    ...actionBase,
    width: 88,
    backgroundColor: colors.expense,
  },
  undoText: { color: colors.inkOnDanger, fontSize: font.sm, fontWeight: '600' },
});
