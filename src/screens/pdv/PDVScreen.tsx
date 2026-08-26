import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TextInput, ScrollView, KeyboardAvoidingView, Platform, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { useUIStore }  from '../../store/uiStore';
import { useCashStore } from '../../store/cashStore';
import { useGoalStore } from '../../store/goalStore';
import { getDb }       from '../../db/client';
import { generateId }  from '../../utils/uuid';
import { formatBRL }   from '../../utils/currency';
import { CurrencyInput } from '../../components/CurrencyInput';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { openVariableExpenseModal } from '../../navigation/navigationRef';
import type { ServiceRow, ProductRow, PaymentMethod } from '../../store/types';
import type { PDVStackParamList } from '../../navigation/params';

const PAYMENTS: { key: PaymentMethod; label: string; color: string; icon: string }[] = [
  { key: 'PIX',      label: 'Pix',     color: theme.colors.pix,     icon: 'qr-code-outline' },
  { key: 'DINHEIRO', label: 'Dinheiro',color: theme.colors.dinheiro, icon: 'cash-outline' },
  { key: 'CREDITO',  label: 'Crédito', color: theme.colors.credito, icon: 'card-outline' },
  { key: 'DEBITO',   label: 'Débito',  color: theme.colors.debito,  icon: 'card-outline' },
];

type Nav = NativeStackNavigationProp<PDVStackParamList, 'PDVIndex'>;

export default function PDVScreen() {
  const nav = useNavigation<Nav>();
  const [tab, setTab] = useState<'SERVICE' | 'PRODUCT' | 'EXTRA'>('SERVICE');
  const [extraDesc, setExtraDesc] = useState('');
  const [extraValor, setExtraValor] = useState(0);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [obsText, setObsText]   = useState('');
  const [saving, setSaving]     = useState(false);

  const { cart, pdvSelectedPayment, addToCart, removeFromCart, updateCartQty,
          clearCart, setPdvPayment, cartTotal, showToast } = useUIStore();
  const { loadSummary } = useCashStore();
  const { loadGoals }   = useGoalStore();

  const loadItems = useCallback(async () => {
    const db = getDb();
    const sv = await db.getAllAsync<ServiceRow>(`SELECT * FROM services WHERE ativo=1 ORDER BY nome`);
    const pr = await db.getAllAsync<ProductRow>(`SELECT * FROM products WHERE ativo=1 ORDER BY nome`);
    setServices(sv);
    setProducts(pr);
  }, []);

  useFocusEffect(useCallback(() => { loadItems(); }, [loadItems]));

  const total = cartTotal();
  const selectedPayment = PAYMENTS.find((p) => p.key === pdvSelectedPayment)!;

  const handleRegister = async () => {
    if (cart.length === 0) {
      showToast({ message: 'Adicione pelo menos um item ao carrinho.', type: 'warning' });
      return;
    }
    setSaving(true);
    try {
      const db = getDb();
      const saleId = generateId();
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          `INSERT INTO sales (id, total_centavos, metodo_pagamento, observacao)
           VALUES (?, ?, ?, ?)`,
          [saleId, total, pdvSelectedPayment, obsText || null]
        );
        for (const item of cart) {
          await db.runAsync(
            `INSERT INTO sale_items (id, sale_id, tipo, item_id, descricao, quantidade, valor_unitario_centavos)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [generateId(), saleId, item.tipo, item.itemId ?? null, item.descricao, item.quantidade, item.valorUnitarioCentavos]
          );
          if (item.tipo === 'PRODUCT' && item.itemId) {
            await db.runAsync(
              `UPDATE products SET estoque_qtd = MAX(0, estoque_qtd - ?) WHERE id=?`,
              [item.quantidade, item.itemId]
            );
          }
        }
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      clearCart();
      setObsText('');
      await loadSummary();
      await loadGoals();
      nav.navigate('SaleSuccess', { saleId, totalCentavos: total });
    } catch (e) {
      showToast({ message: 'Erro ao registrar venda. Tente novamente.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>PDV</Text>
          <View style={styles.headerActions}>
            <AnimatedPressable style={styles.fabExpense} onPress={() => nav.navigate('Vendas')} haptic="light">
              <Ionicons name="receipt-outline" size={22} color={theme.colors.gold} />
              <Text style={[styles.fabLabel, { color: theme.colors.gold }]}>Vendas</Text>
            </AnimatedPressable>
            <AnimatedPressable style={styles.fabExpense} onPress={openVariableExpenseModal} haptic="light">
              <Ionicons name="remove-circle-outline" size={22} color={theme.colors.danger} />
              <Text style={styles.fabLabel}>Saída</Text>
            </AnimatedPressable>
          </View>
        </View>

        {/* Tab Serviços / Produtos / Extra */}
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
              onPress={() => {
                addToCart({ tipo: 'EXTRA', descricao: extraDesc.trim(), quantidade: 1, valorUnitarioCentavos: extraValor });
                setExtraDesc('');
                setExtraValor(0);
              }}
            >
              <Ionicons name="add-circle" size={18} color="#000" />
              <Text style={styles.addExtraBtnText}>Adicionar ao Carrinho</Text>
            </AnimatedPressable>
          </View>
        ) : (
          <FlatList<ServiceRow | ProductRow>
            data={tab === 'SERVICE' ? services : products}
            keyExtractor={(i) => i.id}
            numColumns={2}
            contentContainerStyle={styles.grid}
            style={{ flexShrink: 1, flexGrow: 0, maxHeight: 240 }}
            ListEmptyComponent={
              <Text style={styles.empty}>Nenhum {tab === 'SERVICE' ? 'serviço' : 'produto'} ativo.</Text>
            }
            renderItem={({ item }) => {
              const isProduct = tab === 'PRODUCT';
              const p = item as ProductRow;
              const s = item as ServiceRow;
              const valor = isProduct ? p.valor_venda : s.valor_padrao;
              const zeroStock = isProduct && p.estoque_qtd === 0;
              return (
                <AnimatedPressable
                  style={[styles.gridItem, zeroStock && styles.gridItemDisabled]}
                  onPress={() => {
                    if (zeroStock) return;
                    addToCart({ tipo: tab as 'SERVICE' | 'PRODUCT', itemId: item.id, descricao: item.nome, quantidade: 1, valorUnitarioCentavos: valor });
                  }}
                  disabled={zeroStock}
                >
                  <Text style={styles.gridName} numberOfLines={2}>{item.nome}</Text>
                  <Text style={styles.gridPrice}>{formatBRL(valor)}</Text>
                  {zeroStock && <Text style={styles.zeroStock}>Sem estoque</Text>}
                </AnimatedPressable>
              );
            }}
          />
        )}

        {/* Cart */}
        <ScrollView style={styles.cart} contentContainerStyle={styles.cartContent}>
          {cart.length === 0 ? (
            <Text style={styles.cartEmpty}>Carrinho vazio — toque nos itens acima</Text>
          ) : (
            cart.map((item) => (
              <View key={item.cartId} style={styles.cartItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cartItemName}>{item.descricao}</Text>
                  <Text style={styles.cartItemPrice}>{formatBRL(item.valorUnitarioCentavos)}</Text>
                </View>
                <View style={styles.qtyControls}>
                  <AnimatedPressable onPress={() => updateCartQty(item.cartId, item.quantidade - 1)} style={styles.qtyBtn}>
                    <Ionicons name="remove" size={16} color={theme.colors.textPrimary} />
                  </AnimatedPressable>
                  <Text style={styles.qty}>{item.quantidade}</Text>
                  <AnimatedPressable onPress={() => updateCartQty(item.cartId, item.quantidade + 1)} style={styles.qtyBtn}>
                    <Ionicons name="add" size={16} color={theme.colors.textPrimary} />
                  </AnimatedPressable>
                </View>
                <Text style={styles.cartItemTotal}>{formatBRL(item.valorUnitarioCentavos * item.quantidade)}</Text>
              </View>
            ))
          )}
          {/* Observação */}
          <TextInput
            style={styles.obs}
            placeholder="Observação (opcional)"
            placeholderTextColor={theme.colors.textMuted}
            value={obsText}
            onChangeText={setObsText}
          />
        </ScrollView>

        {/* Pagamento */}
        <View style={styles.paymentSection}>
          <View style={styles.paymentRow}>
            {PAYMENTS.map((p) => (
              <AnimatedPressable
                key={p.key}
                style={[styles.paymentCard, pdvSelectedPayment === p.key && { borderColor: p.color, backgroundColor: p.color + '22' }]}
                onPress={() => setPdvPayment(p.key)}
                haptic="selection"
              >
                <Ionicons name={p.icon as any} size={20} color={pdvSelectedPayment === p.key ? p.color : theme.colors.textMuted} />
                <Text style={[styles.paymentLabel, pdvSelectedPayment === p.key && { color: p.color }]}>{p.label}</Text>
              </AnimatedPressable>
            ))}
          </View>
        </View>

        {/* Registrar */}
        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatBRL(total)}</Text>
          </View>
          <AnimatedPressable
            style={[styles.registerBtn, (saving || cart.length === 0) && styles.registerBtnDisabled]}
            onPress={handleRegister}
            disabled={saving || cart.length === 0}
          >
            <Ionicons name="checkmark-circle" size={22} color="#000" />
            <Text style={styles.registerBtnText}>{saving ? 'Registrando...' : 'Registrar Venda'}</Text>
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
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  headerTitle: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xl, color: theme.colors.gold },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  fabExpense: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  fabLabel: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.danger },
  tabBar: { flexDirection: 'row', backgroundColor: theme.colors.bgSecondary, margin: 12, borderRadius: theme.radius.md },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: theme.radius.md },
  tabActive: { backgroundColor: theme.colors.gold },
  tabText: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  tabTextActive: { color: '#000' },
  grid: { paddingHorizontal: 12, gap: 8 },
  gridItem: {
    flex: 1, margin: 4, backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.md, padding: theme.spacing.sm,
    borderWidth: 1, borderColor: theme.colors.border, minHeight: 72,
    justifyContent: 'center',
  },
  gridItemDisabled: { opacity: 0.4 },
  gridName: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  gridPrice: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.gold, marginTop: 4 },
  zeroStock: { fontFamily: theme.fonts.body, fontSize: 10, color: theme.colors.danger, marginTop: 2 },
  empty: { color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, padding: 16 },
  extraForm: {
    paddingHorizontal: 12, paddingVertical: 8, gap: 8,
    flexShrink: 1, flexGrow: 0, minHeight: 160,
  },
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
  cart: { flex: 1, borderTopWidth: 1, borderTopColor: theme.colors.border },
  cartContent: { padding: 12, gap: 8 },
  cartEmpty: { color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, textAlign: 'center', paddingVertical: 16 },
  cartItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cartItemName: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  cartItemPrice: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    backgroundColor: theme.colors.bgInput, borderRadius: theme.radius.sm,
    width: 28, height: 28, alignItems: 'center', justifyContent: 'center',
  },
  qty: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary, minWidth: 20, textAlign: 'center' },
  cartItemTotal: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: theme.colors.gold, minWidth: 70, textAlign: 'right' },
  obs: {
    backgroundColor: theme.colors.bgInput, borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.sm, paddingVertical: 10,
    color: theme.colors.textPrimary, fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm,
    marginTop: 4,
  },
  paymentSection: { borderTopWidth: 1, borderTopColor: theme.colors.border, paddingVertical: 8 },
  paymentRow: { flexDirection: 'row', paddingHorizontal: 12, gap: 8 },
  paymentCard: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderWidth: 1.5, borderColor: theme.colors.border,
    borderRadius: theme.radius.md, paddingHorizontal: 8, paddingVertical: 8,
  },
  paymentLabel: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  footer: {
    padding: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.border,
    gap: 10,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.md, color: theme.colors.textSecondary },
  totalValue: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.xl, color: theme.colors.gold },
  registerBtn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 14, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8,
  },
  registerBtnDisabled: { opacity: 0.5 },
  registerBtnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: '#000' },
});
