import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../design/theme';
import { CurrencyInput } from '../../components/CurrencyInput';
import { useGoalStore } from '../../store/goalStore';
import { AnimatedPressable } from '../../components/AnimatedPressable';

export default function GoalSettingsScreen() {
  const { progress, updateMetaDiaria, updateMetaMensal, loadGoals } = useGoalStore();
  const [diaria, setDiaria]  = useState(0);
  const [mensal, setMensal]  = useState(0);
  const [saving, setSaving]  = useState(false);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  useEffect(() => {
    setDiaria(progress.metaDiaria);
    setMensal(progress.metaMensal);
  }, [progress.metaDiaria, progress.metaMensal]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (diaria >= 0) await updateMetaDiaria(diaria);
      if (mensal >= 0) await updateMetaMensal(mensal);
      Alert.alert('Sucesso', 'Metas atualizadas!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Configurar Metas</Text>
        <Text style={styles.subtitle}>
          As metas são definidas por período. Ao salvar, a meta é aplicada ao dia/mês atual.
        </Text>
        <View style={styles.card}>
          <CurrencyInput
            label="Meta Diária"
            valueCentavos={diaria}
            onChangeCentavos={setDiaria}
          />
          <Text style={styles.hint}>Faturamento alvo por dia trabalhado.</Text>
        </View>
        <View style={styles.card}>
          <CurrencyInput
            label="Meta Mensal"
            valueCentavos={mensal}
            onChangeCentavos={setMensal}
          />
          <Text style={styles.hint}>Faturamento alvo para o mês corrente.</Text>
        </View>
        <AnimatedPressable
          style={[styles.btn, saving && styles.btnDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.btnText}>{saving ? 'Salvando...' : 'Salvar Metas'}</Text>
        </AnimatedPressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  content: { padding: theme.spacing.md, gap: theme.spacing.md, paddingBottom: 32 },
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xl, color: theme.colors.gold },
  subtitle: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted, lineHeight: 18 },
  card: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    padding: theme.spacing.md, gap: 6,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  hint: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted },
  btn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 16, alignItems: 'center', marginTop: 8,
  },
  btnDisabled: { opacity: 0.5 },
  btnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: '#000' },
});
