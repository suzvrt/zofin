import { StyleSheet } from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';

export const LEADING_ICON_SIZE = 18;
export const TRAILING_ICON_SIZE = 18;
export const MENU_LEADING_ICON_SIZE = 22;

export function createGroupedListStyles(colors: ThemeColors) {
  return StyleSheet.create({
    listCard: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      overflow: 'hidden',
    },
    itemWrap: {
      paddingVertical: spacing.xs,
    },
    itemBorder: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.xs + 2,
    },
    leadingSlot: {
      width: LEADING_ICON_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
    },
    trailingSlot: {
      width: TRAILING_ICON_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
    },
    info: { flex: 1, gap: 2, minWidth: 0 },
    title: { color: colors.text, fontSize: font.md, fontWeight: '500' },
    meta: { color: colors.textMuted, fontSize: font.sm },
    subtitle: { color: colors.textSubtle, fontSize: font.sm },
    amount: { color: colors.text, fontSize: font.md, fontWeight: '600' },
    amountRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    sectionBlock: {
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 0,
    },
    sectionTitle: {
      color: colors.textMuted,
      fontSize: font.sm,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    sectionCount: {
      color: colors.textSubtle,
      fontSize: font.sm,
    },
    sectionTitleOnly: {
      marginTop: spacing.xs,
    },
    swipeForeground: {
      backgroundColor: colors.card,
      width: '100%',
      alignSelf: 'stretch',
    },
    pressed: { opacity: 0.85 },
    menuItemWrap: {
      paddingVertical: spacing.sm,
    },
    menuRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    menuLeadingTile: {
      width: 40,
      height: 40,
      borderRadius: 10,
      backgroundColor: colors.primaryMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    menuTitle: {
      color: colors.text,
      fontSize: font.md,
      fontWeight: '600',
    },
    menuSubtitle: {
      color: colors.textSubtle,
      fontSize: font.sm,
      lineHeight: 18,
      height: 18,
    },
  });
}

export type GroupedListStyles = ReturnType<typeof createGroupedListStyles>;

/** @deprecated Use useGroupedListStyles() */
import { colors as defaultColors } from '@/constants/theme';
export const groupedListStyles = createGroupedListStyles(defaultColors);
