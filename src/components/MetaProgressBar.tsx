import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { theme } from '../design/theme';
import { formatBRL } from '../utils/currency';

interface Props {
  label: string;
  percentual: number;
  realizado: number;
  meta: number;
  falta: number;
}

export function MetaProgressBar({ label, percentual, realizado, meta, falta }: Props) {
  const pct = Math.min(percentual, 100);
  const achieved = percentual >= 100;
  const barColor = achieved
    ? theme.colors.success
    : percentual >= 80
    ? theme.colors.gold
    : theme.colors.goldDim;

  const widthAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: pct,
      duration: theme.motion.slow,
      useNativeDriver: false,
    }).start();
  }, [pct, widthAnim]);

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.pct, { color: barColor }]}>
          {percentual.toFixed(0)}%
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            { width: widthAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), backgroundColor: barColor },
          ]}
        />
      </View>
      <View style={styles.row}>
        <Text style={styles.sub}>{formatBRL(realizado)} de {formatBRL(meta)}</Text>
        {!achieved && falta > 0 && (
          <Text style={styles.falta}>faltam {formatBRL(falta)}</Text>
        )}
        {achieved && (
          <Text style={[styles.falta, { color: theme.colors.success }]}>✓ Meta batida!</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1, borderColor: theme.colors.border,
    gap: 8,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: {
    color: theme.colors.textSecondary, fontFamily: theme.fonts.bodySemiBold,
    fontSize: theme.fontSize.sm,
  },
  pct: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.lg },
  track: {
    height: 8, backgroundColor: theme.colors.bgCard,
    borderRadius: theme.radius.full, overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: theme.radius.full },
  sub: { color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs },
  falta: { color: theme.colors.gold, fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs },
});
