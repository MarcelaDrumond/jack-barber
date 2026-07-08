import React, { useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../design/theme';
import { computeCashSummary, EMPTY_SUMMARY } from '../../store/cashStore';
import { useGoalStore } from '../../store/goalStore';
import { useUIStore }   from '../../store/uiStore';
import { SummaryCard }     from '../../components/SummaryCard';
import { MetaProgressBar } from '../../components/MetaProgressBar';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { FadeInView } from '../../components/FadeInView';
import { LoadingSkull } from '../../components/LoadingSkull';
import { formatBRL }       from '../../utils/currency';
import { buildPeriodRange, toLocalMonthString, formatMonth, effectiveCycleStatus } from '../../utils/date';
import { openNotificationsModal, navigateTo } from '../../navigation/navigationRef';
import { scheduleBillNotifications } from '../../notifications/billNotifications';
import { checkBackupReminder }       from '../../notifications/backupNotifications';
import { getDb } from '../../db/client';
import type { CashSummary, GoalProgress } from '../../store/types';

function buildInsight(today: CashSummary, goal: GoalProgress, aberta: boolean): string {
  if (!aberta) return '🔒 Barbearia fechada. Toque no toggle para abrir o dia.';
  if (today.totalVendas === 0) return '☕ Nenhuma venda ainda hoje. Bora começar!';
  if (goal.percentualDiario >= 100) return `🏆 Meta diária batida! Você faturou ${formatBRL(today.receitaBruta)} hoje.`;
  if (goal.percentualDiario >= 80) return `🔥 Quase lá! Faltam apenas ${formatBRL(goal.faltaDiario)} para bater a meta.`;
  if (today.lucroLiquido < 0) return `⚠️ Despesas superiores à receita. Revise os custos.`;
  return `📈 ${today.totalVendas} venda(s) hoje · Ticket médio ${formatBRL(today.ticketMedio)}`;
}

export default function DashboardScreen() {
  const { progress, loadGoals } = useGoalStore();
  const { barbeariaAberta, setBarbeariaAberta, loadUISettings, unreadNotificationsCount, loadUnreadCount } = useUIStore();

  const [summary, setSummary]           = React.useState<CashSummary>(EMPTY_SUMMARY);
  const [todaySummary, setTodaySummary] = React.useState<CashSummary>(EMPTY_SUMMARY);
  const [isLoading, setIsLoading]       = React.useState(false);
  const [firstLoad, setFirstLoad]       = React.useState(true);
  const [overdueCount, setOverdueCount] = React.useState(0);
  const [pendingCount, setPendingCount] = React.useState(0);
  const [totalPrevisto, setTotalPrevisto] = React.useState(0);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [monthSummary, todayResult] = await Promise.all([
        computeCashSummary(buildPeriodRange('MONTH')),
        computeCashSummary(buildPeriodRange('TODAY')),
        loadGoals(),
        loadUISettings(),
        loadUnreadCount(),
      ]);
      setSummary(monthSummary);
      setTodaySummary(todayResult);

      const db = getDb();
      const cycles = await db.getAllAsync<{ valor_devido: number; data_vencimento_utc: string; status: string }>(
        `SELECT valor_devido, data_vencimento_utc, status FROM expense_cycles WHERE status != 'PAID'`
      );
      let ov = 0, pd = 0, prev = 0;
      for (const c of cycles) {
        const effective = effectiveCycleStatus(c.status as any, c.data_vencimento_utc);
        if (effective === 'OVERDUE') ov++; else pd++;
        prev += c.valor_devido;
      }
      setOverdueCount(ov);
      setPendingCount(pd);
      setTotalPrevisto(prev);

      await scheduleBillNotifications();
      await checkBackupReminder();
    } finally {
      setIsLoading(false);
      setFirstLoad(false);
    }
  }, [loadGoals, loadUISettings, loadUnreadCount]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const insight = buildInsight(todaySummary, progress, barbeariaAberta);
  const mesLabel = formatMonth(toLocalMonthString(new Date()));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>Jack Barber</Text>
          <Text style={styles.sub}>Dashboard</Text>
        </View>
        <AnimatedPressable style={styles.bellBtn} onPress={openNotificationsModal} haptic="light">
          <Ionicons name="notifications-outline" size={24} color={theme.colors.gold} />
          {unreadNotificationsCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadNotificationsCount}</Text>
            </View>
          )}
        </AnimatedPressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadData} tintColor={theme.colors.gold} />}
      >
        {firstLoad ? (
          <LoadingSkull label="Carregando seus dados..." />
        ) : (
        <FadeInView style={{ gap: theme.spacing.md }}>
        {/* Insight */}
        <View style={styles.insightCard}>
          <Text style={styles.insightText}>{insight}</Text>
        </View>

        {/* Toggle Barbearia */}
        <View style={styles.toggleCard}>
          <View>
            <Text style={styles.toggleLabel}>Barbearia</Text>
            <Text style={[styles.toggleStatus, { color: barbeariaAberta ? theme.colors.success : theme.colors.textMuted }]}>
              {barbeariaAberta ? '● Aberta' : '○ Fechada'}
            </Text>
          </View>
          <Switch
            value={barbeariaAberta}
            onValueChange={setBarbeariaAberta}
            trackColor={{ false: '#333', true: theme.colors.gold + '66' }}
            thumbColor={barbeariaAberta ? theme.colors.gold : '#555'}
          />
        </View>

        {/* Financeiro */}
        <Text style={styles.sectionTitle}>Financeiro — {mesLabel}</Text>
        <View style={styles.row}>
          <SummaryCard
            label="Receita Bruta" valueCentavos={summary.receitaBruta}
            icon="trending-up" iconColor={theme.colors.success}
            onPress={() => navigateTo('ModalInsightDetail', { indicador: 'RECEITA', period: 'MONTH' })}
          />
          <SummaryCard
            label="Despesas" valueCentavos={summary.despesasTotal}
            icon="trending-down" iconColor={theme.colors.danger}
            onPress={() => navigateTo('ModalDespesas', { period: 'MONTH' })}
          />
        </View>
        <SummaryCard
          label="Lucro Líquido"
          valueCentavos={summary.lucroLiquido}
          icon="diamond-outline"
          iconColor={theme.colors.gold}
          highlight
          subtitle={`${summary.totalVendas} venda(s) · ticket médio ${formatBRL(summary.ticketMedio)}`}
          onPress={() => navigateTo('ModalInsightDetail', { indicador: 'LUCRO', period: 'MONTH' })}
        />

        {/* Metas */}
        {(progress.metaDiaria > 0 || progress.metaMensal > 0) && (
          <>
            <Text style={styles.sectionTitle}>Metas</Text>
            {progress.metaDiaria > 0 && (
              <MetaProgressBar
                label="Meta Diária"
                percentual={progress.percentualDiario}
                realizado={progress.realizadoHoje}
                meta={progress.metaDiaria}
                falta={progress.faltaDiario}
              />
            )}
            {progress.metaMensal > 0 && (
              <MetaProgressBar
                label="Meta Mensal"
                percentual={progress.percentualMensal}
                realizado={progress.realizadoMes}
                meta={progress.metaMensal}
                falta={progress.faltaMensal}
              />
            )}
          </>
        )}

        {/* Contas */}
        <Text style={styles.sectionTitle}>Contas</Text>
        <View style={styles.row}>
          <AnimatedPressable
            style={[styles.contaCard, overdueCount > 0 && styles.contaOverdue]}
            onPress={() => navigateTo('ModalContasAPagar', { status: 'OVERDUE' })}
            haptic="selection"
          >
            <Text style={styles.contaNum}>{overdueCount}</Text>
            <Text style={styles.contaLabel}>Vencidas</Text>
          </AnimatedPressable>
          <AnimatedPressable
            style={styles.contaCard}
            onPress={() => navigateTo('ModalContasAPagar', { status: 'PENDING' })}
            haptic="selection"
          >
            <Text style={styles.contaNum}>{pendingCount}</Text>
            <Text style={styles.contaLabel}>Pendentes</Text>
          </AnimatedPressable>
          <AnimatedPressable
            style={styles.contaCard}
            onPress={() => navigateTo('ModalDiasTrabalhados', { period: 'MONTH' })}
            haptic="selection"
          >
            <Text style={styles.contaNum}>{summary.diasTrabalhados}</Text>
            <Text style={styles.contaLabel}>Dias trabalhados</Text>
          </AnimatedPressable>
        </View>
        {totalPrevisto > 0 && (
          <View style={styles.previstoCard}>
            <Text style={styles.previstoLabel}>Total previsto a pagar</Text>
            <Text style={styles.previstoValor}>{formatBRL(totalPrevisto)}</Text>
          </View>
        )}
        </FadeInView>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  brand: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xl, color: theme.colors.gold },
  sub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted },
  bellBtn: { position: 'relative', padding: 4 },
  badge: {
    position: 'absolute', top: 0, right: 0,
    backgroundColor: theme.colors.gold, borderRadius: 9,
    minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { color: '#000', fontSize: 10, fontFamily: theme.fonts.bodyBold },
  scroll: { padding: theme.spacing.md, gap: theme.spacing.md, paddingBottom: 32 },
  insightCard: {
    backgroundColor: '#1A1600', borderRadius: theme.radius.lg,
    padding: theme.spacing.md, borderWidth: 1,
    borderColor: theme.colors.gold + '33',
  },
  insightText: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textSecondary, lineHeight: 20 },
  toggleCard: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    padding: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.border,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  toggleLabel: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary },
  toggleStatus: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, marginTop: 2 },
  sectionTitle: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.lg, color: theme.colors.gold },
  row: { flexDirection: 'row', gap: theme.spacing.sm },
  contaCard: {
    flex: 1, backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.lg, padding: theme.spacing.md,
    alignItems: 'center', borderWidth: 1, borderColor: theme.colors.border,
  },
  contaOverdue: { borderColor: theme.colors.danger + '88', backgroundColor: '#1A0500' },
  contaNum: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.xxl, color: theme.colors.textPrimary },
  contaLabel: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, textAlign: 'center' },
  previstoCard: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.colors.warning + '44',
    paddingVertical: 10, paddingHorizontal: theme.spacing.md,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  previstoLabel: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  previstoValor: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.warning },
});
