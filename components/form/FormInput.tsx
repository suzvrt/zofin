import React, { forwardRef } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

import { useFormStyles } from '@/hooks/useFormStyles';
import { useTheme } from '@/hooks/useTheme';

type Props = TextInputProps & {
  error?: string;
};

export const FormInput = forwardRef<TextInput, Props>(function FormInput(
  { error, style, placeholderTextColor, ...rest },
  ref
) {
  const formStyles = useFormStyles();
  const { colors } = useTheme();
  return (
    <TextInput
      ref={ref}
      style={[formStyles.input, error ? formStyles.inputError : null, style]}
      placeholderTextColor={placeholderTextColor ?? colors.textSubtle}
      {...rest}
    />
  );
});
