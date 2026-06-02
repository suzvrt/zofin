import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { isValidPinFormat } from '@/services/app-lock/pin';

type Step = 'pin' | 'confirm';

type Props = {
  visible: boolean;
  onClose: () => void;
  onComplete: (pin: string) => Promise<{ ok: boolean; error?: string }>;
};

export function AppLockSetupModal({visible, onClose, onComplete }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const [step, setStep] = useState<Step>('pin');
  const [firstPin, setFirstPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);

  const reset = useCallback(() => {
    setStep('pin');
    setFirstPin('');
    setConfirmPin('');
    setError(null);
    setLoading(false);
    submittingRef.current = false;
  }, []);

  useEffect(() => {
    if (!visible) reset();
  }, [visible, reset]);

  const activePin = step === 'pin' ? firstPin : confirmPin;
  const setActivePin = step === 'pin' ? setFirstPin : setConfirmPin;

  useEffect(() => {
    if (!visible || loading || submittingRef.current) return;

    if (activePin.length < PIN_LENGTH) return;

    if (step === 'pin') {
      if (!isValidPinFormat(activePin)) {
        setError(`Use ${PIN_LENGTH} dígitos numéricos.`);
        setFirstPin('');
        return;
      }
      setError(null);
      setStep('confirm');
      return;
    }

    if (activePin !== firstPin) {
      setError('Os PINs não coincidem. Tente novamente.');
      setFirstPin('');
      setConfirmPin('');
      setStep('pin');
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setError(null);
    void (async () => {
      const result = await onComplete(activePin);
      setLoading(false);
      submittingRef.current = false;
      if (result.ok) {
        onClose();
        return;
      }
      setError(result.error ?? 'Não foi possível ativar o bloqueio.');
      setFirstPin('');
      setConfirmPin('');
      setStep('pin');
    })();
  }, [activePin, firstPin, loading, onClose, onComplete, step, visible]);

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
          <Text style={styles.title}>
            {step === 'pin' ? 'Criar PIN' : 'Confirmar PIN'}
          </Text>
          <Text style={styles.subtitle}>
            {step === 'pin'
              ? 'Escolha um PIN de 6 dígitos. Você usará se a biometria falhar.'
              : 'Digite o mesmo PIN novamente.'}
          </Text>

          <AppLockPinPad
            key={step}
            pin={activePin}
            onPinChange={setActivePin}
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

