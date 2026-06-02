import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';

import { AppLockPinPad } from '@/components/app-lock/AppLockPinPad';
import { Button } from '@/components/Button';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { PIN_LENGTH } from '@/services/app-lock/constants';

type Props = {
  visible: boolean;
  onClose: () => void;
  onConfirm: (pin: string) => Promise<boolean>;
};

export function AppLockDisableModal({visible, onClose, onConfirm }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) {
      setPin('');
      setError(null);
      setLoading(false);
    }
  }, [visible]);

  const submit = useCallback(
    async (value: string) => {
      setLoading(true);
      setError(null);
      const ok = await onConfirm(value);
      setLoading(false);
      if (ok) {
        onClose();
        return;
      }
      setPin('');
      setError('PIN incorreto.');
    },
    [onClose, onConfirm]
  );

  useEffect(() => {
    if (!visible || loading || pin.length < PIN_LENGTH) return;
    void submit(pin);
  }, [pin, loading, submit, visible]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Desativar bloqueio</Text>
          <Text style={styles.subtitle}>Digite seu PIN para confirmar.</Text>

          <AppLockPinPad
            pin={pin}
            onPinChange={setPin}
            disabled={loading}
            errorMessage={error}
            autoFocus
          />

          <Button label="Cancelar" variant="ghost" onPress={onClose} disabled={loading} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingTop: spacing.xl * 2,
    gap: spacing.md,
    justifyContent: 'center',
  },
  title: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: c.textMuted,
    fontSize: font.md,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.md,
  },
});
}

