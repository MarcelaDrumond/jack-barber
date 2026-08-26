import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../../navigation/params';
import { theme } from '../../design/theme';
import { CurrencyInput } from '../../components/CurrencyInput';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { getDb } from '../../db/client';
import { generateId } from '../../utils/uuid';

type Props = NativeStackScreenProps<SettingsStackParamList, 'ProductForm'>;

export default function ProductFormScreen({ route, navigation }: Props) {
  const productId = route.params?.productId;
  const isEdit = !!productId;

  const [nome, setNome]           = useState('');
  const [custo, setCusto]         = useState(0);
  const [valorVenda, setValorVenda] = useState(0);
  const [estoque, setEstoque]     = useState('0');
  const [saving, setSaving]       = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    const load = async () => {
      const db = getDb();
      const row = await db.getFirstAsync<{ nome: string; custo: number; valor_venda: number; estoque_qtd: number }>(
        `SELECT nome, custo, valor_venda, estoque_qtd FROM products WHERE id=?`, [productId]
      );
      if (row) {
        setNome(row.nome); setCusto(row.custo);
        setValorVenda(row.valor_venda); setEstoque(String(row.estoque_qtd));
      }
    };
    load();
  }, [isEdit, productId]);

  const handleSave = async () => {
    if (!nome.trim()) { Alert.alert('Atenção', 'Nome é obrigatório.'); return; }
    setSaving(true);
    try {
      const db = getDb();
      if (isEdit) {
        await db.runAsync(
          `UPDATE products SET nome=?, custo=?, valor_venda=?, estoque_qtd=?,
           atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now'), sync_status='pending' WHERE id=?`,
          [nome.trim(), custo, valorVenda, parseInt(estoque) || 0, productId]
        );
      } else {
        await db.runAsync(
          `INSERT INTO products (id, nome, custo, valor_venda, estoque_qtd) VALUES (?,?,?,?,?)`,
          [generateId(), nome.trim(), custo, valorVenda, parseInt(estoque) || 0]
        );
      }
      navigation.goBack();
    } finally { setSaving(false); }
  };

  const handleDelete = () => {
    if (!productId) return;
    Alert.alert('Excluir produto', 'Tem certeza?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        await getDb().runAsync(`DELETE FROM products WHERE id=?`, [productId]);
        navigation.goBack();
      }},
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.field}>
          <Text style={styles.label}>Nome do produto *</Text>
          <TextInput style={styles.input} value={nome} onChangeText={setNome}
            placeholder="Ex: Pomada modeladora" placeholderTextColor={theme.colors.textMuted}
            autoFocus selectionColor={theme.colors.gold} />
        </View>
        <CurrencyInput label="Custo (compra)" valueCentavos={custo} onChangeCentavos={setCusto} />
        <CurrencyInput label="Valor de venda" valueCentavos={valorVenda} onChangeCentavos={setValorVenda} />
        <View style={styles.field}>
          <Text style={styles.label}>Quantidade em estoque</Text>
          <TextInput style={styles.input} value={estoque} onChangeText={setEstoque}
            keyboardType="number-pad" selectionColor={theme.colors.gold} />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        {isEdit && (
          <AnimatedPressable style={styles.deleteBtn} onPress={handleDelete} haptic="warning">
            <Text style={styles.deleteBtnText}>Excluir</Text>
          </AnimatedPressable>
        )}
        <AnimatedPressable style={[styles.saveBtn, saving && styles.disabled]} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
        </AnimatedPressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  content: { padding: theme.spacing.md, gap: theme.spacing.md },
  field: { gap: 6 },
  label: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textSecondary },
  input: {
    backgroundColor: theme.colors.bgInput, borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md, paddingVertical: 12,
    color: theme.colors.textPrimary, fontFamily: theme.fonts.body, fontSize: theme.fontSize.md,
  },
  footer: { padding: theme.spacing.md, flexDirection: 'row', gap: 10 },
  saveBtn: {
    flex: 1, backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 14, alignItems: 'center',
  },
  saveBtnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: '#000' },
  disabled: { opacity: 0.5 },
  deleteBtn: {
    borderWidth: 1, borderColor: theme.colors.danger, borderRadius: theme.radius.full,
    paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center',
  },
  deleteBtnText: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.danger },
});
