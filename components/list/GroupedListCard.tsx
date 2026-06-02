import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { SurfaceCard } from '@/components/SurfaceCard';
import { useGroupedListStyles } from '@/providers/GroupedListStylesProvider';
import type { GlassVariant } from '@/constants/glass';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: GlassVariant;
};

export function GroupedListCard({ children, style, variant = 'base' }: Props) {
  const groupedListStyles = useGroupedListStyles();
  return (
    <SurfaceCard variant={variant} style={[groupedListStyles.listCard, style]}>
      {children}
    </SurfaceCard>
  );
}
