import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useFormStyles } from '@/hooks/useFormStyles';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import {
  MAX_CURRENCY_DIGITS,
  centsToDigits,
  digitsToCents,
  formatDigitsAmount,
  normalizeDigitBuffer,
  extractDigits,
} from '@/utils/currency';

export type CurrencyInputProps = Omit<
  TextInputProps,
  'value' | 'onChangeText' | 'keyboardType' | 'defaultValue'
> & {
  /** Valor interno em centavos (inteiro). */
  valueCents: number;
  onChangeCents: (cents: number) => void;
  error?: string;
  /** Estilo do container (borda/fundo). */
  containerStyle?: ViewStyle;
};

const CurrencyInputInner = forwardRef<TextInput, CurrencyInputProps>(
  function CurrencyInputInner(
    {
      valueCents,
      onChangeCents,
      error,
      style,
      containerStyle,
      editable = true,
      onFocus,
      onBlur,
      ...rest
    },
    ref
  ) {
    const formStyles = useFormStyles();
    const { colors } = useTheme();
    const styles = useThemedStyles(createCurrencyInputStyles);
    const inputRef = useRef<TextInput>(null);
    const [digits, setDigits] = useState(() => centsToDigits(valueCents));
    const [focused, setFocused] = useState(false);
    const cursorOpacity = useRef(new Animated.Value(1)).current;

    const setRefs = useCallback(
      (node: TextInput | null) => {
        inputRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );

    useEffect(() => {
      const next = centsToDigits(valueCents);
      setDigits((prev) => (prev === next ? prev : next));
    }, [valueCents]);

    useEffect(() => {
      if (!focused) {
        cursorOpacity.setValue(1);
        return;
      }

      const blink = Animated.loop(
        Animated.sequence([
          Animated.timing(cursorOpacity, {
            toValue: 0,
            duration: 480,
            useNativeDriver: true,
          }),
          Animated.timing(cursorOpacity, {
            toValue: 1,
            duration: 480,
            useNativeDriver: true,
          }),
        ])
      );
      blink.start();
      return () => blink.stop();
    }, [focused, cursorOpacity]);

    const displayAmount = useMemo(() => formatDigitsAmount(digits), [digits]);
    const isEmpty = digits.length === 0;

    const amountStyle = StyleSheet.flatten([
      styles.amountDisplay,
      style,
    ]) as TextStyle | undefined;

    const amountFontSize =
      typeof amountStyle?.fontSize === 'number' ? amountStyle.fontSize : font.lg;

    const handleChangeText = useCallback(
      (text: string) => {
        const onlyDigits = normalizeDigitBuffer(
          extractDigits(text).slice(0, MAX_CURRENCY_DIGITS)
        );
        setDigits(onlyDigits);
        const nextCents = digitsToCents(onlyDigits);
        if (nextCents !== valueCents) {
          onChangeCents(nextCents);
        }
      },
      [onChangeCents, valueCents]
    );

    const focusInput = useCallback(() => {
      if (editable !== false) {
        inputRef.current?.focus();
      }
    }, [editable]);

    const handleFocus = useCallback(
      (e: Parameters<NonNullable<TextInputProps['onFocus']>>[0]) => {
        setFocused(true);
        onFocus?.(e);
      },
      [onFocus]
    );

    const handleBlur = useCallback(
      (e: Parameters<NonNullable<TextInputProps['onBlur']>>[0]) => {
        setFocused(false);
        onBlur?.(e);
      },
      [onBlur]
    );

    return (
      <Pressable
        onPress={focusInput}
        style={[
          styles.container,
          formStyles.input,
          error ? formStyles.inputError : null,
          containerStyle,
          editable === false ? styles.containerDisabled : null,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Valor em reais"
        accessibilityState={{ disabled: editable === false }}
      >
        <Text
          style={[
            styles.prefix,
            { fontSize: amountFontSize },
            isEmpty ? styles.prefixIdle : null,
          ]}
          pointerEvents="none"
        >
          R$
        </Text>

        <View style={styles.amountRow} pointerEvents="none">
          <Text
            style={[
              styles.amountDisplay,
              amountStyle,
              isEmpty ? styles.amountEmpty : null,
            ]}
            numberOfLines={1}
          >
            {displayAmount}
          </Text>
          {focused && editable !== false ? (
            <Animated.View
              style={[
                styles.cursor,
                {
                  opacity: cursorOpacity,
                  height: amountFontSize,
                },
              ]}
            />
          ) : null}
        </View>

        <TextInput
          ref={setRefs}
          value={digits}
          onChangeText={handleChangeText}
          keyboardType="number-pad"
          caretHidden
          maxLength={MAX_CURRENCY_DIGITS}
          editable={editable}
          onFocus={handleFocus}
          onBlur={handleBlur}
          autoComplete="off"
          autoCorrect={false}
          spellCheck={false}
          textContentType="none"
          importantForAutofill="no"
          style={styles.hiddenInput}
          {...rest}
        />
      </Pressable>
    );
  }
);

function arePropsEqual(prev: CurrencyInputProps, next: CurrencyInputProps) {
  return (
    prev.valueCents === next.valueCents &&
    prev.error === next.error &&
    prev.editable === next.editable
  );
}

export const CurrencyInput = memo(CurrencyInputInner, arePropsEqual);

const PREFIX_WIDTH = 36;

function createCurrencyInputStyles(c: ThemeColors) {
  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      position: 'relative',
      overflow: 'hidden',
    },
    containerDisabled: {
      opacity: 0.6,
    },
    prefix: {
      width: PREFIX_WIDTH,
      color: c.text,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
    },
    prefixIdle: {
      color: c.textMuted,
    },
    amountRow: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 2,
    },
    amountDisplay: {
      color: c.text,
      fontSize: font.lg,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
      textAlign: 'right',
    },
    amountEmpty: {
      color: c.textSubtle,
    },
    cursor: {
      width: 2,
      borderRadius: 1,
      backgroundColor: c.primary,
    },
    hiddenInput: {
      ...StyleSheet.absoluteFillObject,
      opacity: 0,
      color: 'transparent',
      fontSize: 1,
    },
  });
}
