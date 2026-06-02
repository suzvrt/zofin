import { StyleSheet } from 'react-native';
import { useMemo } from 'react';

import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

function createFormStyles(c: ThemeColors) {
  return StyleSheet.create({
    fieldGroup: {
      gap: spacing.xs,
    },
    label: {
      color: c.textMuted,
      fontSize: font.sm,
      fontWeight: '500',
    },
    input: {
      backgroundColor: c.card,
      color: c.text,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 4,
      fontSize: font.lg,
      borderWidth: 1,
      borderColor: c.border,
    },
    inputMultiline: {
      minHeight: 88,
      textAlignVertical: 'top',
    },
    inputError: {
      borderColor: `${c.expense}99`,
    },
    errorText: {
      color: c.expense,
      fontSize: font.sm,
      lineHeight: 18,
    },
    hintText: {
      color: c.textSubtle,
      fontSize: font.sm,
      lineHeight: 18,
    },
    selectTrigger: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: c.card,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 4,
      minHeight: 48,
    },
    selectTriggerError: {
      borderColor: `${c.expense}99`,
    },
    selectValue: {
      flex: 1,
      color: c.text,
      fontSize: font.lg,
    },
    selectPlaceholder: {
      flex: 1,
      color: c.textSubtle,
      fontSize: font.lg,
    },
    dateRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    dateInput: {
      flex: 1,
    },
    datePickerBtn: {
      width: 48,
      height: 48,
      borderRadius: radius.md,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    datePickerBtnError: {
      borderColor: `${c.expense}99`,
    },
    iosPickerWrap: {
      backgroundColor: c.card,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
      marginTop: spacing.xs,
    },
    iosPickerActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    iosPickerDone: {
      color: c.primary,
      fontSize: font.md,
      fontWeight: '600',
    },
  });
}

export function useFormStyles() {
  const { colors, themeKey } = useTheme();
  return useMemo(() => createFormStyles(colors), [colors, themeKey]);
}
