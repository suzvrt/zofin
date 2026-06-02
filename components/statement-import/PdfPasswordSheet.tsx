import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppBottomSheet } from '@/components/AppBottomSheet';
import { Button } from '@/components/Button';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

type Props = {
  visible: boolean;
  password: string;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
};

export function PdfPasswordSheet({
  visible,
  password,
  onPasswordChange,
  onSubmit,
  onClose,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <AppBottomSheet visible={visible} onClose={onClose}>
      <View style={styles.sheetContent}>
        <Text style={styles.sheetTitle}>Senha do PDF</Text>
        <Text style={styles.sheetHint}>
          A senha não é salva no aparelho. Use a mesma senha do app ou PDF da fatura
          Itaú.
        </Text>
        <FormField label="Senha">
          <FormInput
            value={password}
            onChangeText={onPasswordChange}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Senha do PDF"
          />
        </FormField>
        <View style={styles.sheetActions}>
          <Button
            label="Importar"
            onPress={onSubmit}
            disabled={!password.trim()}
          />
          <Button label="Cancelar" onPress={onClose} variant="ghost" />
        </View>
      </View>
    </AppBottomSheet>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  sheetContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  sheetTitle: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
  },
  sheetHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 20,
  },
  sheetActions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
}

