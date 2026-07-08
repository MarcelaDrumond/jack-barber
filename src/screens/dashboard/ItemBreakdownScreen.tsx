import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL, formatPercent } from '../../utils/currency';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { EmptyState } from '../../components/EmptyState';
import { buildPeriodRange, periodLabel, previousPeriodRange } from '../../utils/date';
import type { RootStackParamList } from '../../navigation/params';

type Props = NativeStackScreenProps<RootStackParamList, 'ModalItemBreakdown'>;

interface ItemRow {
  descricao: string;
  qtd: number;
  total: number;
}

const TIPO_TITLE: Record<string, string> = {
  SERVICE: 'Serviços', PRODUCT: 'Produtos', EXTRA: 'Extras',
};

const COMPARISON_LABEL: Record<string, string> = {
  TODAY: 'vs. ontem', WEEK: 'vs. semana passada', MONTH: 'vs. mês passado',
};

export default function ItemBreakdownScreen({ route }: Props) {
  const nav = useNavigation();
  const { tipo, period, customPeriod } = route.params;
  const [items, setItems] = useState<ItemRow[]>([]);
  const [prevTotal, setPrevTotal] = useState<number | null>(null);

  const load = useCallback(async () => {
    const db = getDb();
    const range = buildPeriodRange(period, customPeriod);
    const rows = await db.getAllAsync<ItemRow>(
      `SELECT si.descricao,
              CAST(SUM(si.quantidade) AS INTEGER) AS qtd,
              CAST(SUM(si.quantidade * si.valor_unitario_centavos) AS INTEGER) AS total
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       WHERE si.tipo = ? AND s.data_utc BETWEEN ? AND ?
       GROUP BY si.descricao
       ORDER BY total DESC`,
      [tipo, range.start, range.end]
    );
    setItems(rows);

    const prevRange = previousPeriodRange(period);
    if (prevRange) {
      const prevRow = await db.getFirstAsync<{ total: number }>(
        `SELECT COALESCE(SUM(si.quantidade * si.valor_unitario_centavos),0) AS total
         FROM sale_items si JOIN sales s ON s.id = si.sale_id
         WHERE si.tipo = ? AND s.data_utc BETWEEN ? AND ?`,
        [tipo, prevRange.start, prevRange.end]
      );
      setPrevTotal(prevRow?.total ?? 0);
    } else {
      setPrevTotal(null);
    }
  }, [tipo, period, customPeriod]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const totalValor = items.reduce((acc, i) => acc + i.total, 0);
  const totalQtd   = items.reduce((acc, i) => acc + i.qtd, 0);

  let comparison: { text: string; positive: boolean } | null = null;
  if (prevTotal !== null) {
    if (prevTotal > 0) {
      const pct = ((totalValor - prevTotal) / prevTotal) * 100;
      comparison = { text: `${pct >= 0 ? '+' : ''}${formatPercent(pct)} ${COMPARISON_LABEL[period] ?? ''}`, positive: pct >= 0 };
    } else if (totalValor > 0) {
      comparison = { text: `Novo ${COMPARISON_LABEL[period] ?? ''}`, positive: true };
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{TIPO_TITLE[tipo]}</Text>
        <AnimatedPressable onPress={() => nav.goBack()} style={styles.closeBtn} haptic="light">
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </AnimatedPressable>
      </View>

      <View style={styles.summaryBar}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryNum}>{totalQtd}</Text>
          <Text style={styles.summaryLabel}>Unidades vendidas</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryNum, { color: theme.colors.gold }]}>{formatBRL(totalValor)}</Text>
          <Text style={styles.summaryLabel}>{periodLabel(period)}</Text>
        </View>
      </View>
      {comparison && (
        <Text style={[styles.comparison, { color: comparison.positive ? theme.colors.success : theme.colors.danger }]}>
          {comparison.text}
        </Text>
      )}

      <FlatList
        data={items}
        keyExtractor={(i) => i.descricao}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState message="Nenhum item vendido neste período." />}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.descricao}</Text>
              <Text style={styles.itemSub}>{item.qtd}x vendido(s) · {formatBRL(Math.round(item.total / item.qtd))} un.</Text>
            </View>
            <Text style={styles.itemTotal}>{formatBRL(item.total)}</Text>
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
  summaryBar: { flexDirection: 'row', margin: theme.spacing.md, gap: 8 },
  summaryItem: {
    flex: 1, backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.sm, alignItems: 'center',
  },
  summaryNum: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.lg, color: theme.colors.textPrimary },
  summaryLabel: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2, textAlign: 'center' },
  comparison: {
    fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm,
    textAlign: 'center', marginHorizontal: theme.spacing.md, marginTop: -8,
  },
  list: { paddingHorizontal: theme.spacing.md, gap: 8, paddingBottom: 32 },
  empty: { alignItems: 'center', paddingTop: 64, gap: 12 },
  emptyText: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.md, color: theme.colors.textMuted },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    padding: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.border,
  },
  itemName: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  itemSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  itemTotal: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: theme.colors.gold },
});
