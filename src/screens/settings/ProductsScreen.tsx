import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL } from '../../utils/currency';
import type { ProductRow } from '../../store/types';
import type { SettingsStackParamList } from '../../navigation/params';

type Nav = NativeStackNavigationProp<SettingsStackParamList>;

export default function ProductsScreen() {
  const nav  = useNavigation<Nav>();
  const [items, setItems] = useState<ProductRow[]>([]);

  const load = useCallback(async () => {
    const db = getDb();
    setItems(await db.getAllAsync<ProductRow>(`SELECT * FROM products ORDER BY nome`));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleAtivo = async (id: string, current: number) => {
    const db = getDb();
    await db.runAsync(`UPDATE products SET ativo=? WHERE id=?`, [current ? 0 : 1, id]);
    load();
  };

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="cube-outline" size={48} color={theme.colors.textMuted} />
            <Text style={styles.emptyText}>Nenhum produto cadastrado.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.item, item.estoque_qtd === 0 && styles.itemLowStock]}>
            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={styles.itemName}>{item.nome}</Text>
                {item.estoque_qtd === 0 && (
                  <View style={styles.zeroBadge}><Text style={styles.zeroBadgeText}>Sem estoque</Text></View>
                )}
              </View>
              <Text style={styles.itemSub}>
                Venda: {formatBRL(item.valor_venda)} · Custo: {formatBRL(item.custo)} · Estoque: {item.estoque_qtd}
              </Text>
            </View>
            <Switch
              value={item.ativo === 1}
              onValueChange={() => toggleAtivo(item.id, item.ativo)}
              trackColor={{ false: '#333', true: theme.colors.gold + '66' }}
              thumbColor={item.ativo ? theme.colors.gold : '#555'}
            />
            <TouchableOpacity onPress={() => nav.navigate('ProductForm', { productId: item.id })} style={styles.editBtn}>
              <Ionicons name="pencil-outline" size={18} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>
        )}
      />
      <TouchableOpacity style={styles.fab} onPress={() => nav.navigate('ProductForm', {})}>
        <Ionicons name="add" size={28} color="#000" />
      </TouchableOpacity>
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
    padding: theme.spacing.md, flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  itemLowStock: { borderColor: theme.colors.danger + '55' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemName: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary },
  zeroBadge: { backgroundColor: theme.colors.danger + '33', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  zeroBadgeText: { fontFamily: theme.fonts.body, fontSize: 10, color: theme.colors.danger },
  itemSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  editBtn: { padding: 6 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: theme.colors.gold, alignItems: 'center', justifyContent: 'center',
    elevation: 6,
  },
});
