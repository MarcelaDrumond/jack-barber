import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet,
  TextInput, Alert, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { generateId } from '../../utils/uuid';
import { formatBRL } from '../../utils/currency';
import { CurrencyInput } from '../../components/CurrencyInput';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { useUIStore } from '../../store/uiStore';
import { useCashStore } from '../../store/cashStore';
import type { RootStackParamList } from '../../navigation/params';
import type { PaymentMethod, CartItemType, ServiceRow, ProductRow, SaleItemRow } from '../../store/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ModalSaleEdit'>;

const PAYMENTS: { key: PaymentMethod; label: string; color: string; icon: string }[] = [
  { key: 'PIX',      label: 'Pix',      color: theme.colors.pix,      icon: 'qr-code-outline' },
  { key: 'DINHEIRO', label: 'Dinheiro', color: theme.colors.dinheiro,  icon: 'cash-outline' },
  { key: 'CREDITO',  label: 'Crédito',  color: theme.colors.credito,  icon: 'card-outline' },
  { key: 'DEBITO',   label: 'Débito',   color: theme.colors.debito,   icon: 'card-outline' },
];

const TIPO_LABEL: Record<CartItemType, string> = {
  SERVICE: 'Serviço', PRODUCT: 'Produto', EXTRA: 'Extra',
};

interface EditableItem {
  key: string;
  dbId: string | null;
  tipo: CartItemType;
  itemId: string | null;
  descricao: string;
  quantidade: number;
  valorUnitarioCentavos: number;
}

export default function SaleEditModal({ route }: Props) {
  const nav = useNavigation();
  const { saleId } = route.params;

  const [metodo, setMetodo]         = useState<PaymentMethod>('PIX');
  const [obs, setObs]               = useState('');
  const [items, setItems]           = useState<EditableItem[]>([]);
  const [tab, setTab]               = useState<CartItemType>('SERVICE');
  const [services, setServices]     = useState<ServiceRow[]>([]);
  const [products, setProducts]     = useState<ProductRow[]>([]);
  const [extraDesc, setExtraDesc]   = useState('');
  const [extraValor, setExtraValor] = useState(0);
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);

  const removedIds = useRef<string[]>([]);
  const originalItems = useRef<EditableItem[]>([]);

  const { showToast } = useUIStore();
  const { invalidate } = useCashStore();

  useEffect(() => {
    (async () => {
      try {
        const db = getDb();
        const row = await db.getFirstAsync<{ metodo_pagamento: PaymentMethod; observacao: string | null }>(
          `SELECT metodo_pagamento, observacao FROM sales WHERE id=?`, [saleId]
        );
        if (row) {
          setMetodo(row.metodo_pagamento);
          setObs(row.observacao ?? '');
        }
        const itemRows = await db.getAllAsync<SaleItemRow>(
          `SELECT * FROM sale_items WHERE sale_id=?`, [saleId]
        );
        const mapped = itemRows.map((r) => ({
          key: r.id, dbId: r.id, tipo: r.tipo, itemId: r.item_id,
          descricao: r.descricao, quantidade: r.quantidade,
          valorUnitarioCentavos: r.valor_unitario_centavos,
        }));
        setItems(mapped);
        originalItems.current = mapped;
        const sv = await db.getAllAsync<ServiceRow>(`SELECT * FROM services WHERE ativo=1 ORDER BY nome`);
        const pr = await db.getAllAsync<ProductRow>(`SELECT * FROM products WHERE ativo=1 ORDER BY nome`);
        setServices(sv);
        setProducts(pr);
      } finally {
        setLoading(false);
      }
    })();
  }, [saleId]);

  const total = items.reduce((acc, i) => acc + i.quantidade * i.valorUnitarioCentavos, 0);

  const addItem = (tipo: 'SERVICE' | 'PRODUCT', itemId: string, descricao: string, valor: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setItems((prev) => {
      const existing = prev.find((i) => i.tipo === tipo && i.itemId === itemId);
      if (existing) {
        return prev.map((i) => (i.key === existing.key ? { ...i, quantidade: i.quantidade + 1 } : i));
      }
      return [...prev, { key: generateId(), dbId: null, tipo, itemId, descricao, quantidade: 1, valorUnitarioCentavos: valor }];
    });
  };

  const addExtra = () => {
    if (!extraDesc.trim() || extraValor === 0) return;
    setItems((prev) => [...prev, {
      key: generateId(), dbId: null, tipo: 'EXTRA', itemId: null,
      descricao: extraDesc.trim(), quantidade: 1, valorUnitarioCentavos: extraValor,
    }]);
    setExtraDesc('');
    setExtraValor(0);
  };

  const removeItem = (key: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.key === key);
      if (target?.dbId) removedIds.current.push(target.dbId);
      return prev.filter((i) => i.key !== key);
    });
  };

  const updateQty = (key: string, quantidade: number) => {
    if (quantidade <= 0) { removeItem(key); return; }
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantidade } : i)));
  };

  const handleSave = async () => {
    if (items.length === 0) {
      Alert.alert('Atenção', 'A venda precisa ter pelo menos um item.');
      return;
    }
    setSaving(true);
    try {
      const db = getDb();
      await db.withTransactionAsync(async () => {
        for (const id of removedIds.current) {
          await db.runAsync(`DELETE FROM sale_items WHERE id=?`, [id]);
        }
        for (const item of items) {
          if (item.dbId) {
            await db.runAsync(
              `UPDATE sale_items SET quantidade=?, valor_unitario_centavos=?, sync_status='pending' WHERE id=?`,
              [item.quantidade, item.valorUnitarioCentavos, item.dbId]
            );
          } else {
            await db.runAsync(
              `INSERT INTO sale_items (id, sale_id, tipo, item_id, descricao, quantidade, valor_unitario_centavos)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [generateId(), saleId, item.tipo, item.itemId, item.descricao, item.quantidade, item.valorUnitarioCentavos]
            );
          }
        }
        await db.runAsync(
          `UPDATE sales SET metodo_pagamento=?, observacao=?, total_centavos=?, sync_status='pending' WHERE id=?`,
          [metodo, obs.trim() || null, total, saleId]
        );

        // Ajusta o estoque pela diferença entre a quantidade original e a nova de cada produto
        // (em vez de só debitar de novo, senão dobraria o desconto de itens que não mudaram).
        const qtyByProduct = new Map<string, number>();
        for (const i of originalItems.current) {
          if (i.tipo === 'PRODUCT' && i.itemId) qtyByProduct.set(i.itemId, (qtyByProduct.get(i.itemId) ?? 0) - i.quantidade);
        }
        for (const i of items) {
          if (i.tipo === 'PRODUCT' && i.itemId) qtyByProduct.set(i.itemId, (qtyByProduct.get(i.itemId) ?? 0) + i.quantidade);
        }
        for (const [productId, delta] of qtyByProduct) {
          if (delta === 0) continue;
          await db.runAsync(
            `UPDATE products SET estoque_qtd = MAX(0, estoque_qtd - ?) WHERE id=?`,
            [delta, productId]
          );
        }
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      invalidate();
      showToast({ message: 'Venda atualizada.', type: 'success' });
      nav.goBack();
    } catch (e) {
      showToast({ message: 'Erro ao salvar alterações. Tente novamente.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Editar Venda</Text>
        <AnimatedPressable onPress={() => nav.goBack()} style={styles.closeBtn} haptic="light">
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </AnimatedPressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Forma de pagamento</Text>
          <View style={styles.payGrid}>
            {PAYMENTS.map((p) => (
              <AnimatedPressable
                key={p.key}
                style={[styles.payBtn, metodo === p.key && { borderColor: p.color, backgroundColor: p.color + '22' }]}
                onPress={() => setMetodo(p.key)}
                haptic="selection"
              >
                <Ionicons name={p.icon as any} size={20} color={metodo === p.key ? p.color : theme.colors.textMuted} />
                <Text style={[styles.payText, metodo === p.key && { color: p.color }]}>{p.label}</Text>
              </AnimatedPressable>
            ))}
          </View>

          <Text style={styles.label}>Observação</Text>
          <TextInput
            style={styles.input}
            value={obs}
            onChangeText={setObs}
            placeholder="Ex: cliente fidelidade, cortesia..."
            placeholderTextColor={theme.colors.textMuted}
            selectionColor={theme.colors.gold}
            multiline
          />

          <View style={styles.sectionHeader}>
            <Text style={styles.label}>Itens da venda</Text>
            <Text style={styles.sectionTotal}>{formatBRL(total)}</Text>
          </View>
          <View style={styles.itemsCard}>
            {items.length === 0 ? (
              <Text style={styles.empty}>Nenhum item. Adicione abaixo.</Text>
            ) : (
              items.map((item) => (
                <View key={item.key} style={styles.cartItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cartItemName} numberOfLines={1}>{item.descricao}</Text>
                    <Text style={styles.cartItemSub}>
                      {TIPO_LABEL[item.tipo]} · {formatBRL(item.valorUnitarioCentavos)}
                    </Text>
                  </View>
                  <View style={styles.qtyControls}>
                    <AnimatedPressable onPress={() => updateQty(item.key, item.quantidade - 1)} style={styles.qtyBtn}>
                      <Ionicons name="remove" size={16} color={theme.colors.textPrimary} />
                    </AnimatedPressable>
                    <Text style={styles.qty}>{item.quantidade}</Text>
                    <AnimatedPressable onPress={() => updateQty(item.key, item.quantidade + 1)} style={styles.qtyBtn}>
                      <Ionicons name="add" size={16} color={theme.colors.textPrimary} />
                    </AnimatedPressable>
                  </View>
                  <Text style={styles.cartItemTotal}>{formatBRL(item.quantidade * item.valorUnitarioCentavos)}</Text>
                  <AnimatedPressable onPress={() => removeItem(item.key)} style={styles.removeBtn} haptic="warning">
                    <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
                  </AnimatedPressable>
                </View>
              ))
            )}
          </View>

          <Text style={styles.label}>Adicionar item</Text>
          <View style={styles.tabBar}>
            {([['SERVICE','Serviços'],['PRODUCT','Produtos'],['EXTRA','Extra']] as const).map(([t, label]) => (
              <AnimatedPressable
                key={t} style={[styles.tab, tab === t && styles.tabActive]}
                onPress={() => setTab(t)}
                haptic="selection"
              >
                <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{label}</Text>
              </AnimatedPressable>
            ))}
          </View>

          {tab === 'EXTRA' ? (
            <View style={styles.extraForm}>
              <TextInput
                style={styles.extraInput}
                value={extraDesc}
                onChangeText={setExtraDesc}
                placeholder="Descrição (Ex: Gorjeta, Serviço especial...)"
                placeholderTextColor={theme.colors.textMuted}
                selectionColor={theme.colors.gold}
              />
              <CurrencyInput valueCentavos={extraValor} onChangeCentavos={setExtraValor} />
              <AnimatedPressable
                style={[styles.addExtraBtn, (!extraDesc.trim() || extraValor === 0) && styles.addExtraBtnDisabled]}
                disabled={!extraDesc.trim() || extraValor === 0}
                onPress={addExtra}
                haptic="light"
              >
                <Ionicons name="add-circle" size={18} color="#000" />
                <Text style={styles.addExtraBtnText}>Adicionar Item</Text>
              </AnimatedPressable>
            </View>
          ) : (
            <View style={styles.grid}>
              {(tab === 'SERVICE' ? services : products).length === 0 ? (
                <Text style={styles.empty}>Nenhum {tab === 'SERVICE' ? 'serviço' : 'produto'} ativo.</Text>
              ) : (
                (tab === 'SERVICE' ? services : products).map((item) => {
                  const isProduct = tab === 'PRODUCT';
                  const p = item as ProductRow;
                  const s = item as ServiceRow;
                  const valor = isProduct ? p.valor_venda : s.valor_padrao;
                  const zeroStock = isProduct && p.estoque_qtd === 0;
                  return (
                    <AnimatedPressable
                      key={item.id}
                      style={[styles.gridItem, zeroStock && styles.gridItemDisabled]}
                      onPress={() => { if (!zeroStock) addItem(tab as 'SERVICE' | 'PRODUCT', item.id, item.nome, valor); }}
                      disabled={zeroStock}
                    >
                      <Text style={styles.gridName} numberOfLines={2}>{item.nome}</Text>
                      <Text style={styles.gridPrice}>{formatBRL(valor)}</Text>
                      {zeroStock && <Text style={styles.zeroStock}>Sem estoque</Text>}
                    </AnimatedPressable>
                  );
                })
              )}
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatBRL(total)}</Text>
          </View>
          <AnimatedPressable
            style={[styles.btn, (saving || items.length === 0) && styles.btnDisabled]}
            onPress={handleSave}
            disabled={saving || items.length === 0}
          >
            <Text style={styles.btnText}>{saving ? 'Salvando...' : 'Salvar Alteração'}</Text>
          </AnimatedPressable>
        </View>
      </KeyboardAvoidingView>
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
  content: { padding: theme.spacing.md, gap: theme.spacing.md, paddingBottom: 32 },
  label: {
    fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary, marginBottom: 2,
  },
  payGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  payBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.radius.md, paddingHorizontal: 14, paddingVertical: 10,
  },
  payText: {
    fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textMuted,
  },
  input: {
    backgroundColor: theme.colors.bgInput, borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md, paddingVertical: 12,
    color: theme.colors.textPrimary, fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.md, minHeight: 80, textAlignVertical: 'top',
  },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4,
  },
  sectionTotal: {
    fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.gold,
  },
  itemsCard: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.sm, gap: 10,
  },
  cartItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cartItemName: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  cartItemSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    backgroundColor: theme.colors.bgInput, borderRadius: theme.radius.sm,
    width: 28, height: 28, alignItems: 'center', justifyContent: 'center',
  },
  qty: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary, minWidth: 20, textAlign: 'center' },
  cartItemTotal: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: theme.colors.gold, minWidth: 68, textAlign: 'right' },
  removeBtn: { padding: 4 },
  empty: { color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, padding: 4 },
  tabBar: { flexDirection: 'row', backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: theme.radius.md },
  tabActive: { backgroundColor: theme.colors.gold },
  tabText: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  tabTextActive: { color: '#000' },
  extraForm: { gap: 8 },
  extraInput: {
    backgroundColor: theme.colors.bgInput, borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md, paddingVertical: 10,
    color: theme.colors.textPrimary, fontFamily: theme.fonts.body, fontSize: theme.fontSize.md,
  },
  addExtraBtn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.md,
    paddingVertical: 10, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 6,
  },
  addExtraBtnDisabled: { opacity: 0.4 },
  addExtraBtnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: '#000' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridItem: {
    flexBasis: '48%', flexGrow: 1, backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.md, padding: theme.spacing.sm,
    borderWidth: 1, borderColor: theme.colors.border, minHeight: 72,
    justifyContent: 'center',
  },
  gridItemDisabled: { opacity: 0.4 },
  gridName: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  gridPrice: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.gold, marginTop: 4 },
  zeroStock: { fontFamily: theme.fonts.body, fontSize: 10, color: theme.colors.danger, marginTop: 2 },
  footer: {
    padding: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.border, gap: 10,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.md, color: theme.colors.textSecondary },
  totalValue: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.xl, color: theme.colors.gold },
  btn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 14, alignItems: 'center',
  },
  btnDisabled: { opacity: 0.5 },
  btnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: '#000' },
});
