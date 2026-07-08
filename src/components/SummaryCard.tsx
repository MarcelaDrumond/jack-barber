import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../design/theme';
import { AnimatedPressable } from './AnimatedPressable';
import { CountUpCurrency } from './CountUpCurrency';

interface Props {
  label: string;
  valueCentavos: number;
  icon: string;
  iconColor?: string;
  onPress?: () => void;
  highlight?: boolean;
  subtitle?: string;
  /** Quando informado, substitui o valor em R$ por este texto (ex: uma contagem, não um valor monetário). */
  displayValue?: string;
}

function CardContent({ icon, color, label, valueCentavos, displayValue, subtitle }: Pick<Props, 'icon' | 'label' | 'valueCentavos' | 'displayValue' | 'subtitle'> & { color: string }) {
  return (
    <>
      <View style={[styles.iconWrap, { backgroundColor: color + '22' }]}>
        <Ionicons name={icon as any} size={22} color={color} />
      </View>
      <Text style={styles.label}>{label}</Text>
      {displayValue ? (
        <Text style={styles.value}>{displayValue}</Text>
      ) : (
        <CountUpCurrency valueCentavos={valueCentavos} style={[styles.value, valueCentavos < 0 && styles.negative]} />
      )}
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </>
  );
}

export function SummaryCard({ label, valueCentavos, icon, iconColor, onPress, highlight, subtitle, displayValue }: Props) {
  const color = iconColor ?? theme.colors.gold;
  const cardStyle = [styles.card, highlight && styles.cardHighlight];

  if (!onPress) {
    return (
      <View style={cardStyle}>
        <CardContent icon={icon} color={color} label={label} valueCentavos={valueCentavos} displayValue={displayValue} subtitle={subtitle} />
      </View>
    );
  }

  return (
    <AnimatedPressable style={cardStyle} onPress={onPress} haptic="selection">
      <CardContent icon={icon} color={color} label={label} valueCentavos={valueCentavos} displayValue={displayValue} subtitle={subtitle} />
    </AnimatedPressable>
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
