import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL } from '../../utils/currency';
import { useCashStore } from '../../store/cashStore';
import { navigateTo } from '../../navigation/navigationRef';

interface VarExpenseRow {
  id: string;
  descricao: string;
  categoria: string;
  valor: number;
  data_utc: string;
}

const CAT_COLOR: Record<string, string> = {
  SUPRIMENTO: '#42A5F5',
  ALUGUEL: '#AB47BC',
  CONTA: '#FFA726',
  TRANSPORTE: '#26A69A',
  ALIMENTACAO: '#4CAF50',
  OUTROS: '#888',
};

export default function SaidasAvulsasScreen() {
  const [items, setItems] = useState<VarExpenseRow[]>([]);
  const { invalidate } = useCashStore();

  const load = useCallback(async () => {
    try {
      const db = getDb();
      const rows = await db.getAllAsync<VarExpenseRow>(
        `SELECT id, descricao, categoria, valor, data_utc
         FROM variable_expenses
         ORDER BY data_utc DESC
         LIMIT 300`
      );
      setItems(rows);
    } catch {}
  }, []);

  useFocusEffect(load);

  const handleDelete = (item: VarExpenseRow) => {
    Alert.alert(
      'Excluir saída',
      `Excluir "${item.descricao}" (${formatBRL(item.valor)})?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            const db = getDb();
            await db.runAsync(`DELETE FROM variable_expenses WHERE id=?`, [item.id]);
            invalidate();
            load();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="exit-outline" size={48} color={theme.colors.textMuted} />
            <Text style={styles.emptyText}>Nenhuma saída avulsa registrada.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const catColor = CAT_COLOR[item.categoria] ?? '#888';
          return (
            <View style={styles.item}>
              <TouchableOpacity
                style={styles.itemBody}
                onPress={() => navigateTo('ModalVariableExpenseEdit', { expenseId: item.id })}
                activeOpacity={0.7}
              >
                <View style={styles.itemLeft}>
                  <View style={[styles.catBadge, { backgroundColor: catColor + '33' }]}>
                    <Text style={[styles.catText, { color: catColor }]}>
                      {item.categoria.charAt(0) + item.categoria.slice(1).toLowerCase()}
                    </Text>
                  </View>
                  <Text style={styles.descricao} numberOfLines={1}>{item.descricao}</Text>
                  <Text style={styles.date}>
                    {new Date(item.data_utc).toLocaleString('pt-BR', {
                      day: '2-digit', month: '2-digit', year: 'numeric',
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </Text>
                </View>
                <Text style={styles.valor}>{formatBRL(item.valor)}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDelete(item)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="trash-outline" size={20} color={theme.colors.danger} />
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  list: { padding: theme.spacing.md, gap: 8, paddingBottom: 32 },
  empty: { alignItems: 'center', paddingTop: 64, gap: 12 },
  emptyText: {
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.md,
    color: theme.colors.textMuted,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  itemBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    gap: 12,
  },
  itemLeft: { flex: 1, gap: 2 },
  catBadge: {
    alignSelf: 'flex-start',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: 2,
  },
  catText: { fontFamily: theme.fonts.bodySemiBold, fontSize: 10 },
  descricao: {
    fontFamily: theme.fonts.bodyBold,
    fontSize: theme.fontSize.md,
    color: theme.colors.textPrimary,
  },
  date: {
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.xs,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  valor: {
    fontFamily: theme.fonts.bodyBold,
    fontSize: theme.fontSize.lg,
    color: theme.colors.danger,
  },
  deleteBtn: {
    padding: 14,
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.border,
  },
});
