import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';

import { FormField } from '@/components/form/FormField';
import { useFormStyles } from '@/hooks/useFormStyles';
import { useTheme } from '@/hooks/useTheme';
import {
  dateInputToIso,
  isoToDateInput,
  isoToPickerDate,
  maskDateBrInput,
  maskMonthYearInput,
  monthYearToIso,
  parseMonthYearBr,
} from '@/utils/date-input';

export type DateFieldMode = 'date' | 'month-year';

type Props = {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  error?: string;
  hint?: string;
  mode?: DateFieldMode;
  placeholder?: string;
  /** Após tentativa de submit, valida o texto digitado localmente. */
  touched?: boolean;
  required?: boolean;
};

export function DateField({  label,
  value,
  onChange,
  error,
  hint,
  mode = 'date',
  placeholder,
  touched = false,
  required = false,
}: Props) {
  const formStyles = useFormStyles();
  const { colors } = useTheme();
  const [text, setText] = useState(() =>
    mode === 'month-year' ? monthYearToIso(value) : isoToDateInput(value)
  );
  const [showPicker, setShowPicker] = useState(false);
  const [iosDraft, setIosDraft] = useState(() => isoToPickerDate(value));

  useEffect(() => {
    setText(mode === 'month-year' ? monthYearToIso(value) : isoToDateInput(value));
  }, [value, mode]);

  const resolvedPlaceholder =
    placeholder ?? (mode === 'month-year' ? 'MM/AAAA' : 'DD/MM/AAAA');

  const parsedFromText =
    mode === 'month-year' ? parseMonthYearBr(text) : dateInputToIso(text);
  const internalError = touched
    ? !text.trim() && required
      ? 'Campo obrigatório'
      : text.trim() && !parsedFromText
        ? 'Informe uma data válida'
        : undefined
    : undefined;
  const displayError = error ?? internalError;

  function applyIso(iso: string) {
    onChange(iso);
    setText(mode === 'month-year' ? monthYearToIso(iso) : isoToDateInput(iso));
  }

  function handleTextChange(raw: string) {
    const masked = mode === 'month-year' ? maskMonthYearInput(raw) : maskDateBrInput(raw);
    setText(masked);

    const iso =
      mode === 'month-year' ? parseMonthYearBr(masked) : dateInputToIso(masked);
    if (iso) onChange(iso);
  }

  function handlePickerChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') {
      setShowPicker(false);
      if (event.type === 'dismissed') return;
    }
    if (!selected) return;

    if (mode === 'month-year') {
      const iso = new Date(
        selected.getFullYear(),
        selected.getMonth(),
        1,
        12,
        0,
        0
      ).toISOString();
      applyIso(iso);
    } else {
      const iso = new Date(
        selected.getFullYear(),
        selected.getMonth(),
        selected.getDate(),
        12,
        0,
        0
      ).toISOString();
      applyIso(iso);
    }
  }

  function openPicker() {
    setIosDraft(isoToPickerDate(value));
    setShowPicker(true);
  }

  function confirmIosPicker() {
    handlePickerChange({ type: 'set' } as DateTimePickerEvent, iosDraft);
    setShowPicker(false);
  }

  const pickerValue = showPicker && Platform.OS === 'ios' ? iosDraft : isoToPickerDate(value);

  return (
    <FormField label={label} error={displayError} hint={hint}>
      <View style={formStyles.dateRow}>
        <TextInput
          style={[
            formStyles.input,
            formStyles.dateInput,
            displayError ? formStyles.inputError : null,
          ]}
          value={text}
          onChangeText={handleTextChange}
          placeholder={resolvedPlaceholder}
          placeholderTextColor={colors.textSubtle}
          keyboardType="number-pad"
          maxLength={mode === 'month-year' ? 7 : 10}
          accessibilityLabel={label}
        />
        <Pressable
          onPress={openPicker}
          style={[
            formStyles.datePickerBtn,
            displayError ? formStyles.datePickerBtnError : null,
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Abrir calendário: ${label}`}
        >
          <MaterialIcons name="calendar-today" size={20} color={colors.textMuted} />
        </Pressable>
      </View>

      {showPicker && Platform.OS === 'ios' ? (
        <View style={formStyles.iosPickerWrap}>
          <DateTimePicker
            value={pickerValue}
            mode={mode === 'month-year' ? 'date' : 'date'}
            display="spinner"
            locale="pt-BR"
            onChange={(_, date) => date && setIosDraft(date)}
            themeVariant="dark"
          />
          <View style={formStyles.iosPickerActions}>
            <Pressable onPress={() => setShowPicker(false)} hitSlop={8}>
              <Text style={[formStyles.iosPickerDone, { color: colors.textMuted }]}>
                Cancelar
              </Text>
            </Pressable>
            <Pressable onPress={confirmIosPicker} hitSlop={8} style={{ marginLeft: 16 }}>
              <Text style={formStyles.iosPickerDone}>Confirmar</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {showPicker && Platform.OS === 'android' ? (
        <DateTimePicker
          value={pickerValue}
          mode="date"
          display="default"
          onChange={handlePickerChange}
        />
      ) : null}
    </FormField>
  );
}
