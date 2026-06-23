import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { DashboardStackParamList } from '../../navigation/params';
import { theme } from '../../design/theme';
import { useCashStore } from '../../store/cashStore';
import { formatBRL } from '../../utils/currency';

type Props = NativeStackScreenProps<DashboardStackParamList, 'InsightDetail'>;

export default function InsightDetailScreen({ route }: Props) {
  const { summary } = useCashStore();
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{route.params.indicador}</Text>
        <View style={styles.card}>
          <Row label="Receita Bruta"    value={formatBRL(summary.receitaBruta)} />
          <Row label="Serviços"         value={formatBRL(summary.servicosTotal)} />
          <Row label="Produtos"         value={formatBRL(summary.produtosTotal)} />
          <Row label="Extras"           value={formatBRL(summary.extrasTotal)} />
          <Row label="Despesas"         value={formatBRL(summary.despesasTotal)} color={theme.colors.danger} />
          <Row label="Lucro Líquido"    value={formatBRL(summary.lucroLiquido)} color={summary.lucroLiquido >= 0 ? theme.colors.success : theme.colors.danger} />
          <Row label="Total Vendas"     value={`${summary.totalVendas}`} />
          <Row label="Ticket Médio"     value={formatBRL(summary.ticketMedio)} />
          <Row label="Dias trabalhados" value={`${summary.diasTrabalhados}`} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, color ? { color } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  content: { padding: theme.spacing.md },
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xl, color: theme.colors.gold, marginBottom: theme.spacing.md },
  card: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    borderWidth: 1, borderColor: theme.colors.border, overflow: 'hidden',
  },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.separator,
  },
  label: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textSecondary },
  value: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
});
