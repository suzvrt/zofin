import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

/**
 * Expo Go no Android (SDK 53+) não suporta expo-notifications.
 * Lembretes locais funcionam em development build ou iOS.
 */
export function isLocalNotificationsAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  if (isRunningInExpoGo() && Platform.OS === 'android') return false;
  return true;
}
