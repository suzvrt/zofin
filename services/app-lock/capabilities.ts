import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

export function isAppLockPlatformSupported(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export async function getBiometricCapabilities(): Promise<{
  hasHardware: boolean;
  isEnrolled: boolean;
  canUseBiometrics: boolean;
}> {
  if (!isAppLockPlatformSupported()) {
    return { hasHardware: false, isEnrolled: false, canUseBiometrics: false };
  }

  const [hasHardware, isEnrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);

  return {
    hasHardware,
    isEnrolled,
    canUseBiometrics: hasHardware && isEnrolled,
  };
}
