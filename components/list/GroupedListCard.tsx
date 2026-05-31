import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { groupedListStyles } from '@/components/list/grouped-list-styles';
import { SurfaceCard } from '@/components/SurfaceCard';
import type { GlassVariant } from '@/constants/glass';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: GlassVariant;
};

export function GroupedListCard({ children, style, variant = 'base' }: Props) {
  return (
    <SurfaceCard variant={variant} style={[groupedListStyles.listCard, style]}>
      {children}
    </SurfaceCard>
  );
}
