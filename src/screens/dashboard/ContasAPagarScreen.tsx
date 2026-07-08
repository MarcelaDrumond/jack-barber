import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL } from '../../utils/currency';
import { effectiveCycleStatus } from '../../utils/date';
import { useUIStore } from '../../store/uiStore';
import { animateListChange } from '../../utils/layoutAnimation';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { EmptyState } from '../../components/EmptyState';
import type { RootStackParamList } from '../../navigation/params';

type Props = NativeStackScreenProps<RootStackParamList, 'ModalContasAPagar'>;

interface CycleItem {
  cycle_id: string;
  descricao: string;
  valor_devido: number;
  data_vencimento_utc: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
}

const TABS: { key: 'OVERDUE' | 'PENDING'; label: string; color: string }[] = [
  { key: 'OVERDUE', label: 'Vencidas',  color: theme.colors.danger },
  { key: 'PENDING', label: 'Pendentes', color: theme.colors.warning },
];

export default function ContasAPagarScreen({ route }: Props) {
  const nav = useNavigation();
  const [status, setStatus] = useState<'OVERDUE' | 'PENDING'>(route.params?.status ?? 'PENDING');
  const [items, setItems]   = useState<CycleItem[]>([]);
  const { showToast } = useUIStore();

  const load = useCallback(async () => {
    const db = getDb();
    const rows = await db.getAllAsync<CycleItem>(
      `SELECT ec.id AS cycle_id, fc.descricao, ec.valor_devido, ec.data_vencimento_utc, ec.status
       FROM expense_cycles ec
       JOIN fixed_costs fc ON fc.id = ec.fixed_cost_id
       WHERE ec.status != 'PAID'
       ORDER BY ec.data_vencimento_utc ASC`
    );
    setItems(rows);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = items.filter((i) => effectiveCycleStatus(i.status, i.data_vencimento_utc) === status);
  const total = filtered.reduce((acc, i) => acc + i.valor_devido, 0);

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

  const handleDelete = (item: CycleItem) => {
    Alert.alert(
      'Excluir conta',
      `Excluir "${item.descricao}" (${formatBRL(item.valor_devido)})? Esta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await getDb().runAsync(`DELETE FROM expense_cycles WHERE id=?`, [item.cycle_id]);
            showToast({ message: 'Conta excluída.', type: 'success' });
            animateListChange();
            load();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Contas a Pagar</Text>
        <AnimatedPressable onPress={() => nav.goBack()} style={styles.closeBtn} haptic="light">
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </AnimatedPressable>
      </View>

      <View style={styles.tabBar}>
        {TABS.map((t) => (
          <AnimatedPressable
            key={t.key}
            style={[styles.tab, status === t.key && { backgroundColor: t.color }]}
            onPress={() => setStatus(t.key)}
            haptic="selection"
          >
            <Text style={[styles.tabText, status === t.key && styles.tabTextActive]}>{t.label}</Text>
          </AnimatedPressable>
        ))}
      </View>

      <View style={styles.totalBar}>
        <Text style={styles.totalLabel}>{filtered.length} conta(s)</Text>
        <Text style={styles.totalValue}>{formatBRL(total)}</Text>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.cycle_id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState message={status === 'OVERDUE' ? 'Nenhuma conta vencida.' : 'Nenhuma conta pendente.'} />
        }
        renderItem={({ item }) => (
          <View style={[styles.item, { borderLeftColor: status === 'OVERDUE' ? theme.colors.danger : theme.colors.warning }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.descricao}</Text>
              <Text style={styles.itemSub}>
                Vence: {new Date(item.data_vencimento_utc).toLocaleDateString('pt-BR')} · {formatBRL(item.valor_devido)}
              </Text>
            </View>
            <View style={styles.actions}>
              <AnimatedPressable
                style={styles.payBtn}
                onPress={() => markPaid(item.cycle_id, item.valor_devido)}
              >
                <Ionicons name="checkmark-circle" size={14} color="#000" />
                <Text style={styles.payBtnText}>Dar baixa</Text>
              </AnimatedPressable>
              <AnimatedPressable
                style={styles.deleteBtn}
                onPress={() => handleDelete(item)}
                haptic="warning"
              >
                <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
              </AnimatedPressable>
            </View>
          </View>
        )}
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
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xl, color: theme.colors.gold },
  closeBtn: { padding: 4 },
  tabBar: {
    flexDirection: 'row', margin: theme.spacing.md,
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md, padding: 4,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: theme.radius.sm },
  tabText: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  tabTextActive: { color: '#000' },
  totalBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.sm,
  },
  totalLabel: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  totalValue: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.lg, color: theme.colors.gold },
  list: { paddingHorizontal: theme.spacing.md, gap: 8, paddingBottom: 32 },
  empty: { alignItems: 'center', paddingTop: 64, gap: 12 },
  emptyText: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.md, color: theme.colors.textMuted },
  item: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    padding: theme.spacing.md, flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: theme.colors.border, borderLeftWidth: 4, gap: 12,
  },
  itemName: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary },
  itemSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  payBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: theme.colors.success, borderRadius: theme.radius.full,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  payBtnText: { fontFamily: theme.fonts.bodyBold, fontSize: 11, color: '#000' },
  deleteBtn: { padding: 6 },
});
