import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import {
  MAX_PIN_ATTEMPTS,
  PIN_LENGTH,
  PIN_LOCKOUT_MS,
  SECURE_LOCKOUT_UNTIL,
  SECURE_PIN_HASH,
  SECURE_PIN_SALT,
} from './constants';

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

function randomSalt(): string {
  const bytes = Crypto.getRandomBytes(16);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPin(pin: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${pin}`
  );
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

export async function hasPinConfigured(): Promise<boolean> {
  const hash = await SecureStore.getItemAsync(SECURE_PIN_HASH, SECURE_OPTIONS);
  return hash != null && hash.length > 0;
}

export async function setupPin(pin: string): Promise<void> {
  if (!isValidPinFormat(pin)) {
    throw new Error(`O PIN deve ter ${PIN_LENGTH} dígitos.`);
  }

  const salt = randomSalt();
  const hash = await hashPin(pin, salt);

  await SecureStore.setItemAsync(SECURE_PIN_HASH, hash, SECURE_OPTIONS);
  await SecureStore.setItemAsync(SECURE_PIN_SALT, salt, SECURE_OPTIONS);
  await SecureStore.deleteItemAsync(SECURE_LOCKOUT_UNTIL, SECURE_OPTIONS);
}

export async function clearPinStorage(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(SECURE_PIN_HASH, SECURE_OPTIONS),
    SecureStore.deleteItemAsync(SECURE_PIN_SALT, SECURE_OPTIONS),
    SecureStore.deleteItemAsync(SECURE_LOCKOUT_UNTIL, SECURE_OPTIONS),
  ]);
}

export async function getLockoutRemainingMs(): Promise<number> {
  const raw = await SecureStore.getItemAsync(SECURE_LOCKOUT_UNTIL, SECURE_OPTIONS);
  if (!raw) return 0;
  const until = Number.parseInt(raw, 10);
  if (Number.isNaN(until)) return 0;
  return Math.max(0, until - Date.now());
}

async function setLockout(): Promise<void> {
  const until = Date.now() + PIN_LOCKOUT_MS;
  await SecureStore.setItemAsync(SECURE_LOCKOUT_UNTIL, String(until), SECURE_OPTIONS);
}

let failedAttemptsInSession = 0;

export function resetPinAttemptSession(): void {
  failedAttemptsInSession = 0;
}

export async function verifyPin(pin: string): Promise<{
  ok: boolean;
  lockoutRemainingMs: number;
  attemptsRemaining?: number;
}> {
  const lockoutRemainingMs = await getLockoutRemainingMs();
  if (lockoutRemainingMs > 0) {
    return { ok: false, lockoutRemainingMs };
  }

  if (!isValidPinFormat(pin)) {
    return { ok: false, lockoutRemainingMs: 0, attemptsRemaining: 0 };
  }

  const [storedHash, salt] = await Promise.all([
    SecureStore.getItemAsync(SECURE_PIN_HASH, SECURE_OPTIONS),
    SecureStore.getItemAsync(SECURE_PIN_SALT, SECURE_OPTIONS),
  ]);

  if (!storedHash || !salt) {
    return { ok: false, lockoutRemainingMs: 0, attemptsRemaining: 0 };
  }

  const hash = await hashPin(pin, salt);
  if (hash === storedHash) {
    failedAttemptsInSession = 0;
    await SecureStore.deleteItemAsync(SECURE_LOCKOUT_UNTIL, SECURE_OPTIONS);
    return { ok: true, lockoutRemainingMs: 0 };
  }

  failedAttemptsInSession += 1;
  const attemptsRemaining = Math.max(0, MAX_PIN_ATTEMPTS - failedAttemptsInSession);

  if (failedAttemptsInSession >= MAX_PIN_ATTEMPTS) {
    failedAttemptsInSession = 0;
    await setLockout();
    const remaining = await getLockoutRemainingMs();
    return { ok: false, lockoutRemainingMs: remaining, attemptsRemaining: 0 };
  }

  return { ok: false, lockoutRemainingMs: 0, attemptsRemaining };
}
