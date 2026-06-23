import React from 'react';
import { View, Text, TextInput, StyleSheet, TextInputProps } from 'react-native';
import { theme } from '../design/theme';

interface Props extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  valueCentavos: number;
  onChangeCentavos: (centavos: number) => void;
  label?: string;
  error?: string;
}

export function CurrencyInput({ valueCentavos, onChangeCentavos, label, error, style, ...rest }: Props) {
  const display = React.useMemo(() => {
    const v = Math.max(0, valueCentavos);
    return `R$ ${(v / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  }, [valueCentavos]);

  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, '');
    onChangeCentavos(parseInt(digits || '0', 10));
  };

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        {...rest}
        value={display}
        onChangeText={handleChange}
        keyboardType="numeric"
        style={[styles.input, error ? styles.inputError : null, style]}
        placeholderTextColor={theme.colors.textMuted}
        selectionColor={theme.colors.gold}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: {
    color: theme.colors.textSecondary, fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.sm,
  },
  input: {
    backgroundColor: theme.colors.bgInput,
    borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md, paddingVertical: 12,
    color: theme.colors.textPrimary,
    fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.xl,
  },
  inputError: { borderColor: theme.colors.danger },
  error: { color: theme.colors.danger, fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs },
});
