import React, { useCallback, useEffect, useRef } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { PIN_LENGTH } from '@/services/app-lock/constants';

type Props = {
  pin: string;
  onPinChange: (pin: string) => void;
  disabled?: boolean;
  errorMessage?: string | null;
  /** Abre o teclado numérico do sistema ao montar. */
  autoFocus?: boolean;
};

function sanitizePin(text: string): string {
  return text.replace(/\D/g, '').slice(0, PIN_LENGTH);
}

const FOCUS_DELAY_MS = Platform.OS === 'android' ? 350 : 120;

export function AppLockPinPad({
  pin,
  onPinChange,
  disabled,
  errorMessage,
  autoFocus = true,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (!autoFocus || disabled) return;
    const id = setTimeout(() => inputRef.current?.focus(), FOCUS_DELAY_MS);
    return () => clearTimeout(id);
  }, [autoFocus, disabled]);

  const handleChange = useCallback(
    (text: string) => {
      onPinChange(sanitizePin(text));
    },
    [onPinChange]
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.pinField}>
        <View style={styles.dotsOverlay} pointerEvents="none">
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <View
              key={i}
              style={[styles.dot, i < pin.length ? styles.dotFilled : null]}
            />
          ))}
        </View>

        <TextInput
          ref={inputRef}
          value={pin}
          onChangeText={handleChange}
          keyboardType={Platform.OS === 'android' ? 'numeric' : 'number-pad'}
          inputMode="numeric"
          secureTextEntry
          maxLength={PIN_LENGTH}
          editable={!disabled}
          autoFocus={autoFocus && !disabled}
          showSoftInputOnFocus={!disabled}
          caretHidden
          selectTextOnFocus={false}
          autoComplete="off"
          autoCorrect={false}
          spellCheck={false}
          blurOnSubmit={false}
          textContentType={Platform.OS === 'ios' ? 'oneTimeCode' : 'none'}
          importantForAutofill="no"
          accessibilityLabel="PIN de 6 dígitos"
          accessibilityHint="Teclado numérico do sistema"
          style={styles.pinInput}
        />
      </View>

      <Text style={styles.hint}>
        {disabled ? 'Aguarde para digitar' : 'Toque nos pontos para digitar'}
      </Text>

      {errorMessage ? (
        <Text style={styles.error}>{errorMessage}</Text>
      ) : (
        <View style={styles.errorSpacer} />
      )}
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
    gap: spacing.sm,
    alignItems: 'center',
  },
  pinField: {
    width: '100%',
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotsOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    zIndex: 1,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: c.border,
    backgroundColor: 'transparent',
  },
  dotFilled: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  pinInput: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: 56,
    padding: 0,
    margin: 0,
    textAlign: 'center',
    fontSize: 24,
    letterSpacing: 12,
    color: 'transparent',
    backgroundColor: 'transparent',
    zIndex: 2,
  },
  hint: {
    color: c.textSubtle,
    fontSize: font.sm,
    textAlign: 'center',
  },
  error: {
    color: c.expense,
    fontSize: font.sm,
    textAlign: 'center',
    minHeight: 18,
    paddingHorizontal: spacing.sm,
  },
  errorSpacer: {
    minHeight: 18,
  },
});
}

