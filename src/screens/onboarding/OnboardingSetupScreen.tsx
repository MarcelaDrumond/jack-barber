import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/params';
import { theme } from '../../design/theme';
import { CurrencyInput } from '../../components/CurrencyInput';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { useSettingsStore } from '../../store/settingsStore';
import { useGoalStore }     from '../../store/goalStore';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'OnboardingSetup'> };

export default function OnboardingSetupScreen({ navigation }: Props) {
  const [metaDiaria,  setMetaDiaria]  = useState(0);
  const [metaMensal,  setMetaMensal]  = useState(0);
  const [loading, setLoading] = useState(false);

  const completeOnboarding = useSettingsStore((s) => s.completeOnboarding);
  const updateMetaDiaria   = useGoalStore((s) => s.updateMetaDiaria);
  const updateMetaMensal   = useGoalStore((s) => s.updateMetaMensal);
  const loadSettings       = useSettingsStore((s) => s.loadSettings);

  const handleFinish = async () => {
    if (metaDiaria === 0 && metaMensal === 0) {
      Alert.alert('Dica', 'Defina pelo menos uma meta para acompanhar seu desempenho.');
    }
    setLoading(true);
    try {
      if (metaDiaria > 0) await updateMetaDiaria(metaDiaria);
      if (metaMensal > 0) await updateMetaMensal(metaMensal);
      await completeOnboarding();
      await loadSettings();
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Configure suas metas</Text>
        <Text style={styles.subtitle}>
          Você pode alterar isso a qualquer momento nas configurações.
        </Text>
        <View style={styles.card}>
          <CurrencyInput
            label="Meta Diária"
            valueCentavos={metaDiaria}
            onChangeCentavos={setMetaDiaria}
          />
          <Text style={styles.hint}>Quanto você quer faturar por dia?</Text>
        </View>
        <View style={styles.card}>
          <CurrencyInput
            label="Meta Mensal"
            valueCentavos={metaMensal}
            onChangeCentavos={setMetaMensal}
          />
          <Text style={styles.hint}>Quanto você quer faturar por mês?</Text>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <AnimatedPressable
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleFinish}
          disabled={loading}
        >
          <Text style={styles.btnText}>{loading ? 'Salvando...' : 'Entrar no app'}</Text>
        </AnimatedPressable>
        <AnimatedPressable onPress={handleFinish} haptic="light">
          <Text style={styles.skip}>Pular por agora</Text>
        </AnimatedPressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  content: { padding: theme.spacing.xl, gap: theme.spacing.md },
  title: { fontFamily: theme.fonts.title, fontSize: 28, color: theme.colors.gold },
  subtitle: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.md, color: theme.colors.textSecondary },
  card: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    padding: theme.spacing.md, gap: 6,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  hint: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted },
  footer: { padding: theme.spacing.xl, gap: 12 },
  btn: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 16, alignItems: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.lg, color: '#000' },
  skip: {
    textAlign: 'center', fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.sm, color: theme.colors.textMuted,
  },
});
