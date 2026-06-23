import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL } from '../../utils/currency';
import type { ServiceRow } from '../../store/types';
import type { SettingsStackParamList } from '../../navigation/params';

type Nav = NativeStackNavigationProp<SettingsStackParamList>;

export default function ServicesScreen() {
  const nav  = useNavigation<Nav>();
  const [items, setItems] = useState<ServiceRow[]>([]);

  const load = useCallback(async () => {
    const db = getDb();
    const rows = await db.getAllAsync<ServiceRow>(`SELECT * FROM services ORDER BY nome`);
    setItems(rows);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleAtivo = async (id: string, current: number) => {
    const db = getDb();
    await db.runAsync(`UPDATE services SET ativo=? WHERE id=?`, [current ? 0 : 1, id]);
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
            <Ionicons name="cut-outline" size={48} color={theme.colors.textMuted} />
            <Text style={styles.emptyText}>Nenhum serviço cadastrado.</Text>
            <Text style={styles.emptyHint}>Toque no + para adicionar.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.item}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.nome}</Text>
              <Text style={styles.itemSub}>{item.duracao_min} min · {formatBRL(item.valor_padrao)}</Text>
            </View>
            <Switch
              value={item.ativo === 1}
              onValueChange={() => toggleAtivo(item.id, item.ativo)}
              trackColor={{ false: '#333', true: theme.colors.gold + '66' }}
              thumbColor={item.ativo ? theme.colors.gold : '#555'}
            />
            <TouchableOpacity
              onPress={() => nav.navigate('ServiceForm', { serviceId: item.id })}
              style={styles.editBtn}
            >
              <Ionicons name="pencil-outline" size={18} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>
        )}
      />
      <TouchableOpacity style={styles.fab} onPress={() => nav.navigate('ServiceForm', {})}>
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
  emptyHint: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textDisabled },
  item: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    padding: theme.spacing.md, flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  itemName: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary },
  itemSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted, marginTop: 2 },
  editBtn: { padding: 6 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: theme.colors.gold, alignItems: 'center', justifyContent: 'center',
    elevation: 6,
  },
});
