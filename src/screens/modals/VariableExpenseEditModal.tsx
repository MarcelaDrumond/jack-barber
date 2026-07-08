import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet,
  TextInput, Alert, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { CurrencyInput } from '../../components/CurrencyInput';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { getDb } from '../../db/client';
import { useUIStore } from '../../store/uiStore';
import { useCashStore } from '../../store/cashStore';
import type { RootStackParamList } from '../../navigation/params';

type Props = NativeStackScreenProps<RootStackParamList, 'ModalVariableExpenseEdit'>;

const CATEGORIAS = ['SUPRIMENTO', 'ALUGUEL', 'CONTA', 'TRANSPORTE', 'ALIMENTACAO', 'OUTROS'];

export default function VariableExpenseEditModal({ route }: Props) {
  const nav = useNavigation();
  const { expenseId } = route.params;

  const [descricao, setDescricao] = useState('');
  const [valor, setValor]         = useState(0);
  const [categoria, setCategoria] = useState('OUTROS');
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);

  const { showToast } = useUIStore();
  const { invalidate } = useCashStore();

  useEffect(() => {
    (async () => {
      try {
        const db = getDb();
        const row = await db.getFirstAsync<{
          descricao: string; valor: number; categoria: string;
        }>(`SELECT descricao, valor, categoria FROM variable_expenses WHERE id=?`, [expenseId]);
        if (row) {
          setDescricao(row.descricao);
          setValor(row.valor);
          setCategoria(row.categoria);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [expenseId]);

  const handleSave = async () => {
    if (!descricao.trim()) { Alert.alert('Atenção', 'Descrição obrigatória.'); return; }
    if (valor <= 0)        { Alert.alert('Atenção', 'Informe um valor maior que zero.'); return; }
    setSaving(true);
    try {
      const db = getDb();
      await db.runAsync(
        `UPDATE variable_expenses SET descricao=?, categoria=?, valor=?, sync_status='pending'
         WHERE id=?`,
        [descricao.trim(), categoria, valor, expenseId]
      );
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      invalidate();
      showToast({ message: 'Saída atualizada.', type: 'success' });
      nav.goBack();
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Editar Saída</Text>
        <AnimatedPressable onPress={() => nav.goBack()} style={styles.closeBtn} haptic="light">
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </AnimatedPressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.field}>
          <Text style={styles.label}>Descrição *</Text>
          <TextInput
            style={styles.input}
            value={descricao}
            onChangeText={setDescricao}
            placeholder="Ex: Recarga de gás"
            placeholderTextColor={theme.colors.textMuted}
            selectionColor={theme.colors.gold}
          />
        </View>
        <CurrencyInput label="Valor *" valueCentavos={valor} onChangeCentavos={setValor} />
        <View style={styles.field}>
          <Text style={styles.label}>Categoria</Text>
          <View style={styles.catGrid}>
            {CATEGORIAS.map((c) => (
              <AnimatedPressable
                key={c}
                style={[styles.catBtn, categoria === c && styles.catBtnActive]}
                onPress={() => setCategoria(c)}
                haptic="selection"
              >
                <Text style={[styles.catText, categoria === c && styles.catTextActive]}>
                  {c.charAt(0) + c.slice(1).toLowerCase()}
                </Text>
              </AnimatedPressable>
            ))}
          </View>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <AnimatedPressable
          style={[styles.btn, (saving || valor === 0) && styles.btnDisabled]}
          onPress={handleSave}
          disabled={saving || valor === 0}
        >
          <Text style={styles.btnText}>{saving ? 'Salvando...' : 'Salvar Alteração'}</Text>
        </AnimatedPressable>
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
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xl, color: theme.colors.danger },
  closeBtn: { padding: 4 },
  content: { padding: theme.spacing.md, gap: theme.spacing.md },
  field: { gap: 6 },
  label: {
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  input: {
    backgroundColor: theme.colors.bgInput, borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md, paddingVertical: 12,
    color: theme.colors.textPrimary, fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.md,
  },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catBtn: {
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md,
    paddingHorizontal: 12, paddingVertical: 8,
  },
  catBtnActive: {
    borderColor: theme.colors.danger,
    backgroundColor: theme.colors.danger + '22',
  },
  catText: {
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
  catTextActive: { color: theme.colors.danger },
  footer: {
    padding: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  btn: {
    backgroundColor: theme.colors.danger, borderRadius: theme.radius.full,
    paddingVertical: 14, alignItems: 'center',
  },
  btnDisabled: { opacity: 0.5 },
  btnText: {
    fontFamily: theme.fonts.bodyBold,
    fontSize: theme.fontSize.md,
    color: '#fff',
  },
});
