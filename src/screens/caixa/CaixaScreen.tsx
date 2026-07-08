import React, { useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BarChart } from 'react-native-gifted-charts';
import { theme } from '../../design/theme';
import { useCashStore } from '../../store/cashStore';
import { SummaryCard } from '../../components/SummaryCard';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { FadeInView } from '../../components/FadeInView';
import { navigateTo }  from '../../navigation/navigationRef';
import type { PeriodType } from '../../store/types';
import type { CaixaStackParamList } from '../../navigation/params';

const PERIODS: { key: PeriodType; label: string }[] = [
  { key: 'TODAY', label: 'Hoje' },
  { key: 'WEEK',  label: 'Semana' },
  { key: 'MONTH', label: 'Mês' },
];

export default function CaixaScreen() {
  const { summary, period, customPeriod, setPeriod, loadSummary, isLoading } = useCashStore();
  const navigation = useNavigation<NativeStackNavigationProp<CaixaStackParamList>>();
  const periodParams = { period, customPeriod };

  useFocusEffect(useCallback(() => { loadSummary(); }, [loadSummary]));

  const barData = [
    { value: summary.breakdownPagamento.PIX      / 100, label: 'Pix',     frontColor: theme.colors.pix,
      onPress: () => navigateTo('ModalPaymentDetail', { ...periodParams, metodo: 'PIX' }) },
    { value: summary.breakdownPagamento.DINHEIRO / 100, label: 'Dinheiro',frontColor: theme.colors.dinheiro,
      onPress: () => navigateTo('ModalPaymentDetail', { ...periodParams, metodo: 'DINHEIRO' }) },
    { value: summary.breakdownPagamento.CREDITO  / 100, label: 'Crédito', frontColor: theme.colors.credito,
      onPress: () => navigateTo('ModalPaymentDetail', { ...periodParams, metodo: 'CREDITO' }) },
    { value: summary.breakdownPagamento.DEBITO   / 100, label: 'Débito',  frontColor: theme.colors.debito,
      onPress: () => navigateTo('ModalPaymentDetail', { ...periodParams, metodo: 'DEBITO' }) },
  ].filter((d) => d.value > 0);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadSummary} tintColor={theme.colors.gold} />}
      >
        {/* Period selector */}
        <View style={styles.periodBar}>
          {PERIODS.map((p) => (
            <AnimatedPressable
              key={p.key}
              style={[styles.periodBtn, period === p.key && styles.periodBtnActive]}
              onPress={() => setPeriod(p.key)}
              haptic="selection"
            >
              <Text style={[styles.periodLabel, period === p.key && styles.periodLabelActive]}>
                {p.label}
              </Text>
            </AnimatedPressable>
          ))}
        </View>

        <FadeInView style={{ gap: theme.spacing.md }}>
        {/* Cards */}
        <View style={styles.row}>
          <SummaryCard
            label="Receita Bruta" valueCentavos={summary.receitaBruta}
            icon="trending-up" iconColor={theme.colors.success}
            onPress={() => navigateTo('ModalInsightDetail', { indicador: 'RECEITA', ...periodParams })}
          />
          <SummaryCard
            label="Despesas" valueCentavos={summary.despesasTotal}
            icon="trending-down" iconColor={theme.colors.danger}
            onPress={() => navigateTo('ModalDespesas', periodParams)}
          />
        </View>
        <SummaryCard
          label="Lucro Líquido" valueCentavos={summary.lucroLiquido}
          icon="diamond-outline" iconColor={theme.colors.gold} highlight
          onPress={() => navigateTo('ModalInsightDetail', { indicador: 'LUCRO', ...periodParams })}
        />

        {/* Breakdown */}
        <View style={styles.row}>
          <SummaryCard
            label="Serviços" valueCentavos={summary.servicosTotal} icon="cut-outline"
            onPress={() => navigateTo('ModalItemBreakdown', { tipo: 'SERVICE', ...periodParams })}
          />
          <SummaryCard
            label="Produtos" valueCentavos={summary.produtosTotal} icon="cube-outline"
            onPress={() => navigateTo('ModalItemBreakdown', { tipo: 'PRODUCT', ...periodParams })}
          />
        </View>
        <View style={styles.row}>
          <SummaryCard
            label="Extras" valueCentavos={summary.extrasTotal} icon="add-circle-outline"
            onPress={() => navigateTo('ModalItemBreakdown', { tipo: 'EXTRA', ...periodParams })}
          />
          <SummaryCard
            label="Dias trab." valueCentavos={0} displayValue={`${summary.diasTrabalhados}`}
            icon="calendar-outline"
            onPress={() => navigateTo('ModalDiasTrabalhados', periodParams)}
          />
        </View>

        {/* Chart */}
        {barData.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Por forma de pagamento</Text>
            <AnimatedPressable
              style={styles.chartCard}
              onPress={() => navigateTo('ModalPaymentDetail', periodParams)}
            >
              <BarChart
                data={barData}
                width={280}
                height={160}
                barWidth={40}
                spacing={20}
                barBorderRadius={6}
                noOfSections={4}
                xAxisColor={theme.colors.border}
                yAxisColor={theme.colors.border}
                yAxisTextStyle={{ color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: 10 }}
                xAxisLabelTextStyle={{ color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: 10 }}
                backgroundColor={theme.colors.bgSecondary}
                isAnimated
              />
              <Text style={styles.chartHint}>Toque numa barra para detalhar por método</Text>
            </AnimatedPressable>
          </>
        )}

        {/* Custos detalhados */}
        <Text style={styles.sectionTitle}>Despesas</Text>
        <View style={styles.row}>
          <SummaryCard
            label="Custos Fixos" valueCentavos={summary.custosFixosPagos}
            icon="home-outline" iconColor={theme.colors.warning}
            onPress={() => navigateTo('ModalDespesas', periodParams)}
            subtitle="Toque para ver despesas do período"
          />
          <SummaryCard
            label="Saídas Avulsas" valueCentavos={summary.saidasAvulsas}
            icon="exit-outline" iconColor={theme.colors.danger}
            onPress={() => navigation.navigate('SaidasAvulsas')}
            subtitle="Toque para ver registros"
          />
        </View>

        {/* Produtividade */}
        <Text style={styles.sectionTitle}>Produtividade</Text>
        <View style={styles.row}>
          <SummaryCard label="Receita/dia" valueCentavos={summary.receitaPorDia} icon="flash-outline" iconColor={theme.colors.gold} />
          <SummaryCard label="Lucro/dia"   valueCentavos={summary.lucroPorDia}   icon="stats-chart-outline" iconColor={theme.colors.success} />
        </View>
        <View style={styles.row}>
          <SummaryCard
            label="Ticket Médio" valueCentavos={summary.ticketMedio}
            icon="pricetag-outline" iconColor={theme.colors.gold}
            onPress={() => navigateTo('ModalInsightDetail', { indicador: 'RECEITA', ...periodParams })}
          />
          <SummaryCard
            label="Total de Vendas" valueCentavos={0} displayValue={`${summary.totalVendas}`}
            icon="receipt-outline" iconColor={theme.colors.info}
            onPress={() => navigateTo('ModalInsightDetail', { indicador: 'RECEITA', ...periodParams })}
          />
        </View>
        </FadeInView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  scroll: {
    paddingTop: theme.spacing.xs, paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.md, paddingBottom: 32,
  },
  periodBar: {
    flexDirection: 'row', backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.md, padding: 4,
  },
  periodBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: theme.radius.sm },
  periodBtnActive: { backgroundColor: theme.colors.gold },
  periodLabel: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  periodLabelActive: { color: '#000' },
  row: { flexDirection: 'row', gap: theme.spacing.sm },
  sectionTitle: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.lg, color: theme.colors.gold },
  chartCard: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    padding: theme.spacing.md, alignItems: 'center',
    borderWidth: 1, borderColor: theme.colors.border,
  },
  chartHint: {
    fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs,
    color: theme.colors.textMuted, marginTop: 8,
  },
});
