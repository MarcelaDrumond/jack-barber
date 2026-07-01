import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, Alert, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { useUIStore } from '../../store/uiStore';
import { useCashStore } from '../../store/cashStore';
import type { RootStackParamList } from '../../navigation/params';
import type { PaymentMethod } from '../../store/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ModalSaleEdit'>;

const PAYMENTS: { key: PaymentMethod; label: string; color: string; icon: string }[] = [
  { key: 'PIX',      label: 'Pix',      color: theme.colors.pix,      icon: 'qr-code-outline' },
  { key: 'DINHEIRO', label: 'Dinheiro', color: theme.colors.dinheiro,  icon: 'cash-outline' },
  { key: 'CREDITO',  label: 'Crédito',  color: theme.colors.credito,  icon: 'card-outline' },
  { key: 'DEBITO',   label: 'Débito',   color: theme.colors.debito,   icon: 'card-outline' },
];

export default function SaleEditModal({ route }: Props) {
  const nav = useNavigation();
  const { saleId } = route.params;

  const [metodo, setMetodo]     = useState<PaymentMethod>('PIX');
  const [obs, setObs]           = useState('');
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);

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
      } finally {
        setLoading(false);
      }
    })();
  }, [saleId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const db = getDb();
      await db.runAsync(
        `UPDATE sales SET metodo_pagamento=?, observacao=?, sync_status='pending' WHERE id=?`,
        [metodo, obs.trim() || null, saleId]
      );
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      invalidate();
      showToast({ message: 'Venda atualizada.', type: 'success' });
      nav.goBack();
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Editar Venda</Text>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Forma de pagamento</Text>
        <View style={styles.payGrid}>
          {PAYMENTS.map((p) => (
            <TouchableOpacity
              key={p.key}
              style={[styles.payBtn, metodo === p.key && { borderColor: p.color, backgroundColor: p.color + '22' }]}
              onPress={() => setMetodo(p.key)}
            >
              <Ionicons name={p.icon as any} size={20} color={metodo === p.key ? p.color : theme.colors.textMuted} />
              <Text style={[styles.payText, metodo === p.key && { color: p.color }]}>{p.label}</Text>
            </TouchableOpacity>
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
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.btn, saving && styles.btnDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.btnText}>{saving ? 'Salvando...' : 'Salvar Alteração'}</Text>
        </TouchableOpacity>
      </View>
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
  footer: {
    padding: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  btn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 14, alignItems: 'center',
  },
  btnDisabled: { opacity: 0.5 },
  btnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: '#000' },
});
