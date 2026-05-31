import React, { memo, useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import {
  ROLLING_COUNTER,
  ROLLING_DIGIT_HEIGHT,
  rollingColumnDelay,
  rollingCounterEasing,
  rollingExtraSpins,
} from '@/constants/rolling-counter';
import { font } from '@/constants/theme';
import { buildCounterParts, type CounterPart } from '@/utils/rolling-counter-parts';

/** Deve cobrir `dígito + voltas extras` (até ~29 posições). */
const STRIP_LENGTH = 30;
const MEASURE_CHAR = '8';

/** Mesmo visual do heroValue original (uma única label). */
export const rollingCurrencyLabelStyle: TextStyle = {
  fontSize: font.xxxl,
  fontWeight: '700',
  letterSpacing: -1,
  fontVariant: ['tabular-nums'],
  ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
};

type DigitColumnProps = {
  digit: number;
  fromDigit: number;
  columnIndex: number;
  totalDigits: number;
  color: string;
  digitWidth: number;
  animationKey: number;
  /** Rola a partir do dígito anterior em vez de partir do topo. */
  transitionFromPrevious: boolean;
  durationMs: number;
};

const DigitColumn = memo(function DigitColumn({
  digit,
  fromDigit,
  columnIndex,
  totalDigits,
  color,
  digitWidth,
  animationKey,
  transitionFromPrevious,
  durationMs,
}: DigitColumnProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    const delayMs = rollingColumnDelay(columnIndex);
    cancelAnimation(progress);
    progress.value = 0;
    progress.value = withDelay(
      delayMs,
      withTiming(1, {
        duration: durationMs,
        easing: rollingCounterEasing,
      })
    );
    return () => cancelAnimation(progress);
  }, [animationKey, columnIndex, digit, durationMs, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    if (!transitionFromPrevious) {
      const extra = rollingExtraSpins(columnIndex, totalDigits);
      const totalScroll = digit + extra * 10;
      const distance = totalScroll * ROLLING_DIGIT_HEIGHT;
      return {
        transform: [{ translateY: -distance * progress.value }],
      };
    }

    const fromScroll = fromDigit;
    const extra = Math.min(1, rollingExtraSpins(columnIndex, totalDigits));
    let toScroll = digit + extra * 10;
    if (toScroll <= fromScroll) toScroll += 10;
    const startY = fromScroll * ROLLING_DIGIT_HEIGHT;
    const endY = toScroll * ROLLING_DIGIT_HEIGHT;
    const delta = endY - startY;
    return {
      transform: [{ translateY: -(startY + delta * progress.value) }],
    };
  });

  const digits = useMemo(
    () => Array.from({ length: STRIP_LENGTH }, (_, i) => i % 10),
    []
  );

  const textStyle = useMemo(
    () => [
      rollingCurrencyLabelStyle,
      styles.digitInColumn,
      { color, width: digitWidth, lineHeight: ROLLING_DIGIT_HEIGHT },
    ],
    [color, digitWidth]
  );

  return (
    <View style={[styles.digitCol, { width: digitWidth, height: ROLLING_DIGIT_HEIGHT }]}>
      <Animated.View style={animatedStyle}>
        {digits.map((d, i) => (
          <View key={i} style={styles.digitRow}>
            <Text style={textStyle}>{d}</Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
});

type Props = {
  value: number;
  color: string;
  animationKey: number;
  /** Valor exibido antes da transição — dígitos rolam a partir dele. */
  fromValue?: number;
  /** Duração por coluna (padrão: salário na home). */
  durationMs?: number;
};

export function RollingCurrencyCounter({
  value,
  color,
  animationKey,
  fromValue,
  durationMs = ROLLING_COUNTER.durationMs,
}: Props) {
  const [digitWidth, setDigitWidth] = useState(24);
  const { parts, totalDigitColumns } = useMemo(
    () => buildCounterParts(value, fromValue),
    [value, fromValue]
  );

  const labelStyle = useMemo(
    () => [rollingCurrencyLabelStyle, { color }],
    [color]
  );

  return (
    <View style={styles.row}>
      <Text
        style={[labelStyle, styles.measure]}
        onLayout={(event) => {
          const w = Math.ceil(event.nativeEvent.layout.width);
          if (w > 0 && w !== digitWidth) setDigitWidth(w);
        }}
      >
        {MEASURE_CHAR}
      </Text>
      {parts.map((part, index) => (
        <CounterPartView
          key={partKey(part, index)}
          part={part}
          totalDigitColumns={totalDigitColumns}
          color={color}
          digitWidth={digitWidth}
          labelStyle={labelStyle}
          animationKey={animationKey}
          fromValue={fromValue}
          durationMs={durationMs}
        />
      ))}
    </View>
  );
}

function partKey(part: CounterPart, index: number): string {
  if (part.kind === 'digit') return part.slot.key;
  return `s-${index}-${part.text}`;
}

function CounterPartView({
  part,
  totalDigitColumns,
  color,
  digitWidth,
  labelStyle,
  animationKey,
  fromValue,
  durationMs,
}: {
  part: CounterPart;
  totalDigitColumns: number;
  color: string;
  digitWidth: number;
  labelStyle: (TextStyle | { color: string })[];
  animationKey: number;
  fromValue?: number;
  durationMs: number;
}) {
  if (part.kind === 'static') {
    return (
      <Text style={labelStyle} accessibilityElementsHidden={false}>
        {part.text}
      </Text>
    );
  }

  const transitionFromPrevious = fromValue != null;

  return (
    <DigitColumn
      digit={part.slot.digit}
      fromDigit={part.slot.fromDigit}
      columnIndex={part.slot.columnIndex}
      totalDigits={totalDigitColumns}
      color={color}
      digitWidth={digitWidth}
      animationKey={animationKey}
      transitionFromPrevious={transitionFromPrevious}
      durationMs={durationMs}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
  },
  measure: {
    position: 'absolute',
    opacity: 0,
    pointerEvents: 'none',
  },
  digitCol: {
    overflow: 'hidden',
  },
  digitRow: {
    height: ROLLING_DIGIT_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitInColumn: {
    textAlign: 'center',
    padding: 0,
    margin: 0,
  },
});
