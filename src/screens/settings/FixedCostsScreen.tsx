import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL } from '../../utils/currency';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { EmptyState } from '../../components/EmptyState';
import { animateListChange } from '../../utils/layoutAnimation';
import { useUIStore } from '../../store/uiStore';
import type { FixedCostRow } from '../../store/types';
import type { SettingsStackParamList } from '../../navigation/params';

type Nav = NativeStackNavigationProp<SettingsStackParamList>;

export default function FixedCostsScreen() {
  const nav = useNavigation<Nav>();
  const [items, setItems] = useState<FixedCostRow[]>([]);
  const { showToast } = useUIStore();

  const load = useCallback(async () => {
    const db = getDb();
    setItems(await db.getAllAsync<FixedCostRow>(`SELECT * FROM fixed_costs ORDER BY descricao`));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleAtivo = async (id: string, current: number) => {
    await getDb().runAsync(`UPDATE fixed_costs SET ativo=? WHERE id=?`, [current ? 0 : 1, id]);
    load();
  };

  const handleDelete = (item: FixedCostRow) => {
    Alert.alert(
      'Excluir custo fixo',
      `Excluir "${item.descricao}"? Isso também apaga todo o histórico de ciclos e pagamentos deste custo. Esta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await getDb().runAsync(`DELETE FROM fixed_costs WHERE id=?`, [item.id]);
            showToast({ message: 'Custo fixo excluído.', type: 'success' });
            animateListChange();
            load();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState message="Nenhum custo fixo cadastrado." />}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName} numberOfLines={1}>{item.descricao}</Text>
              <Text style={styles.itemSub}>
                {item.tipo === 'EXACT' ? formatBRL(item.valor_padrao) : 'Valor variável'} · Vence dia {item.dia_vencimento}
              </Text>
            </View>
            <AnimatedPressable
              onPress={() => nav.navigate('ExpenseCycles', { fixedCostId: item.id })}
              style={styles.cyclesBtn}
              haptic="selection"
            >
              <Ionicons name="list-outline" size={14} color={theme.colors.gold} />
              <Text style={styles.cyclesBtnText}>Pagamentos</Text>
            </AnimatedPressable>
            <Switch
              value={item.ativo === 1}
              onValueChange={() => toggleAtivo(item.id, item.ativo)}
              trackColor={{ false: '#333', true: theme.colors.gold + '66' }}
              thumbColor={item.ativo ? theme.colors.gold : '#555'}
            />
            <AnimatedPressable onPress={() => nav.navigate('FixedCostForm', { fixedCostId: item.id })} style={styles.editBtn} haptic="light">
              <Ionicons name="pencil-outline" size={18} color={theme.colors.textMuted} />
            </AnimatedPressable>
            <AnimatedPressable onPress={() => handleDelete(item)} style={styles.deleteBtn} haptic="warning">
              <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
            </AnimatedPressable>
          </View>
        )}
      />
      <AnimatedPressable style={styles.fab} onPress={() => nav.navigate('FixedCostForm', {})} haptic="light">
        <Ionicons name="add" size={28} color="#000" />
      </AnimatedPressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  list: { padding: theme.spacing.md, gap: 8, paddingBottom: 100 },
  empty: { alignItems: 'center', paddingTop: 64, gap: 8 },
  emptyText: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textMuted },
  item: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    padding: theme.spacing.md, flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  itemName: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary },
  itemSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  cyclesBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderWidth: 1, borderColor: theme.colors.gold + '55', borderRadius: theme.radius.full,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  cyclesBtnText: { fontFamily: theme.fonts.bodySemiBold, fontSize: 11, color: theme.colors.gold },
  editBtn: { padding: 6 },
  deleteBtn: { padding: 6 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: theme.colors.gold, alignItems: 'center', justifyContent: 'center',
    elevation: 6,
  },
});
