import React from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';

import { glassCardLayout, glassShadow, type GlassVariant } from '@/constants/glass';
import { useAppTheme } from '@/providers/AppThemeProvider';

type Props = ViewProps & {
  children: React.ReactNode;
  variant?: GlassVariant;
  /** iOS only; Android always uses the opaque fallback. */
  blur?: boolean;
};

export function GlassCard({
  children,
  variant = 'base',
  blur = true,
  style,
  ...rest
}: Props) {
  const { theme, resolvedScheme } = useAppTheme();
  const tokens = theme.glass[variant];
  const blurTint = resolvedScheme === 'light' ? 'light' : 'dark';

  const inner = (
    <>
      <View
        style={[styles.shimmer, { backgroundColor: tokens.shimmer }]}
        pointerEvents="none"
      />
      {children}
    </>
  );

  const cardStyle = [
    styles.card,
    glassShadow,
    { borderColor: tokens.border },
    style,
  ];

  if (Platform.OS === 'ios' && blur) {
    return (
      <BlurView
        intensity={tokens.iosBlurIntensity}
        tint={blurTint}
        style={cardStyle}
        {...rest}
      >
        {inner}
      </BlurView>
    );
  }

  return (
    <View
      style={[cardStyle, { backgroundColor: tokens.androidBackground }]}
      {...rest}
    >
      {inner}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: glassCardLayout.borderRadius,
    borderWidth: glassCardLayout.borderWidth,
    padding: glassCardLayout.padding,
    overflow: 'hidden',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    left: '10%',
    right: '10%',
    height: StyleSheet.hairlineWidth,
    maxHeight: 1,
    borderRadius: 1,
  },
});
