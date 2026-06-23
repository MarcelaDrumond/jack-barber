import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../../navigation/params';
import { theme } from '../../design/theme';
import { CurrencyInput } from '../../components/CurrencyInput';
import { getDb } from '../../db/client';
import { generateId } from '../../utils/uuid';
import { toLocalMonthString } from '../../utils/date';

type Props = NativeStackScreenProps<SettingsStackParamList, 'FixedCostForm'>;

export default function FixedCostFormScreen({ route, navigation }: Props) {
  const fixedCostId = route.params?.fixedCostId;
  const isEdit = !!fixedCostId;

  const [descricao, setDescricao]           = useState('');
  const [tipo, setTipo]                     = useState<'EXACT' | 'VARIABLE'>('EXACT');
  const [valorPadrao, setValorPadrao]       = useState(0);
  const [hasVencimento, setHasVencimento]   = useState(false);
  const [diaVencimento, setDiaVencimento]   = useState('');
  const [diasAlerta, setDiasAlerta]         = useState('3');
  const [notifAtiva, setNotifAtiva]         = useState(true);
  const [saving, setSaving]                 = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    const load = async () => {
      const db = getDb();
      const row = await db.getFirstAsync<any>(
        `SELECT * FROM fixed_costs WHERE id=?`, [fixedCostId]
      );
      if (row) {
        setDescricao(row.descricao); setTipo(row.tipo);
        setValorPadrao(row.valor_padrao);
        if (row.dia_vencimento > 0) {
          setHasVencimento(true);
          setDiaVencimento(String(row.dia_vencimento));
        }
        setDiasAlerta(String(row.dias_antecedencia_alerta));
        setNotifAtiva(row.notificacao_ativa === 1);
      }
    };
    load();
  }, [isEdit, fixedCostId]);

  const handleSave = async () => {
    if (!descricao.trim()) { Alert.alert('Atenção', 'Descrição obrigatória.'); return; }
    setSaving(true);
    try {
      const db = getDb();
      const dia = hasVencimento ? Math.min(31, Math.max(1, parseInt(diaVencimento) || 1)) : 0;
      if (isEdit) {
        await db.runAsync(
          `UPDATE fixed_costs SET descricao=?,tipo=?,valor_padrao=?,dia_vencimento=?,
           dias_antecedencia_alerta=?,notificacao_ativa=?,
           atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now'),sync_status='pending' WHERE id=?`,
          [descricao.trim(), tipo, valorPadrao, dia, parseInt(diasAlerta)||3, notifAtiva?1:0, fixedCostId]
        );
      } else {
        const newId = generateId();
        await db.runAsync(
          `INSERT INTO fixed_costs (id,descricao,tipo,valor_padrao,dia_vencimento,dias_antecedencia_alerta,notificacao_ativa)
           VALUES (?,?,?,?,?,?,?)`,
          [newId, descricao.trim(), tipo, valorPadrao, dia, parseInt(diasAlerta)||3, notifAtiva?1:0]
        );
        // Auto-criar ciclo do mês atual para aparecer no dashboard
        const month = toLocalMonthString(new Date());
        const diaRef = dia > 0 ? dia : 28;
        const venc = `${month}-${String(diaRef).padStart(2,'0')}T00:00:00Z`;
        const existing = await db.getFirstAsync(
          `SELECT id FROM expense_cycles WHERE fixed_cost_id=? AND mes_ref=?`, [newId, month]
        );
        if (!existing) {
          await db.runAsync(
            `INSERT INTO expense_cycles (id,fixed_cost_id,mes_ref,valor_devido,data_vencimento_utc)
             VALUES (?,?,?,?,?)`,
            [generateId(), newId, month, valorPadrao, venc]
          );
        }
      }
      navigation.goBack();
    } finally { setSaving(false); }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.field}>
          <Text style={styles.label}>Descrição *</Text>
          <TextInput style={styles.input} value={descricao} onChangeText={setDescricao}
            placeholder="Ex: Aluguel" placeholderTextColor={theme.colors.textMuted} autoFocus />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Tipo</Text>
          <View style={styles.typeRow}>
            {(['EXACT', 'VARIABLE'] as const).map((t) => (
              <TouchableOpacity key={t} style={[styles.typeBtn, tipo===t && styles.typeBtnActive]} onPress={() => setTipo(t)}>
                <Text style={[styles.typeBtnText, tipo===t && styles.typeBtnTextActive]}>
                  {t === 'EXACT' ? 'Valor Fixo' : 'Valor Variável'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        {tipo === 'EXACT' && <CurrencyInput label="Valor padrão" valueCentavos={valorPadrao} onChangeCentavos={setValorPadrao} />}
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.label}>Dia de vencimento</Text>
            <Text style={styles.labelHint}>Opcional — para controle de contas</Text>
          </View>
          <Switch value={hasVencimento} onValueChange={setHasVencimento}
            trackColor={{ false: '#333', true: theme.colors.gold+'66' }}
            thumbColor={hasVencimento ? theme.colors.gold : '#555'} />
        </View>
        {hasVencimento && (
          <>
            <View style={styles.field}>
              <Text style={styles.label}>Dia do mês (1–31)</Text>
              <TextInput style={styles.input} value={diaVencimento} onChangeText={setDiaVencimento}
                keyboardType="number-pad" placeholder="Ex: 15" placeholderTextColor={theme.colors.textMuted} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Alertar X dias antes do vencimento</Text>
              <TextInput style={styles.input} value={diasAlerta} onChangeText={setDiasAlerta} keyboardType="number-pad" />
            </View>
          </>
        )}
        <View style={styles.switchRow}>
          <Text style={styles.label}>Notificação ativa</Text>
          <Switch value={notifAtiva} onValueChange={setNotifAtiva}
            trackColor={{ false: '#333', true: theme.colors.gold+'66' }}
            thumbColor={notifAtiva ? theme.colors.gold : '#555'} />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <TouchableOpacity style={[styles.saveBtn, saving && styles.disabled]} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveBtnText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
        </TouchableOpacity>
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
  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1, paddingVertical: 10, alignItems: 'center',
    borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md,
  },
  typeBtnActive: { borderColor: theme.colors.gold, backgroundColor: theme.colors.gold+'22' },
  typeBtnText: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  typeBtnTextActive: { color: theme.colors.gold },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  labelHint: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  footer: { padding: theme.spacing.md },
  saveBtn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 14, alignItems: 'center',
  },
  saveBtnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: '#000' },
  disabled: { opacity: 0.5 },
});
