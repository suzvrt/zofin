import { StyleSheet } from 'react-native';

import { colors, font, radius, spacing } from '@/constants/theme';

export const formStyles = StyleSheet.create({
  fieldGroup: {
    gap: spacing.xs,
  },
  label: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '500',
  },
  input: {
    backgroundColor: colors.card,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontSize: font.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputMultiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: `${colors.expense}99`,
  },
  errorText: {
    color: colors.expense,
    fontSize: font.sm,
    lineHeight: 18,
  },
  hintText: {
    color: colors.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
  },
  selectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    minHeight: 48,
  },
  selectTriggerError: {
    borderColor: `${colors.expense}99`,
  },
  selectValue: {
    flex: 1,
    color: colors.text,
    fontSize: font.lg,
  },
  selectPlaceholder: {
    flex: 1,
    color: colors.textSubtle,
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
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datePickerBtnError: {
    borderColor: `${colors.expense}99`,
  },
  iosPickerWrap: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  iosPickerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  iosPickerDone: {
    color: colors.primary,
    fontSize: font.md,
    fontWeight: '600',
  },
});
