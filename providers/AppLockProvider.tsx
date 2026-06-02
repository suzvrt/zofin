import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { markAppReady } from '@/services/app-bootstrap';
import {
  authenticateBiometricStrict,
  clearPinStorage,
  getAppLockEnabled,
  getBiometricCapabilities,
  hasPinConfigured,
  isAppLockPlatformSupported,
  resetPinAttemptSession,
  setAppLockEnabled,
  setupPin,
  verifyPin,
  SUSPEND_FAILSAFE_MS,
  type LockPhase,
} from '@/services/app-lock';

export type AppLockContextValue = {
  phase: LockPhase;
  lockEnabled: boolean;
  biometricsAvailable: boolean;
  isPlatformSupported: boolean;
  unlockWithBiometrics: () => Promise<boolean>;
  unlockWithPin: (pin: string) => Promise<{
    ok: boolean;
    lockoutRemainingMs: number;
    attemptsRemaining?: number;
  }>;
  enableLock: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  disableLock: (pin: string) => Promise<boolean>;
  runSuspended: <T>(fn: () => Promise<T>) => Promise<T>;
  /** Mantém o app desbloqueado até chamar o retorno (fluxos com seletor de arquivo / PDF). */
  pushLockSuspend: () => () => void;
  refreshLockState: () => void;
  reconcileAfterBackup: () => Promise<boolean>;
};

export const AppLockContext = createContext<AppLockContextValue | null>(null);

function resolveInitialPhase(): LockPhase {
  if (!isAppLockPlatformSupported()) return 'disabled';
  if (!getAppLockEnabled()) return 'disabled';
  return 'locked';
}

export function AppLockProvider({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<LockPhase>(resolveInitialPhase);
  const [lockEnabled, setLockEnabled] = useState(() =>
    isAppLockPlatformSupported() && getAppLockEnabled()
  );
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const wentToBackgroundRef = useRef(false);
  const suspendDepthRef = useRef(0);
  const authInFlightRef = useRef(false);

  const tryUnlockBiometric = useCallback(async (): Promise<boolean> => {
    if (authInFlightRef.current) return false;
    if (phaseRef.current !== 'locked') return false;
    if (!getAppLockEnabled()) return false;
    if (!biometricsAvailable) return false;

    authInFlightRef.current = true;
    try {
      const result = await authenticateBiometricStrict();
      if (result.success) {
        resetPinAttemptSession();
        wentToBackgroundRef.current = false;
        setPhase('unlocked');
        return true;
      }
      return false;
    } finally {
      authInFlightRef.current = false;
    }
  }, [biometricsAvailable]);

  const reconcileAfterBackup = useCallback(async (): Promise<boolean> => {
    if (!getAppLockEnabled()) return false;

    const pinOk = await hasPinConfigured();
    if (pinOk) return false;

    setAppLockEnabled(false);
    setLockEnabled(false);
    setPhase('disabled');
    return true;
  }, []);

  const refreshLockState = useCallback(() => {
    const enabled = isAppLockPlatformSupported() && getAppLockEnabled();
    setLockEnabled(enabled);
    if (!enabled) {
      setPhase('disabled');
      return;
    }
    if (phaseRef.current === 'disabled') {
      setPhase('locked');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      if (!isAppLockPlatformSupported()) {
        if (getAppLockEnabled()) setAppLockEnabled(false);
        if (!cancelled) {
          setLockEnabled(false);
          setPhase('disabled');
          setBiometricsAvailable(false);
        }
      } else {
        const caps = await getBiometricCapabilities();
        if (!cancelled) setBiometricsAvailable(caps.canUseBiometrics);

        const enabled = getAppLockEnabled();
        if (!cancelled) setLockEnabled(enabled);

        if (!enabled) {
          if (!cancelled) setPhase('disabled');
        } else {
          const pinOk = await hasPinConfigured();
          if (!pinOk) {
            setAppLockEnabled(false);
            if (!cancelled) {
              setLockEnabled(false);
              setPhase('disabled');
            }
          } else if (!cancelled) {
            setPhase('locked');
            await tryUnlockBiometric();
          }
        }
      }

      if (!cancelled) setBootstrapped(true);

      // Estado de bloqueio resolvido: libera a splash animada para sair.
      markAppReady();
    })();

    return () => {
      cancelled = true;
    };
  }, [tryUnlockBiometric]);

  useEffect(() => {
    if (!bootstrapped || !lockEnabled) return;

    const subscription = AppState.addEventListener('change', (next) => {
      const prev = appStateRef.current;
      appStateRef.current = next;

      if (phaseRef.current === 'disabled') return;

      if (next === 'inactive' && prev === 'active') {
        if (suspendDepthRef.current > 0) return;
        setPhase((p) => (p === 'unlocked' ? 'privacy_shield' : p));
        return;
      }

      if (
        next === 'background' &&
        (prev === 'active' || prev === 'inactive')
      ) {
        wentToBackgroundRef.current = true;
        if (suspendDepthRef.current > 0) return;
        setPhase('locked');
        return;
      }

      if (next === 'active' && (prev === 'inactive' || prev === 'background')) {
        if (suspendDepthRef.current > 0) {
          setPhase('unlocked');
          wentToBackgroundRef.current = false;
          return;
        }

        wentToBackgroundRef.current = false;
        setPhase('locked');
        void tryUnlockBiometric();
      }
    });

    return () => subscription.remove();
  }, [bootstrapped, lockEnabled, tryUnlockBiometric]);

  const unlockWithBiometrics = useCallback(async () => {
    return tryUnlockBiometric(false);
  }, [tryUnlockBiometric]);

  const unlockWithPin = useCallback(async (pin: string) => {
    const result = await verifyPin(pin);
    if (result.ok) {
      wentToBackgroundRef.current = false;
      setPhase('unlocked');
      return { ok: true, lockoutRemainingMs: 0 };
    }
    return {
      ok: false,
      lockoutRemainingMs: result.lockoutRemainingMs,
      attemptsRemaining: result.attemptsRemaining,
    };
  }, []);

  const enableLock = useCallback(async (pin: string) => {
    if (!isAppLockPlatformSupported()) {
      return { ok: false, error: 'Bloqueio não disponível nesta plataforma.' };
    }

    try {
      await setupPin(pin);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Não foi possível salvar o PIN.';
      return { ok: false, error: message };
    }

    const caps = await getBiometricCapabilities();
    setBiometricsAvailable(caps.canUseBiometrics);

    if (caps.canUseBiometrics) {
      const bio = await authenticateBiometricStrict();
      if (!bio.success) {
        await clearPinStorage();
        return {
          ok: false,
          error: 'Confirme com biometria para ativar o bloqueio.',
        };
      }
    }

    setAppLockEnabled(true);
    setLockEnabled(true);
    resetPinAttemptSession();
    wentToBackgroundRef.current = false;
    setPhase('unlocked');
    return { ok: true };
  }, []);

  const disableLock = useCallback(async (pin: string) => {
    const result = await verifyPin(pin);
    if (!result.ok) return false;

    await clearPinStorage();
    setAppLockEnabled(false);
    setLockEnabled(false);
    resetPinAttemptSession();
    wentToBackgroundRef.current = false;
    setPhase('disabled');
    return true;
  }, []);

  const runSuspended = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    suspendDepthRef.current += 1;
    const timeout = setTimeout(() => {
      suspendDepthRef.current = Math.max(0, suspendDepthRef.current - 1);
    }, SUSPEND_FAILSAFE_MS);

    try {
      return await fn();
    } finally {
      clearTimeout(timeout);
      suspendDepthRef.current = Math.max(0, suspendDepthRef.current - 1);
    }
  }, []);

  const pushLockSuspend = useCallback(() => {
    suspendDepthRef.current += 1;
    return () => {
      suspendDepthRef.current = Math.max(0, suspendDepthRef.current - 1);
    };
  }, []);

  const value = useMemo(
    () => ({
      phase,
      lockEnabled,
      biometricsAvailable,
      isPlatformSupported: isAppLockPlatformSupported(),
      unlockWithBiometrics,
      unlockWithPin,
      enableLock,
      disableLock,
      runSuspended,
      pushLockSuspend,
      refreshLockState,
      reconcileAfterBackup,
    }),
    [
      phase,
      lockEnabled,
      biometricsAvailable,
      unlockWithBiometrics,
      unlockWithPin,
      enableLock,
      disableLock,
      runSuspended,
      pushLockSuspend,
      refreshLockState,
      reconcileAfterBackup,
    ]
  );

  return (
    <AppLockContext.Provider value={value}>{children}</AppLockContext.Provider>
  );
}
