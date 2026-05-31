import * as LocalAuthentication from 'expo-local-authentication';

import { APP_UNLOCK_PROMPT } from '@/constants/branding';
import { isAppLockPlatformSupported } from './capabilities';

export type BiometricAuthResult =
  | { success: true }
  | { success: false; error: LocalAuthentication.LocalAuthenticationError | 'unavailable' };

export async function authenticateBiometricStrict(): Promise<BiometricAuthResult> {
  if (!isAppLockPlatformSupported()) {
    return { success: false, error: 'unavailable' };
  }

  const enrolled = await LocalAuthentication.isEnrolledAsync();
  if (!enrolled) {
    return { success: false, error: 'not_enrolled' };
  }

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: APP_UNLOCK_PROMPT,
    promptSubtitle: 'Use biometria para continuar',
    disableDeviceFallback: true,
    biometricsSecurityLevel: 'strong',
    cancelLabel: 'Cancelar',
    fallbackLabel: '',
  });

  if (result.success) {
    return { success: true };
  }

  return { success: false, error: result.error ?? 'unknown' };
}
