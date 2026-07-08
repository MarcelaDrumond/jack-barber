import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CaixaStackParamList } from '../../navigation/params';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL } from '../../utils/currency';
import { navigateTo } from '../../navigation/navigationRef';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { EmptyState } from '../../components/EmptyState';
import type { SaleRow } from '../../store/types';

type Props = NativeStackScreenProps<CaixaStackParamList, 'CaixaDetail'>;

const PAY_COLORS: Record<string, string> = {
  DINHEIRO: theme.colors.dinheiro, PIX: theme.colors.pix,
  CREDITO: theme.colors.credito, DEBITO: theme.colors.debito,
};
const PAY_LABEL: Record<string, string> = {
  DINHEIRO: 'Dinheiro', PIX: 'Pix', CREDITO: 'Crédito', DEBITO: 'Débito',
};

export default function CaixaDetailScreen({ route }: Props) {
  const [sales, setSales] = useState<SaleRow[]>([]);

  useEffect(() => {
    const load = async () => {
      const db = getDb();
      const rows = await db.getAllAsync<SaleRow>(
        `SELECT * FROM sales ORDER BY data_utc DESC LIMIT 100`
      );
      setSales(rows);
    };
    load();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={sales}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState message="Nenhuma venda encontrada." />}
        renderItem={({ item }) => (
          <AnimatedPressable
            style={styles.item}
            onPress={() => navigateTo('ModalSaleDetail', { saleId: item.id })}
            haptic="selection"
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.date}>{new Date(item.data_utc).toLocaleString('pt-BR')}</Text>
              {item.observacao ? <Text style={styles.obs} numberOfLines={1}>{item.observacao}</Text> : null}
            </View>
            <View style={styles.right}>
              <Text style={styles.amount}>{formatBRL(item.total_centavos)}</Text>
              <View style={[styles.badge, { backgroundColor: PAY_COLORS[item.metodo_pagamento] + '33' }]}>
                <Text style={[styles.badgeText, { color: PAY_COLORS[item.metodo_pagamento] }]}>
                  {PAY_LABEL[item.metodo_pagamento]}
                </Text>
              </View>
            </View>
          </AnimatedPressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  list: { padding: theme.spacing.md, gap: 8, paddingBottom: 32 },
  empty: { color: theme.colors.textMuted, textAlign: 'center', fontFamily: theme.fonts.body, padding: 32 },
  item: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    padding: theme.spacing.md, flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: theme.colors.border, gap: 12,
  },
  date: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textSecondary },
  obs: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  right: { alignItems: 'flex-end', gap: 6 },
  amount: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.gold },
  badge: { borderRadius: theme.radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontFamily: theme.fonts.bodySemiBold, fontSize: 10 },
});
