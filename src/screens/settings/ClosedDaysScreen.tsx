import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { generateId } from '../../utils/uuid';
import { toLocalDateString, formatDisplayDate } from '../../utils/date';
import { animateListChange } from '../../utils/layoutAnimation';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { EmptyState } from '../../components/EmptyState';
import type { ClosedDayRow } from '../../store/types';

export default function ClosedDaysScreen() {
  const [days, setDays]   = useState<ClosedDayRow[]>([]);
  const [motivo, setMotivo] = useState('');

  const load = useCallback(async () => {
    const db = getDb();
    setDays(await db.getAllAsync<ClosedDayRow>(`SELECT * FROM closed_days ORDER BY data_utc DESC LIMIT 60`));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const addToday = async () => {
    const today = toLocalDateString(new Date());
    const db = getDb();
    const existing = await db.getFirstAsync(`SELECT id FROM closed_days WHERE data_utc=?`, [today]);
    if (existing) { Alert.alert('Aviso', 'Hoje já está marcado como fechado.'); return; }
    await db.runAsync(
      `INSERT INTO closed_days (id, data_utc, motivo) VALUES (?,?,?)`,
      [generateId(), today, motivo.trim() || null]
    );
    setMotivo('');
    animateListChange();
    load();
  };

  const remove = (id: string, data: string) => {
    Alert.alert('Remover', `Remover ${formatDisplayDate(data)} dos dias fechados?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: async () => {
        await getDb().runAsync(`DELETE FROM closed_days WHERE id=?`, [id]);
        animateListChange();
        load();
      }},
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.addSection}>
        <Text style={styles.sectionTitle}>Marcar hoje como fechado</Text>
        <TextInput
          style={styles.input} value={motivo} onChangeText={setMotivo}
          placeholder="Motivo (opcional)" placeholderTextColor={theme.colors.textMuted}
        />
        <AnimatedPressable style={styles.addBtn} onPress={addToday} haptic="light">
          <Ionicons name="add-circle" size={20} color="#000" />
          <Text style={styles.addBtnText}>Marcar hoje ({toLocalDateString(new Date())})</Text>
        </AnimatedPressable>
      </View>
      <FlatList
        data={days}
        keyExtractor={(d) => d.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<Text style={styles.sectionTitle}>Histórico</Text>}
        ListEmptyComponent={<EmptyState message="Nenhum dia fechado registrado." />}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <View style={styles.iconWrap}>
              <Ionicons name="calendar" size={20} color={theme.colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.date}>{formatDisplayDate(item.data_utc)}</Text>
              {item.motivo ? <Text style={styles.motivoText}>{item.motivo}</Text> : null}
            </View>
            <AnimatedPressable onPress={() => remove(item.id, item.data_utc)} style={styles.removeBtn} haptic="warning">
              <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
            </AnimatedPressable>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  addSection: {
    padding: theme.spacing.md, gap: 8,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  sectionTitle: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textSecondary },
  input: {
    backgroundColor: theme.colors.bgInput, borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md, paddingVertical: 10,
    color: theme.colors.textPrimary, fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm,
  },
  addBtn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.md,
    paddingVertical: 12, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8,
  },
  addBtnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: '#000' },
  list: { padding: theme.spacing.md, gap: 8, paddingBottom: 32 },
  empty: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted, textAlign: 'center', paddingTop: 32 },
  item: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    padding: theme.spacing.md, flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  iconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.colors.gold+'22', alignItems: 'center', justifyContent: 'center' },
  date: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary },
  motivoText: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  removeBtn: { padding: 6 },
});
