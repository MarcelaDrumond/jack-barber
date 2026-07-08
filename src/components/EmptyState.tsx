import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { theme } from '../design/theme';

interface Props {
  message: string;
  hint?: string;
}

/** Estado vazio com a caveira da marca como marca d'água discreta, em vez de um ícone genérico solto. */
export function EmptyState({ message, hint }: Props) {
  return (
    <View style={styles.container}>
      <Image source={require('../../assets/logo.png')} style={styles.watermark} resizeMode="contain" />
      <Text style={styles.message}>{message}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingTop: 56, paddingBottom: 24, gap: 6 },
  watermark: { width: 68, height: 68, opacity: 0.16, marginBottom: 6 },
  message: {
    fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md,
    color: theme.colors.textMuted, textAlign: 'center',
  },
  hint: {
    fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm,
    color: theme.colors.textDisabled, textAlign: 'center',
  },
});
