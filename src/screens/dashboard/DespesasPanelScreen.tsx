import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { generateId } from '../../utils/uuid';
import { formatBRL } from '../../utils/currency';
import { toLocalMonthString, buildPeriodRange, periodLabel, effectiveCycleStatus, localToISO } from '../../utils/date';
import { navigateTo, navigationRef } from '../../navigation/navigationRef';
import { useUIStore } from '../../store/uiStore';
import { animateListChange } from '../../utils/layoutAnimation';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import type { RootStackParamList } from '../../navigation/params';
import type { FixedCostRow } from '../../store/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ModalDespesas'>;

interface FixedCycleItem {
  fixed_cost_id: string;
  descricao: string;
  cycle_id: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  valor_devido: number;
  valor_pago: number | null;
  data_vencimento_utc: string;
}
interface VarExpenseRow {
  id: string; descricao: string; categoria: string; valor: number; data_utc: string;
}

const CAT_COLOR: Record<string, string> = {
  SUPRIMENTO: '#42A5F5', ALUGUEL: '#AB47BC', CONTA: '#FFA726',
  TRANSPORTE: '#26A69A', ALIMENTACAO: '#4CAF50', OUTROS: '#888',
};

export default function DespesasPanelScreen({ route }: Props) {
  const nav = useNavigation();
  const { period, customPeriod } = route.params;
  const [fixedItems, setFixedItems] = useState<FixedCycleItem[]>([]);
  const [avulsas, setAvulsas]       = useState<VarExpenseRow[]>([]);
  const ensuredCycles = useRef(false);
  const { showToast } = useUIStore();

  const load = useCallback(async () => {
    const db = getDb();
    const range = buildPeriodRange(period, customPeriod);

    // Mesmo critério usado no cálculo de despesasTotal: pago dentro do período,
    // ou ainda em aberto com vencimento dentro do período.
    const rows = await db.getAllAsync<FixedCycleItem>(
      `SELECT fc.id AS fixed_cost_id, fc.descricao,
              ec.id AS cycle_id, ec.status, ec.valor_devido, ec.valor_pago, ec.data_vencimento_utc
       FROM expense_cycles ec
       JOIN fixed_costs fc ON fc.id = ec.fixed_cost_id
       WHERE (ec.status='PAID' AND ec.data_pagamento_utc BETWEEN ? AND ?)
          OR (ec.status!='PAID' AND ec.data_vencimento_utc BETWEEN ? AND ?)
       ORDER BY ec.data_vencimento_utc ASC`,
      [range.start, range.end, range.start, range.end]
    );
    setFixedItems(rows);

    const varRows = await db.getAllAsync<VarExpenseRow>(
      `SELECT id, descricao, categoria, valor, data_utc FROM variable_expenses
       WHERE data_utc BETWEEN ? AND ? ORDER BY data_utc DESC`,
      [range.start, range.end]
    );
    setAvulsas(varRows);
  }, [period, customPeriod]);

  // Garante que todo custo fixo ativo tenha um ciclo criado para o mês atual.
  // Roda só uma vez por abertura da tela (não a cada foco) para evitar N consultas
  // repetidas e o risco de criar ciclos duplicados se o foco disparar em sequência rápida.
  useEffect(() => {
    if (ensuredCycles.current) return;
    ensuredCycles.current = true;
    (async () => {
      const db = getDb();
      const month = toLocalMonthString(new Date());
      const [y, m] = month.split('-').map(Number);
      const fixedCosts = await db.getAllAsync<FixedCostRow>(`SELECT * FROM fixed_costs WHERE ativo=1`);
      for (const fc of fixedCosts) {
        const existing = await db.getFirstAsync(
          `SELECT id FROM expense_cycles WHERE fixed_cost_id=? AND mes_ref=?`, [fc.id, month]
        );
        if (existing) continue;
        const diaRef = fc.dia_vencimento > 0 ? fc.dia_vencimento : 28;
        const venc = localToISO(y, m, diaRef, 0, 0, 0, 0);
        await db.runAsync(
          `INSERT INTO expense_cycles (id, fixed_cost_id, mes_ref, valor_devido, data_vencimento_utc)
           VALUES (?,?,?,?,?)`,
          [generateId(), fc.id, month, fc.valor_padrao, venc]
        );
      }
      load();
    })();
  }, [load]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const markPaid = (cycleId: string, valorDevido: number) => {
    Alert.alert('Marcar como pago', `Valor: ${formatBRL(valorDevido)}`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Confirmar', onPress: async () => {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await getDb().runAsync(
          `UPDATE expense_cycles SET status='PAID', valor_pago=?,
           data_pagamento_utc=strftime('%Y-%m-%dT%H:%M:%SZ','now'),
           atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id=?`,
          [valorDevido, cycleId]
        );
        showToast({ message: 'Conta marcada como paga.', type: 'success' });
        animateListChange();
        load();
      }},
    ]);
  };

  const revertPaid = (cycleId: string) => {
    Alert.alert('Reverter baixa', 'Marcar esta conta como pendente novamente?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Reverter', style: 'destructive', onPress: async () => {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        await getDb().runAsync(
          `UPDATE expense_cycles SET status='PENDING', valor_pago=NULL, data_pagamento_utc=NULL,
           atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id=?`,
          [cycleId]
        );
        showToast({ message: 'Baixa revertida.', type: 'warning' });
        animateListChange();
        load();
      }},
    ]);
  };

  const totalFixos   = fixedItems.reduce((acc, r) => acc + (r.status === 'PAID' ? (r.valor_pago ?? 0) : r.valor_devido), 0);
  const totalAvulsas = avulsas.reduce((acc, a) => acc + a.valor, 0);
  const totalDespesas = totalFixos + totalAvulsas;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Despesas</Text>
        <AnimatedPressable onPress={() => nav.goBack()} style={styles.closeBtn} haptic="light">
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </AnimatedPressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>{periodLabel(period)}</Text>
        <View style={styles.heroCard}>
          <Text style={styles.heroValue}>{formatBRL(totalDespesas)}</Text>
          <Text style={styles.heroSub}>Custos fixos {formatBRL(totalFixos)} · Avulsas {formatBRL(totalAvulsas)}</Text>
        </View>

        <Text style={styles.sectionTitle}>Custos Fixos</Text>
        <View style={styles.card}>
          {fixedItems.length === 0 ? (
            <Text style={styles.empty}>
              {period === 'MONTH'
                ? 'Nenhum custo fixo neste período.'
                : 'Nenhum custo fixo venceu ou foi pago neste período — custos fixos são cobrados mensalmente. Veja o filtro "Mês" para a visão completa.'}
            </Text>
          ) : (
            fixedItems.map((item) => {
              const status = effectiveCycleStatus(item.status, item.data_vencimento_utc);
              return (
                <View key={item.cycle_id} style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{item.descricao}</Text>
                    <Text style={styles.itemSub}>
                      Vence {new Date(item.data_vencimento_utc).toLocaleDateString('pt-BR')} · {formatBRL(item.valor_devido)}
                    </Text>
                  </View>
                  {status === 'PAID' ? (
                    <AnimatedPressable
                      style={[styles.badge, styles.paidBadge, { backgroundColor: theme.colors.success + '33' }]}
                      onPress={() => revertPaid(item.cycle_id)}
                    >
                      <Ionicons name="checkmark-circle" size={12} color={theme.colors.success} />
                      <Text style={[styles.badgeText, { color: theme.colors.success }]}>Pago · reverter</Text>
                      <Ionicons name="arrow-undo-outline" size={12} color={theme.colors.success} />
                    </AnimatedPressable>
                  ) : (
                    <AnimatedPressable
                      style={[styles.payBtn, { backgroundColor: status === 'OVERDUE' ? theme.colors.danger : theme.colors.warning }]}
                      onPress={() => markPaid(item.cycle_id, item.valor_devido)}
                    >
                      <Ionicons name="checkmark-circle" size={14} color="#000" />
                      <Text style={styles.payBtnText}>Dar baixa</Text>
                    </AnimatedPressable>
                  )}
                </View>
              );
            })
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Saídas Avulsas</Text>
          <AnimatedPressable
            onPress={() => navigationRef.navigate(
              'MainTabs' as any,
              { screen: 'TabCaixa', params: { screen: 'SaidasAvulsas' } } as any
            )}
            haptic="light"
          >
            <Text style={styles.linkText}>Ver todas</Text>
          </AnimatedPressable>
        </View>
        <View style={styles.card}>
          {avulsas.length === 0 ? (
            <Text style={styles.empty}>Nenhuma saída avulsa neste período.</Text>
          ) : (
            avulsas.map((item) => {
              const catColor = CAT_COLOR[item.categoria] ?? '#888';
              return (
                <AnimatedPressable
                  key={item.id}
                  style={styles.itemRow}
                  onPress={() => navigateTo('ModalVariableExpenseEdit', { expenseId: item.id })}
                  haptic="selection"
                >
                  <View style={{ flex: 1 }}>
                    <View style={[styles.catBadge, { backgroundColor: catColor + '33' }]}>
                      <Text style={[styles.catText, { color: catColor }]}>
                        {item.categoria.charAt(0) + item.categoria.slice(1).toLowerCase()}
                      </Text>
                    </View>
                    <Text style={styles.itemName}>{item.descricao}</Text>
                  </View>
                  <Text style={styles.avulsaValor}>{formatBRL(item.valor)}</Text>
                </AnimatedPressable>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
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
    backgroundColor: '#1A0500', borderRadius: theme.radius.lg,
    borderWidth: 1, borderColor: theme.colors.danger + '33',
    padding: theme.spacing.lg, alignItems: 'center', gap: 4,
  },
  heroValue: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.xxxl, color: theme.colors.danger },
  heroSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.lg, color: theme.colors.gold },
  linkText: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.gold },
  card: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    borderWidth: 1, borderColor: theme.colors.border, overflow: 'hidden',
  },
  empty: { color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, padding: theme.spacing.md },
  itemRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 12, paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.separator,
  },
  itemName: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  itemSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  badge: { borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 },
  paidBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badgeText: { fontFamily: theme.fonts.bodySemiBold, fontSize: 11 },
  payBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: theme.radius.full, paddingHorizontal: 10, paddingVertical: 6,
  },
  payBtnText: { fontFamily: theme.fonts.bodyBold, fontSize: 11, color: '#000' },
  catBadge: { alignSelf: 'flex-start', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginBottom: 4 },
  catText: { fontFamily: theme.fonts.bodySemiBold, fontSize: 10 },
  avulsaValor: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: theme.colors.danger },
});
