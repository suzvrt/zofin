import { useContext } from 'react';

import { AppLockContext } from '@/providers/AppLockProvider';

export function useAppLock() {
  const ctx = useContext(AppLockContext);
  if (!ctx) {
    throw new Error('useAppLock deve ser usado dentro de AppLockProvider.');
  }
  return ctx;
}
