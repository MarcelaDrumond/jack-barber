import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../design/theme';
import { formatBRL } from '../utils/currency';

interface Props {
  label: string;
  valueCentavos: number;
  icon: string;
  iconColor?: string;
  onPress?: () => void;
  highlight?: boolean;
  subtitle?: string;
}

export function SummaryCard({ label, valueCentavos, icon, iconColor, onPress, highlight, subtitle }: Props) {
  const color = iconColor ?? theme.colors.gold;
  const Container: any = onPress ? TouchableOpacity : View;
  return (
    <Container
      style={[styles.card, highlight && styles.cardHighlight]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={[styles.iconWrap, { backgroundColor: color + '22' }]}>
        <Ionicons name={icon as any} size={22} color={color} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, valueCentavos < 0 && styles.negative]}>
        {formatBRL(valueCentavos)}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </Container>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    flex: 1, minWidth: 140,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  cardHighlight: {
    borderColor: theme.colors.gold + '55',
    backgroundColor: '#1A1600',
  },
  iconWrap: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  label: {
    color: theme.colors.textMuted, fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.xs, marginBottom: 4,
  },
  value: {
    color: theme.colors.textPrimary, fontFamily: theme.fonts.bodyBold,
    fontSize: theme.fontSize.lg,
  },
  negative: { color: theme.colors.danger },
  subtitle: {
    color: theme.colors.textMuted, fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.xs, marginTop: 2,
  },
});
