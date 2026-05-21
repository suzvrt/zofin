import React, { forwardRef } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

import { formStyles } from '@/components/form/form-styles';
import { colors } from '@/constants/theme';

type Props = TextInputProps & {
  error?: string;
};

export const FormInput = forwardRef<TextInput, Props>(function FormInput(
  { error, style, placeholderTextColor = colors.textSubtle, ...rest },
  ref
) {
  return (
    <TextInput
      ref={ref}
      style={[formStyles.input, error ? formStyles.inputError : null, style]}
      placeholderTextColor={placeholderTextColor}
      {...rest}
    />
  );
});
