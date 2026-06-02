import React, { createContext, useContext, useMemo } from 'react';

import {
  createGroupedListStyles,
  type GroupedListStyles,
} from '@/components/list/grouped-list-styles';
import { useTheme } from '@/hooks/useTheme';

const GroupedListStylesContext = createContext<GroupedListStyles | null>(null);

export function GroupedListStylesProvider({ children }: { children: React.ReactNode }) {
  const { colors, themeKey } = useTheme();
  const styles = useMemo(() => createGroupedListStyles(colors), [colors, themeKey]);
  return (
    <GroupedListStylesContext.Provider value={styles}>
      {children}
    </GroupedListStylesContext.Provider>
  );
}

export function useGroupedListStyles(): GroupedListStyles {
  const ctx = useContext(GroupedListStylesContext);
  if (!ctx) {
    throw new Error('useGroupedListStyles must be used within GroupedListStylesProvider');
  }
  return ctx;
}
