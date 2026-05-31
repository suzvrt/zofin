import React, { memo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, font, spacing } from '@/constants/theme';
import { usePressAnimation } from '@/hooks/usePressAnimation';

type Props = {
  batchSize: number;
  onPress: () => void;
  label?: string;
};

export const LoadMoreRow = memo(function LoadMoreRow({
  batchSize,
  onPress,
  label = 'Mostrar mais',
}: Props) {
  const { animatedStyle, onPressIn, onPressOut } = usePressAnimation();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${batchSize} itens`}
    >
      <Animated.View entering={FadeIn.duration(220)}>
        <Animated.View style={[styles.loadMore, animatedStyle]}>
          <Text style={styles.loadMoreText}>{label}</Text>
          <MaterialIcons name="expand-more" size={20} color={colors.primary} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  loadMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.lg,
    marginTop: spacing.xs,
  },
  loadMoreText: {
    color: colors.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
});
