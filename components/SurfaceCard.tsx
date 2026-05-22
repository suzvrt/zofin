import React from 'react';
import { View, type ViewProps } from 'react-native';

import { Card } from '@/components/Card';
import { GlassCard } from '@/components/GlassCard';
import type { GlassVariant } from '@/constants/glass';
import { useGlassUi } from '@/providers/InterfaceSettingsProvider';

type Props = ViewProps & {
  children: React.ReactNode;
  variant?: GlassVariant;
  /** iOS only; Android uses the opaque fallback. */
  blur?: boolean;
};

/** Card that becomes glass when the user enables it in settings. */
export function SurfaceCard({
  children,
  variant = 'base',
  blur = true,
  style,
  ...rest
}: Props) {
  const { glassEnabled } = useGlassUi();

  if (glassEnabled) {
    return (
      <GlassCard variant={variant} blur={blur} style={style} {...rest}>
        {children}
      </GlassCard>
    );
  }

  return (
    <Card style={style} {...rest}>
      {children}
    </Card>
  );
}
