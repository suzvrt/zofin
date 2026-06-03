import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { OnboardingBrandLogo } from '@/components/onboarding/OnboardingBrandLogo';
import type { OnboardingSlideData } from '@/components/onboarding/onboarding-slides';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

type Props = {
  slide: OnboardingSlideData;
};

export function OnboardingSlide({ slide }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { width } = useWindowDimensions();

  return (
    <View style={[styles.page, { width }]}>
      <View style={styles.iconWrap}>
        {slide.visual === 'brand-logo' ? (
          <OnboardingBrandLogo />
        ) : (
          <MaterialIcons
            name={slide.icon ?? 'info-outline'}
            size={56}
            color={colors.primary}
          />
        )}
      </View>
      <Text style={styles.title}>{slide.title}</Text>
      <Text style={styles.body}>{slide.body}</Text>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    page: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.xl,
      gap: spacing.md,
    },
    iconWrap: {
      width: 112,
      height: 112,
      borderRadius: 56,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primaryMuted,
      marginBottom: spacing.sm,
    },
    title: {
      color: c.text,
      fontSize: font.xxl,
      fontWeight: '700',
      textAlign: 'center',
    },
    body: {
      color: c.textMuted,
      fontSize: font.lg,
      lineHeight: 24,
      textAlign: 'center',
      maxWidth: 320,
    },
  });
}
