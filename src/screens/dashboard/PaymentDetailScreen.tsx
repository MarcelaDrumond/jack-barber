import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { formatBRL, formatPercent } from '../../utils/currency';
import { buildPeriodRange, periodLabel } from '../../utils/date';
import { navigateTo } from '../../navigation/navigationRef';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import type { RootStackParamList } from '../../navigation/params';
import type { PaymentMethod, SaleRow } from '../../store/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ModalPaymentDetail'>;

const PAYMENTS: { key: PaymentMethod; label: string; color: string; icon: string }[] = [
  { key: 'PIX',      label: 'Pix',      color: theme.colors.pix,      icon: 'qr-code-outline' },
  { key: 'DINHEIRO', label: 'Dinheiro', color: theme.colors.dinheiro, icon: 'cash-outline' },
  { key: 'CREDITO',  label: 'Crédito',  color: theme.colors.credito, icon: 'card-outline' },
  { key: 'DEBITO',   label: 'Débito',   color: theme.colors.debito,  icon: 'card-outline' },
];

interface PayRow { metodo_pagamento: PaymentMethod; total: number; count: number }

function AnimatedBar({ pct, color }: { pct: number; color: string }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: pct, duration: theme.motion.slow, useNativeDriver: false }).start();
  }, [pct, anim]);
  return (
    <View style={styles.barTrack}>
      <Animated.View
        style={[
          styles.barFill,
          { backgroundColor: color, width: anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) },
        ]}
      />
    </View>
  );
}

export default function PaymentDetailScreen({ route }: Props) {
  const nav = useNavigation();
  const { period, customPeriod, metodo } = route.params;
  const [rows, setRows] = useState<PayRow[]>([]);
  const [sales, setSales] = useState<SaleRow[]>([]);

  const load = useCallback(async () => {
    const db = getDb();
    const range = buildPeriodRange(period, customPeriod);
    const result = await db.getAllAsync<PayRow>(
      `SELECT metodo_pagamento, COALESCE(SUM(total_centavos),0) AS total, COUNT(*) AS count
       FROM sales WHERE data_utc BETWEEN ? AND ? GROUP BY metodo_pagamento`,
      [range.start, range.end]
    );
    setRows(result);

    if (metodo) {
      const saleRows = await db.getAllAsync<SaleRow>(
        `SELECT * FROM sales WHERE metodo_pagamento=? AND data_utc BETWEEN ? AND ? ORDER BY data_utc DESC`,
        [metodo, range.start, range.end]
      );
      setSales(saleRows);
    }
  }, [period, customPeriod, metodo]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const total = rows.reduce((acc, r) => acc + r.total, 0);
  const totalVendas = rows.reduce((acc, r) => acc + r.count, 0);

  if (metodo) {
    const p = PAYMENTS.find((x) => x.key === metodo)!;
    const row = rows.find((r) => r.metodo_pagamento === metodo);
    const valor = row?.total ?? 0;
    const count = row?.count ?? 0;
    const pct = total > 0 ? (valor / total) * 100 : 0;

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{p.label}</Text>
          <AnimatedPressable onPress={() => nav.goBack()} style={styles.closeBtn} haptic="light">
            <Ionicons name="close" size={24} color={theme.colors.textMuted} />
          </AnimatedPressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.subtitle}>{periodLabel(period)}</Text>
          <View style={[styles.heroCard, { borderColor: p.color + '33' }]}>
            <Text style={[styles.heroValue, { color: p.color }]}>{formatBRL(valor)}</Text>
            <Text style={styles.heroSub}>{count} venda(s) · {formatPercent(pct)} do total</Text>
          </View>

          <AnimatedPressable onPress={() => navigateTo('ModalPaymentDetail', { period, customPeriod })} haptic="light">
            <Text style={styles.linkText}>Ver todas as formas de pagamento</Text>
          </AnimatedPressable>

          <Text style={styles.sectionTitle}>Vendas</Text>
          {sales.length === 0 ? (
            <Text style={styles.empty}>Nenhuma venda com {p.label} neste período.</Text>
          ) : (
            <View style={styles.card}>
              {sales.map((s) => (
                <AnimatedPressable
                  key={s.id}
                  style={styles.saleRow}
                  onPress={() => navigateTo('ModalSaleDetail', { saleId: s.id })}
                  haptic="selection"
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.saleDate}>
                      {new Date(s.data_utc).toLocaleString('pt-BR', {
                        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
                      })}
                    </Text>
                    {s.observacao ? <Text style={styles.saleObs} numberOfLines={1}>{s.observacao}</Text> : null}
                  </View>
                  <Text style={styles.saleValor}>{formatBRL(s.total_centavos)}</Text>
                </AnimatedPressable>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Forma de Pagamento</Text>
        <AnimatedPressable onPress={() => nav.goBack()} style={styles.closeBtn} haptic="light">
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </AnimatedPressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>{periodLabel(period)}</Text>
        <View style={styles.heroCard}>
          <Text style={styles.heroValue}>{formatBRL(total)}</Text>
          <Text style={styles.heroSub}>{totalVendas} venda(s)</Text>
        </View>

        <View style={styles.card}>
          {PAYMENTS.map((p) => {
            const row = rows.find((r) => r.metodo_pagamento === p.key);
            const valor = row?.total ?? 0;
            const count = row?.count ?? 0;
            const pct = total > 0 ? (valor / total) * 100 : 0;
            return (
              <AnimatedPressable
                key={p.key}
                style={styles.row}
                onPress={() => navigateTo('ModalPaymentDetail', { period, customPeriod, metodo: p.key })}
                haptic="selection"
              >
                <View style={[styles.iconWrap, { backgroundColor: p.color + '22' }]}>
                  <Ionicons name={p.icon as any} size={20} color={p.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.rowTop}>
                    <Text style={styles.label}>{p.label}</Text>
                    <Text style={styles.value}>{formatBRL(valor)}</Text>
                  </View>
                  <AnimatedBar pct={pct} color={p.color} />
                  <Text style={styles.rowSub}>{count} venda(s) · {formatPercent(pct)}</Text>
                </View>
              </AnimatedPressable>
            );
          })}
        </View>
      </ScrollView>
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
  subtitle: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  heroCard: {
    backgroundColor: '#1A1600', borderRadius: theme.radius.lg,
    borderWidth: 1, borderColor: theme.colors.gold + '33',
    padding: theme.spacing.lg, alignItems: 'center', gap: 4,
  },
  heroValue: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.xxxl, color: theme.colors.gold },
  heroSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted },
  linkText: {
    fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm,
    color: theme.colors.gold, textAlign: 'center',
  },
  sectionTitle: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.lg, color: theme.colors.gold },
  card: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    borderWidth: 1, borderColor: theme.colors.border, overflow: 'hidden',
  },
  empty: { color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, padding: theme.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: theme.spacing.md },
  saleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 12, paddingHorizontal: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.separator,
  },
  saleDate: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  saleObs: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  saleValor: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: theme.colors.gold },
  iconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  value: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: theme.colors.textPrimary },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: theme.colors.bgInput, marginTop: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  rowSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 4 },
});
