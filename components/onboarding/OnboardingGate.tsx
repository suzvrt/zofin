import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Modal } from 'react-native';

import { OnboardingScreen } from '@/components/onboarding/OnboardingScreen';
import { useAppLock } from '@/hooks/useAppLock';
import {
  isOnboardingCompleted,
  markOnboardingCompleted,
} from '@/services/onboarding-settings';

export function OnboardingGate() {
  const { phase } = useAppLock();
  const [dismissed, setDismissed] = useState(() => isOnboardingCompleted());

  const lockBlocking = phase === 'locked' || phase === 'privacy_shield';
  const visible = !dismissed && !lockBlocking;

  const finish = useCallback(() => {
    markOnboardingCompleted();
    setDismissed(true);
  }, []);

  useEffect(() => {
    if (!visible) return;

    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [visible]);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      statusBarTranslucent
      onRequestClose={() => {
        /* bloqueia voltar sem concluir ou pular */
      }}
    >
      <OnboardingScreen onFinish={finish} />
    </Modal>
  );
}
