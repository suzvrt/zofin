import React from 'react';
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';

import { useTheme } from '@/hooks/useTheme';

// Monochrome adaptativo (app.json android.adaptiveIcon.monochromeImage).
const BRAND_LOGO_MONOCHROME = require('../../assets/images/android-icon-monochrome.png');

const LOGO_SIZE = 96;

export function OnboardingBrandLogo() {
  const { colors } = useTheme();

  return (
    <Image
      source={BRAND_LOGO_MONOCHROME}
      style={styles.logo}
      contentFit="contain"
      tintColor={colors.primary}
      accessibilityLabel="Logo zofin"
    />
  );
}

const styles = StyleSheet.create({
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
});
