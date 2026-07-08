import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/params';
import { theme } from '../../design/theme';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { computeCashSummary, EMPTY_SUMMARY } from '../../store/cashStore';
import { buildPeriodRange, periodLabel } from '../../utils/date';
import { formatBRL, formatPercent } from '../../utils/currency';
import type { CashSummary } from '../../store/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ModalInsightDetail'>;

const PAY_LABEL: Record<string, string> = {
  DINHEIRO: 'Dinheiro', PIX: 'Pix', CREDITO: 'Crédito', DEBITO: 'Débito',
};

export default function InsightDetailScreen({ route }: Props) {
  const nav = useNavigation();
  const { indicador, period, customPeriod } = route.params;
  const [summary, setSummary] = useState<CashSummary>(EMPTY_SUMMARY);

  useFocusEffect(useCallback(() => {
    (async () => setSummary(await computeCashSummary(buildPeriodRange(period, customPeriod))))();
  }, [period, customPeriod]));

  const isReceita = indicador === 'RECEITA';
  const margem = summary.receitaBruta > 0 ? (summary.lucroLiquido / summary.receitaBruta) * 100 : 0;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{isReceita ? 'Receita Bruta' : 'Lucro Líquido'}</Text>
        <AnimatedPressable onPress={() => nav.goBack()} style={styles.closeBtn} haptic="light">
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </AnimatedPressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>{periodLabel(period)}</Text>

        <View style={styles.heroCard}>
          <Text style={styles.heroValue}>
            {formatBRL(isReceita ? summary.receitaBruta : summary.lucroLiquido)}
          </Text>
          {!isReceita && (
            <Text style={[styles.heroSub, { color: margem >= 0 ? theme.colors.success : theme.colors.danger }]}>
              Margem de {formatPercent(margem)}
            </Text>
          )}
        </View>

        {isReceita ? (
          <>
            <Text style={styles.sectionTitle}>Por tipo</Text>
            <View style={styles.card}>
              <Row label="Serviços" value={formatBRL(summary.servicosTotal)} />
              <Row label="Produtos" value={formatBRL(summary.produtosTotal)} />
              <Row label="Extras"   value={formatBRL(summary.extrasTotal)} />
            </View>

            <Text style={styles.sectionTitle}>Por forma de pagamento</Text>
            <View style={styles.card}>
              {(Object.keys(summary.breakdownPagamento) as (keyof typeof summary.breakdownPagamento)[]).map((k) => (
                <Row key={k} label={PAY_LABEL[k]} value={formatBRL(summary.breakdownPagamento[k])} />
              ))}
            </View>

            <Text style={styles.sectionTitle}>Outros indicadores</Text>
            <View style={styles.card}>
              <Row label="Total de vendas" value={`${summary.totalVendas}`} />
              <Row label="Ticket médio"    value={formatBRL(summary.ticketMedio)} />
              <Row label="Receita por dia trabalhado" value={formatBRL(summary.receitaPorDia)} />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.sectionTitle}>Como chegamos nesse número</Text>
            <View style={styles.card}>
              <Row label="Receita Bruta" value={formatBRL(summary.receitaBruta)} />
              <Row label="( − ) Custo dos Produtos" value={formatBRL(summary.custoProdutosVendidos)} color={theme.colors.danger} />
              <Row label="( − ) Custos Fixos"    value={formatBRL(summary.custosFixosPagos)} color={theme.colors.danger} />
              <Row label="( − ) Saídas Avulsas"  value={formatBRL(summary.saidasAvulsas)}    color={theme.colors.danger} />
              <Row label="( = ) Lucro Líquido"   value={formatBRL(summary.lucroLiquido)}
                   color={summary.lucroLiquido >= 0 ? theme.colors.success : theme.colors.danger} bold />
            </View>

            <Text style={styles.sectionTitle}>Outros indicadores</Text>
            <View style={styles.card}>
              <Row label="Lucro por dia trabalhado" value={formatBRL(summary.lucroPorDia)} />
              <Row label="Dias trabalhados"         value={`${summary.diasTrabalhados}`} />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, color, bold }: { label: string; value: string; color?: string; bold?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, bold && styles.valueBold, color ? { color } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: theme.spacing.md, borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xl, color: theme.colors.gold },
  closeBtn: { padding: 4 },
  content: { padding: theme.spacing.md, gap: theme.spacing.md, paddingBottom: 32 },
  subtitle: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  heroCard: {
    backgroundColor: '#1A1600', borderRadius: theme.radius.lg,
    borderWidth: 1, borderColor: theme.colors.gold + '33',
    padding: theme.spacing.lg, alignItems: 'center', gap: 4,
  },
  heroValue: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.xxxl, color: theme.colors.gold },
  heroSub: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm },
  sectionTitle: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.lg, color: theme.colors.gold },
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
  valueBold: { fontSize: theme.fontSize.md },
});
