import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation, useRoute } from '@react-navigation/native';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL } from '../../utils/currency';
import { navigateTo } from '../../navigation/navigationRef';
import { useUIStore } from '../../store/uiStore';
import { useCashStore } from '../../store/cashStore';
import type { SaleRow, SaleItemRow } from '../../store/types';

const PAY_LABEL: Record<string, string> = {
  DINHEIRO: 'Dinheiro', PIX: 'Pix', CREDITO: 'Crédito', DEBITO: 'Débito',
};
const TIPO_LABEL: Record<string, string> = {
  SERVICE: 'Serviço', PRODUCT: 'Produto', EXTRA: 'Extra',
};

export default function SaleDetailModal() {
  const nav   = useNavigation();
  const route = useRoute<any>();
  const { saleId } = route.params ?? {};

  const [sale, setSale]   = useState<SaleRow | null>(null);
  const [items, setItems] = useState<SaleItemRow[]>([]);

  const { showToast } = useUIStore();
  const { invalidate } = useCashStore();

  const load = async () => {
    if (!saleId) return;
    const db = getDb();
    const s = await db.getFirstAsync<SaleRow>(`SELECT * FROM sales WHERE id=?`, [saleId]);
    const i = await db.getAllAsync<SaleItemRow>(`SELECT * FROM sale_items WHERE sale_id=?`, [saleId]);
    setSale(s ?? null);
    setItems(i);
  };

  useEffect(() => { load(); }, [saleId]);

  const handleEdit = () => {
    navigateTo('ModalSaleEdit', { saleId });
  };

  const handleDelete = () => {
    Alert.alert(
      'Excluir venda',
      `Excluir esta venda de ${formatBRL(sale?.total_centavos ?? 0)}? Esta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            const db = getDb();
            await db.runAsync(`DELETE FROM sales WHERE id=?`, [saleId]);
            invalidate();
            showToast({ message: 'Venda excluída.', type: 'success' });
            nav.goBack();
          },
        },
      ]
    );
  };

  if (!sale) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Detalhe da Venda</Text>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Row label="Data"      value={new Date(sale.data_utc).toLocaleString('pt-BR')} />
          <Row label="Pagamento" value={PAY_LABEL[sale.metodo_pagamento]} />
          <Row label="Total"     value={formatBRL(sale.total_centavos)} highlight />
          {sale.observacao ? <Row label="Obs." value={sale.observacao} /> : null}
        </View>

        <Text style={styles.sectionTitle}>Itens</Text>
        <View style={styles.card}>
          {items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.descricao}</Text>
                <Text style={styles.itemSub}>
                  {TIPO_LABEL[item.tipo]} · {item.quantidade}x {formatBRL(item.valor_unitario_centavos)}
                </Text>
              </View>
              <Text style={styles.itemTotal}>
                {formatBRL(item.quantidade * item.valor_unitario_centavos)}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Ações */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.btnEdit} onPress={handleEdit} activeOpacity={0.8}>
          <Ionicons name="pencil-outline" size={18} color={theme.colors.gold} />
          <Text style={styles.btnEditText}>Editar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnDelete} onPress={handleDelete} activeOpacity={0.8}>
          <Ionicons name="trash-outline" size={18} color="#fff" />
          <Text style={styles.btnDeleteText}>Excluir</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, highlight && styles.rowHighlight]}>{value}</Text>
    </View>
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
  content: { padding: theme.spacing.md, gap: theme.spacing.md, paddingBottom: 16 },
  card: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    borderWidth: 1, borderColor: theme.colors.border, overflow: 'hidden',
  },
  sectionTitle: {
    fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
  },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.separator,
  },
  rowLabel: {
    fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted,
  },
  rowValue: {
    fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary,
  },
  rowHighlight: {
    color: theme.colors.gold, fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.lg,
  },
  itemRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.separator, gap: 8,
  },
  itemName: {
    fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary,
  },
  itemSub: {
    fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2,
  },
  itemTotal: {
    fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: theme.colors.gold,
  },
  actions: {
    flexDirection: 'row', gap: 12,
    padding: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  btnEdit: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderWidth: 1, borderColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 13,
  },
  btnEditText: {
    fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.gold,
  },
  btnDelete: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: theme.colors.danger, borderRadius: theme.radius.full, paddingVertical: 13,
  },
  btnDeleteText: {
    fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: '#fff',
  },
});
