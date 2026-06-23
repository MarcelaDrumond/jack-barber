import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PDVStackParamList } from '../../navigation/params';
import { theme } from '../../design/theme';
import { formatBRL } from '../../utils/currency';

type Props = NativeStackScreenProps<PDVStackParamList, 'SaleSuccess'>;

export default function SaleSuccessScreen({ navigation, route }: Props) {
  const { totalCentavos } = route.params;

  useEffect(() => {
    const t = setTimeout(() => navigation.goBack(), 3000);
    return () => clearTimeout(t);
  }, [navigation]);

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <Ionicons name="checkmark-circle" size={72} color={theme.colors.success} />
        </View>
        <Text style={styles.title}>Venda Registrada!</Text>
        <Text style={styles.value}>{formatBRL(totalCentavos)}</Text>
        <Text style={styles.hint}>Voltando em instantes...</Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.goBack()}>
          <Text style={styles.btnText}>Fechar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center', justifyContent: 'center',
  },
  card: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.xl,
    padding: theme.spacing.xl, alignItems: 'center', gap: 16,
    borderWidth: 1, borderColor: theme.colors.success + '44', width: 300,
  },
  iconWrap: { marginBottom: 8 },
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xxl, color: theme.colors.textPrimary },
  value: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.xxxl, color: theme.colors.gold },
  hint: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  btn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 12, paddingHorizontal: 32, marginTop: 8,
  },
  btnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: '#000' },
});
