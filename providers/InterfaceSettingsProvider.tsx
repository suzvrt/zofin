import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import {
  getGlassUiEnabled,
  setGlassUiEnabled as persistGlassUi,
} from '@/services/interface-settings';

type InterfaceSettingsContextValue = {
  glassEnabled: boolean;
  setGlassEnabled: (enabled: boolean) => void;
  reloadFromDatabase: () => void;
};

const InterfaceSettingsContext =
  createContext<InterfaceSettingsContextValue | null>(null);

export function InterfaceSettingsProvider({ children }: { children: React.ReactNode }) {
  const [glassEnabled, setGlassEnabledState] = useState(getGlassUiEnabled);

  const setGlassEnabled = useCallback((enabled: boolean) => {
    persistGlassUi(enabled);
    setGlassEnabledState(enabled);
  }, []);

  const reloadFromDatabase = useCallback(() => {
    setGlassEnabledState(getGlassUiEnabled());
  }, []);

  const value = useMemo(
    () => ({ glassEnabled, setGlassEnabled, reloadFromDatabase }),
    [glassEnabled, setGlassEnabled, reloadFromDatabase]
  );

  return (
    <InterfaceSettingsContext.Provider value={value}>
      {children}
    </InterfaceSettingsContext.Provider>
  );
}

export function useGlassUi(): InterfaceSettingsContextValue {
  const ctx = useContext(InterfaceSettingsContext);
  if (!ctx) {
    throw new Error('useGlassUi must be used within InterfaceSettingsProvider');
  }
  return ctx;
}
