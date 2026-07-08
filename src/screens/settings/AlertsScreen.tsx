import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { useUIStore } from '../../store/uiStore';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { EmptyState } from '../../components/EmptyState';
import { animateListChange } from '../../utils/layoutAnimation';
import type { NotificationRow } from '../../store/types';

const TIPO_ICON: Record<string, string> = {
  CONTA: 'card-outline', META: 'flag-outline',
  BACKUP: 'cloud-download-outline', SISTEMA: 'information-circle-outline',
};
const TIPO_COLOR: Record<string, string> = {
  CONTA: theme.colors.warning, META: theme.colors.gold,
  BACKUP: theme.colors.info, SISTEMA: theme.colors.textMuted,
};

export default function AlertsScreen() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const { decrementUnread } = useUIStore();

  const load = useCallback(async () => {
    const db = getDb();
    setItems(await db.getAllAsync<NotificationRow>(
      `SELECT * FROM notifications ORDER BY data_utc DESC LIMIT 100`
    ));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const markRead = async (id: string, lida: number) => {
    if (lida === 1) return;
    await getDb().runAsync(`UPDATE notifications SET lida=1 WHERE id=?`, [id]);
    decrementUnread(1);
    animateListChange();
    load();
  };

  const markAllRead = async () => {
    const db = getDb();
    const unread = items.filter((i) => !i.lida).length;
    await db.runAsync(`UPDATE notifications SET lida=1 WHERE lida=0`);
    decrementUnread(unread);
    animateListChange();
    load();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <Text style={styles.count}>{items.filter((i) => !i.lida).length} não lidas</Text>
        <AnimatedPressable onPress={markAllRead} haptic="light">
          <Text style={styles.markAll}>Marcar todas como lidas</Text>
        </AnimatedPressable>
      </View>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState message="Sem notificações." />}
        renderItem={({ item }) => (
          <AnimatedPressable
            style={[styles.item, !item.lida && styles.itemUnread]}
            onPress={() => markRead(item.id, item.lida)}
            haptic="selection"
          >
            <View style={[styles.iconWrap, { backgroundColor: TIPO_COLOR[item.tipo] + '22' }]}>
              <Ionicons name={TIPO_ICON[item.tipo] as any} size={20} color={TIPO_COLOR[item.tipo]} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.titulo}>{item.titulo}</Text>
              <Text style={styles.mensagem} numberOfLines={2}>{item.mensagem}</Text>
              <Text style={styles.data}>{new Date(item.data_utc).toLocaleString('pt-BR')}</Text>
            </View>
            {!item.lida && <View style={styles.unreadDot} />}
          </AnimatedPressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  headerBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: theme.spacing.md, borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  count: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textSecondary },
  markAll: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.gold },
  list: { padding: theme.spacing.md, gap: 8, paddingBottom: 32 },
  empty: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted, textAlign: 'center', padding: 32 },
  item: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    padding: theme.spacing.md, flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  itemUnread: { borderColor: theme.colors.gold + '44', backgroundColor: '#111100' },
  iconWrap: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  titulo: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  mensagem: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textSecondary, marginTop: 2 },
  data: { fontFamily: theme.fonts.body, fontSize: 10, color: theme.colors.textMuted, marginTop: 4 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.gold, marginTop: 6 },
});
