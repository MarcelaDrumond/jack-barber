import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL } from '../../utils/currency';
import { navigateTo } from '../../navigation/navigationRef';
import { buildPeriodRange } from '../../utils/date';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { Skeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import type { SaleRow } from '../../store/types';

type FilterType = 'TODAY' | 'WEEK' | 'MONTH';

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'TODAY', label: 'Hoje' },
  { key: 'WEEK',  label: 'Semana' },
  { key: 'MONTH', label: 'Mês' },
];

const PAY_COLORS: Record<string, string> = {
  DINHEIRO: theme.colors.dinheiro,
  PIX:      theme.colors.pix,
  CREDITO:  theme.colors.credito,
  DEBITO:   theme.colors.debito,
};
const PAY_LABEL: Record<string, string> = {
  DINHEIRO: 'Dinheiro', PIX: 'Pix', CREDITO: 'Crédito', DEBITO: 'Débito',
};

interface SaleWithItems extends SaleRow {
  resumo: string;
}

export default function VendasScreen() {
  const [filter, setFilter] = useState<FilterType>('TODAY');
  const [sales, setSales]   = useState<SaleWithItems[]>([]);
  const [total, setTotal]   = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const db = getDb();
      const { start, end } = buildPeriodRange(filter);

      const rows = await db.getAllAsync<SaleRow>(
        `SELECT * FROM sales WHERE data_utc BETWEEN ? AND ? ORDER BY data_utc DESC`,
        [start, end]
      );

      const enriched: SaleWithItems[] = await Promise.all(
        rows.map(async (s) => {
          const items = await db.getAllAsync<{ descricao: string; quantidade: number }>(
            `SELECT descricao, quantidade FROM sale_items WHERE sale_id=? LIMIT 3`,
            [s.id]
          );
          const resumo = items.map((i) => `${i.quantidade}x ${i.descricao}`).join(', ');
          return { ...s, resumo };
        })
      );

      const soma = rows.reduce((a, s) => a + s.total_centavos, 0);
      setSales(enriched);
      setTotal(soma);
    } catch {} finally {
      setLoading(false);
    }
  }, [filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Filtro */}
      <View style={styles.filterBar}>
        {FILTERS.map((f) => (
          <AnimatedPressable
            key={f.key}
            style={[styles.filterBtn, filter === f.key && styles.filterBtnActive]}
            onPress={() => setFilter(f.key)}
            haptic="selection"
          >
            <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
              {f.label}
            </Text>
          </AnimatedPressable>
        ))}
      </View>

      {/* Total */}
      <View style={styles.totalBar}>
        <Text style={styles.totalLabel}>{sales.length} venda(s)</Text>
        <Text style={styles.totalValue}>{formatBRL(total)}</Text>
      </View>

      {loading ? (
        <View style={styles.list}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.item, { marginBottom: 8 }]}>
              <View style={styles.itemLeft}>
                <Skeleton width="40%" height={11} style={{ marginBottom: 6 }} />
                <Skeleton width="70%" height={14} />
              </View>
              <Skeleton width={60} height={18} />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={sales}
          keyExtractor={(s) => s.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState message="Nenhuma venda no período." />}
          renderItem={({ item }) => {
            const payColor = PAY_COLORS[item.metodo_pagamento] ?? theme.colors.gold;
            return (
              <AnimatedPressable
                style={styles.item}
                onPress={() => navigateTo('ModalSaleDetail', { saleId: item.id })}
                haptic="selection"
              >
                <View style={styles.itemLeft}>
                  <View style={styles.itemDateRow}>
                    <Text style={styles.itemDate}>
                      {new Date(item.data_utc).toLocaleString('pt-BR', {
                        day: '2-digit', month: '2-digit',
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: payColor + '33' }]}>
                      <Text style={[styles.badgeText, { color: payColor }]}>
                        {PAY_LABEL[item.metodo_pagamento]}
                      </Text>
                    </View>
                  </View>
                  {item.resumo ? (
                    <Text style={styles.itemResumo} numberOfLines={1}>{item.resumo}</Text>
                  ) : null}
                  {item.observacao ? (
                    <Text style={styles.itemObs} numberOfLines={1}>"{item.observacao}"</Text>
                  ) : null}
                </View>
                <Text style={styles.itemTotal}>{formatBRL(item.total_centavos)}</Text>
              </AnimatedPressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  filterBar: {
    flexDirection: 'row', margin: theme.spacing.md,
    backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.md, padding: 4,
  },
  filterBtn: {
    flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: theme.radius.sm,
  },
  filterBtnActive: { backgroundColor: theme.colors.gold },
  filterText: {
    fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
  filterTextActive: { color: '#000' },
  totalBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.sm,
  },
  totalLabel: {
    fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted,
  },
  totalValue: {
    fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.lg, color: theme.colors.gold,
  },
  list: { paddingHorizontal: theme.spacing.md, gap: 8, paddingBottom: 32 },
  empty: { alignItems: 'center', paddingTop: 64, gap: 12 },
  emptyText: {
    fontFamily: theme.fonts.body, fontSize: theme.fontSize.md, color: theme.colors.textMuted,
  },
  item: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.md, padding: theme.spacing.md,
    borderWidth: 1, borderColor: theme.colors.border, gap: 12,
  },
  itemLeft: { flex: 1, gap: 3 },
  itemDateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemDate: {
    fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted,
  },
  itemResumo: {
    fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary,
  },
  itemObs: {
    fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  itemTotal: {
    fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.gold,
  },
  badge: { borderRadius: theme.radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontFamily: theme.fonts.bodySemiBold, fontSize: 10 },
});
