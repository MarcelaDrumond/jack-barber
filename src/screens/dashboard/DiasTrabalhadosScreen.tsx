import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL } from '../../utils/currency';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { EmptyState } from '../../components/EmptyState';
import {
  toLocalDateString, toLocalMonthString, dayRange, formatDisplayDate, periodLabel,
} from '../../utils/date';
import type { RootStackParamList } from '../../navigation/params';
import type { PeriodType } from '../../store/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ModalDiasTrabalhados'>;

interface DayItem {
  date: string;
  total: number;
  closed: boolean;
  motivo: string | null;
}

/** Datas locais (mais recente primeiro) cobertas pelo período, sem incluir dias futuros. */
function datesForPeriod(period: PeriodType): string[] {
  const now = new Date();
  const todayStr = toLocalDateString(now);

  if (period === 'TODAY') return [todayStr];

  if (period === 'WEEK') {
    const day = now.getDay(); // 0=Dom
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + mondayOffset);
    const dates: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const ds = toLocalDateString(d);
      if (ds <= todayStr) dates.push(ds);
    }
    return dates.reverse();
  }

  // MONTH (e fallback para CUSTOM, já que esta tela não expõe período customizado)
  const month = toLocalMonthString(now);
  const dates: string[] = [];
  for (let d = 1; d <= now.getDate(); d++) {
    dates.push(`${month}-${String(d).padStart(2, '0')}`);
  }
  return dates.reverse();
}

export default function DiasTrabalhadosScreen({ route }: Props) {
  const nav = useNavigation();
  const { period } = route.params;
  const [days, setDays] = useState<DayItem[]>([]);

  const load = useCallback(async () => {
    const db = getDb();
    const dates = datesForPeriod(period);
    const oldest = dates[dates.length - 1];
    const newest = dates[0];
    const queryRange = { start: dayRange(oldest).start, end: dayRange(newest).end };

    const salesRows = await db.getAllAsync<{ dia: string; total: number }>(
      `SELECT date(data_utc,'localtime') AS dia, SUM(total_centavos) AS total
       FROM sales WHERE data_utc BETWEEN ? AND ? GROUP BY dia`,
      [queryRange.start, queryRange.end]
    );
    const revenueMap = new Map(salesRows.map((r) => [r.dia, r.total]));

    const closedRows = await db.getAllAsync<{ data_utc: string; motivo: string | null }>(
      `SELECT data_utc, motivo FROM closed_days WHERE data_utc BETWEEN ? AND ?`,
      [oldest, newest]
    );
    const closedMap = new Map(closedRows.map((r) => [r.data_utc, r.motivo]));

    setDays(dates.map((dateStr) => ({
      date: dateStr,
      total: revenueMap.get(dateStr) ?? 0,
      closed: closedMap.has(dateStr),
      motivo: closedMap.get(dateStr) ?? null,
    })));
  }, [period]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const worked = days.filter((d) => !d.closed);
  const closed = days.filter((d) => d.closed);
  const totalPeriodo = days.reduce((acc, d) => acc + d.total, 0);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Dias Trabalhados</Text>
        <AnimatedPressable onPress={() => nav.goBack()} style={styles.closeBtn} haptic="light">
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </AnimatedPressable>
      </View>

      <View style={styles.summaryBar}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNum}>{worked.length}</Text>
          <Text style={styles.summaryLabel}>Trabalhados</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNum}>{closed.length}</Text>
          <Text style={styles.summaryLabel}>Fechados</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryNum, { color: theme.colors.gold }]}>{formatBRL(totalPeriodo)}</Text>
          <Text style={styles.summaryLabel}>{periodLabel(period)}</Text>
        </View>
      </View>

      <FlatList
        data={days}
        keyExtractor={(d) => d.date}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState message="Nenhum dia registrado ainda." />}
        renderItem={({ item }) => (
          <View style={[styles.item, item.closed && styles.itemClosed]}>
            <Ionicons
              name={item.closed ? 'lock-closed' : 'sunny'}
              size={18}
              color={item.closed ? theme.colors.textMuted : theme.colors.success}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.itemDate}>{formatDisplayDate(item.date)}</Text>
              {item.closed && item.motivo ? <Text style={styles.itemMotivo}>{item.motivo}</Text> : null}
            </View>
            <Text style={[styles.itemValor, item.closed && styles.itemValorMuted]}>
              {item.closed ? 'Fechado' : formatBRL(item.total)}
            </Text>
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
  summaryBar: {
    flexDirection: 'row', margin: theme.spacing.md, gap: 8,
  },
  summaryItem: {
    flex: 1, backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.sm, alignItems: 'center',
  },
  summaryNum: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.lg, color: theme.colors.textPrimary },
  summaryLabel: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2, textAlign: 'center' },
  list: { paddingHorizontal: theme.spacing.md, gap: 8, paddingBottom: 32 },
  empty: { color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, textAlign: 'center', padding: 32 },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    padding: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.border,
  },
  itemClosed: { opacity: 0.6 },
  itemDate: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  itemMotivo: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  itemValor: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: theme.colors.gold },
  itemValorMuted: { color: theme.colors.textMuted },
});
