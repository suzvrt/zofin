import React, { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { OnboardingPagerDots } from '@/components/onboarding/OnboardingPagerDots';
import { OnboardingSlide } from '@/components/onboarding/OnboardingSlide';
import {
  ONBOARDING_SLIDES,
  type OnboardingSlideData,
} from '@/components/onboarding/onboarding-slides';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useThemedStyles } from '@/utils/themed-styles';
import { haptic } from '@/utils/haptics';

type Props = {
  onFinish: () => void;
};

export function OnboardingScreen({ onFinish }: Props) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<OnboardingSlideData>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const isLastSlide = activeIndex === ONBOARDING_SLIDES.length - 1;

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const index = Math.round(event.nativeEvent.contentOffset.x / width);
      setActiveIndex(index);
    },
    [width]
  );

  const goToNext = useCallback(() => {
    if (isLastSlide) {
      haptic.medium();
      onFinish();
      return;
    }

    haptic.light();
    const nextIndex = activeIndex + 1;
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    setActiveIndex(nextIndex);
  }, [activeIndex, isLastSlide, onFinish]);

  const handleSkip = useCallback(() => {
    haptic.light();
    onFinish();
  }, [onFinish]);

  const renderItem = useCallback(
    ({ item }: { item: OnboardingSlideData }) => (
      <OnboardingSlide slide={item} />
    ),
    []
  );

  const keyExtractor = useCallback((item: OnboardingSlideData) => item.id, []);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable
          onPress={handleSkip}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Pular introdução"
        >
          <Text style={styles.skipLabel}>Pular</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={ONBOARDING_SLIDES}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        onScrollToIndexFailed={(info) => {
          listRef.current?.scrollToOffset({
            offset: info.index * width,
            animated: true,
          });
        }}
        style={styles.list}
      />

      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + spacing.lg },
        ]}
      >
        <OnboardingPagerDots
          count={ONBOARDING_SLIDES.length}
          activeIndex={activeIndex}
        />
        <Button
          label={isLastSlide ? 'Começar' : 'Próximo'}
          onPress={goToNext}
          style={styles.primaryButton}
        />
      </View>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: c.background,
    },
    header: {
      alignItems: 'flex-end',
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.sm,
    },
    skipLabel: {
      color: c.textMuted,
      fontSize: font.md,
      fontWeight: '600',
    },
    list: {
      flex: 1,
    },
    footer: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      gap: spacing.lg,
    },
    primaryButton: {
      alignSelf: 'stretch',
    },
  });
}
