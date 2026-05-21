import React from 'react';
import { Text, View, type ViewStyle } from 'react-native';

import { formStyles } from '@/components/form/form-styles';

type Props = {
  label?: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  style?: ViewStyle;
};

export function FormField({ label, error, hint, children, style }: Props) {
  return (
    <View style={[formStyles.fieldGroup, style]}>
      {label ? <Text style={formStyles.label}>{label}</Text> : null}
      {children}
      {error ? <Text style={formStyles.errorText}>{error}</Text> : null}
      {!error && hint ? <Text style={formStyles.hintText}>{hint}</Text> : null}
    </View>
  );
}
