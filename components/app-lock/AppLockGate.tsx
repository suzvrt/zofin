import React, { useCallback, useEffect, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { AppLockPinPad } from '@/components/app-lock/AppLockPinPad';
import { Button } from '@/components/Button';
import { APP_LOCK_TITLE } from '@/constants/branding';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { PIN_LENGTH } from '@/services/app-lock/constants';
import { useAppLock } from '@/hooks/useAppLock';

function formatLockoutSeconds(ms: number): number {
  return Math.ceil(ms / 1000);
}

export function AppLockGate() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const {
    phase,
    biometricsAvailable,
    unlockWithBiometrics,
    unlockWithPin,
  } = useAppLock();

  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [lockoutMs, setLockoutMs] = useState(0);
  const [bioLoading, setBioLoading] = useState(false);

  const visible = phase === 'locked' || phase === 'privacy_shield';
  const showFullUi = phase === 'locked';

  useEffect(() => {
    if (!visible) {
      setPin('');
      setPinError(null);
      setLockoutMs(0);
    }
  }, [visible]);

  useEffect(() => {
    if (phase !== 'locked') return;

    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [phase]);

  useEffect(() => {
    if (lockoutMs <= 0) return;
    const id = setInterval(() => {
      setLockoutMs((ms) => {
        const next = ms - 1000;
        return next <= 0 ? 0 : next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [lockoutMs]);

  const handleBiometric = useCallback(async () => {
    if (bioLoading || lockoutMs > 0) return;
    setBioLoading(true);
    setPinError(null);
    try {
      const ok = await unlockWithBiometrics();
      if (!ok) {
        setPinError('Biometria não confirmada. Use o PIN.');
      }
    } finally {
      setBioLoading(false);
    }
  }, [bioLoading, lockoutMs, unlockWithBiometrics]);

  const submitPin = useCallback(
    async (value: string) => {
      if (lockoutMs > 0) return;

      const result = await unlockWithPin(value);
      if (result.ok) {
        setPin('');
        setPinError(null);
        return;
      }

      setPin('');

      if (result.lockoutRemainingMs > 0) {
        setLockoutMs(result.lockoutRemainingMs);
        setPinError(
          `Muitas tentativas. Aguarde ${formatLockoutSeconds(result.lockoutRemainingMs)}s.`
        );
        return;
      }

      if (result.attemptsRemaining != null && result.attemptsRemaining > 0) {
        setPinError(
          `PIN incorreto. ${result.attemptsRemaining} tentativa(s) restante(s).`
        );
      } else {
        setPinError('PIN incorreto.');
      }
    },
    [lockoutMs, unlockWithPin]
  );

  useEffect(() => {
    if (pin.length === PIN_LENGTH) {
      void submitPin(pin);
    }
  }, [pin, submitPin]);

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent={false}
      statusBarTranslucent
      onRequestClose={() => {
        /* bloqueia fechar pelo botão voltar sem desbloquear */
      }}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {showFullUi ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <MaterialIcons name="lock-outline" size={48} color={colors.primary} />
            <Text style={styles.title}>{APP_LOCK_TITLE}</Text>
            <Text style={styles.subtitle}>
              Use biometria ou PIN para ver seus dados.
            </Text>

            {biometricsAvailable ? (
              <Button
                label="Desbloquear com biometria"
                onPress={() => void handleBiometric()}
                loading={bioLoading}
                disabled={lockoutMs > 0}
                style={styles.bioButton}
              />
            ) : null}

            <AppLockPinPad
              pin={pin}
              onPinChange={setPin}
              disabled={lockoutMs > 0 || bioLoading}
              autoFocus={!biometricsAvailable || lockoutMs > 0}
              errorMessage={
                lockoutMs > 0
                  ? `Aguarde ${formatLockoutSeconds(lockoutMs)}s para tentar novamente.`
                  : pinError
              }
            />
          </ScrollView>
        ) : null}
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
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
    marginBottom: spacing.sm,
  },
  bioButton: {
    alignSelf: 'stretch',
    maxWidth: 320,
  },
});
}

