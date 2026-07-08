import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../../navigation/params';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL } from '../../utils/currency';
import { generateId } from '../../utils/uuid';
import { toLocalMonthString, effectiveCycleStatus, localToISO } from '../../utils/date';
import { useUIStore } from '../../store/uiStore';
import type { ExpenseCycleRow } from '../../store/types';
import { CurrencyInput } from '../../components/CurrencyInput';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { EmptyState } from '../../components/EmptyState';
import { animateListChange } from '../../utils/layoutAnimation';

type Props = NativeStackScreenProps<SettingsStackParamList, 'ExpenseCycles'>;

const STATUS_COLOR: Record<string, string> = {
  PENDING: theme.colors.warning,
  PAID:    theme.colors.success,
  OVERDUE: theme.colors.danger,
};
const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pendente', PAID: 'Pago', OVERDUE: 'Vencida',
};

export default function ExpenseCyclesScreen({ route }: Props) {
  const { fixedCostId } = route.params;
  const [cycles, setCycles] = useState<ExpenseCycleRow[]>([]);
  const [descricao, setDescricao] = useState('');
  const { showToast } = useUIStore();

  const load = useCallback(async () => {
    const db = getDb();
    const rows = await db.getAllAsync<ExpenseCycleRow & { descricao: string }>(
      `SELECT ec.*, fc.descricao FROM expense_cycles ec
       JOIN fixed_costs fc ON fc.id = ec.fixed_cost_id
       WHERE ec.fixed_cost_id=? ORDER BY ec.mes_ref DESC`,
      [fixedCostId]
    );
    setCycles(rows);
    if (rows.length > 0) setDescricao(rows[0].descricao ?? '');
  }, [fixedCostId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Auto-create current month cycle
  const ensureCurrentCycle = async () => {
    const db = getDb();
    const month = toLocalMonthString(new Date());
    const existing = await db.getFirstAsync(
      `SELECT id FROM expense_cycles WHERE fixed_cost_id=? AND mes_ref=?`,
      [fixedCostId, month]
    );
    if (existing) { Alert.alert('Info', 'Ciclo deste mês já existe.'); return; }
    const fc = await db.getFirstAsync<{ dia_vencimento: number; valor_padrao: number }>(
      `SELECT dia_vencimento, valor_padrao FROM fixed_costs WHERE id=?`, [fixedCostId]
    );
    if (!fc) return;
    const diaRef = fc.dia_vencimento > 0 ? fc.dia_vencimento : 28;
    const [y, m] = month.split('-').map(Number);
    const venc = localToISO(y, m, diaRef, 0, 0, 0, 0);
    await db.runAsync(
      `INSERT INTO expense_cycles (id, fixed_cost_id, mes_ref, valor_devido, data_vencimento_utc)
       VALUES (?,?,?,?,?)`,
      [generateId(), fixedCostId, month, fc.valor_padrao, venc]
    );
    animateListChange();
    load();
  };

  const markPaid = async (cycleId: string, valorDevido: number) => {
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{descricao}</Text>
        <AnimatedPressable style={styles.addBtn} onPress={ensureCurrentCycle} haptic="light">
          <Ionicons name="add" size={20} color="#000" />
          <Text style={styles.addBtnText}>Mês atual</Text>
        </AnimatedPressable>
      </View>
      <FlatList
        data={cycles}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState message="Nenhum ciclo encontrado." />}
        renderItem={({ item }) => {
          const status = effectiveCycleStatus(item.status, item.data_vencimento_utc);
          return (
            <View style={[styles.item, { borderLeftColor: STATUS_COLOR[status] }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.mesRef}>{item.mes_ref}</Text>
                <Text style={styles.venc}>
                  Vence: {new Date(item.data_vencimento_utc).toLocaleDateString('pt-BR')}
                </Text>
                <Text style={styles.valor}>Devido: {formatBRL(item.valor_devido)}</Text>
                {item.status === 'PAID' && item.valor_pago > 0 && (
                  <Text style={styles.pago}>Pago: {formatBRL(item.valor_pago)}</Text>
                )}
              </View>
              <View style={styles.right}>
                <View style={[styles.badge, { backgroundColor: STATUS_COLOR[status] + '33' }]}>
                  <Text style={[styles.badgeText, { color: STATUS_COLOR[status] }]}>
                    {STATUS_LABEL[status]}
                  </Text>
                </View>
                {status !== 'PAID' && (
                  <AnimatedPressable
                    onPress={() => markPaid(item.id, item.valor_devido)}
                    style={styles.payBtn}
                  >
                    <Ionicons name="checkmark-circle" size={16} color="#000" />
                    <Text style={styles.payBtnText}>Dar baixa</Text>
                  </AnimatedPressable>
                )}
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: theme.spacing.md, borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.lg, color: theme.colors.gold },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.md,
    paddingHorizontal: 12, paddingVertical: 8,
  },
  addBtnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: '#000' },
  list: { padding: theme.spacing.md, gap: 8, paddingBottom: 32 },
  empty: { color: theme.colors.textMuted, fontFamily: theme.fonts.body, textAlign: 'center', padding: 32 },
  item: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    padding: theme.spacing.md, flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: theme.colors.border, borderLeftWidth: 4, gap: 12,
  },
  mesRef: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary },
  venc: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted },
  valor: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textSecondary, marginTop: 2 },
  pago: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.success },
  right: { alignItems: 'flex-end', gap: 8 },
  badge: { borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontFamily: theme.fonts.bodySemiBold, fontSize: 10 },
  payBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: theme.colors.success, borderRadius: theme.radius.full,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  payBtnText: { fontFamily: theme.fonts.bodyBold, fontSize: 11, color: '#000' },
});
