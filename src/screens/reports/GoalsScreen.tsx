import React, { useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { useGoalStore } from '../../store/goalStore';
import { MetaProgressBar } from '../../components/MetaProgressBar';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { formatBRL } from '../../utils/currency';
import type { ReportsStackParamList } from '../../navigation/params';

type Nav = NativeStackNavigationProp<ReportsStackParamList>;

export default function GoalsScreen() {
  const nav = useNavigation<Nav>();
  const { progress, isLoading, loadGoals } = useGoalStore();

  useFocusEffect(useCallback(() => { loadGoals(); }, [loadGoals]));

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadGoals} tintColor={theme.colors.gold} />}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Metas</Text>
          <AnimatedPressable
            style={styles.configBtn}
            onPress={() => (nav as any).navigate('TabSettings', { screen: 'GoalSettings' })}
            haptic="light"
          >
            <Text style={styles.configBtnText}>Configurar</Text>
          </AnimatedPressable>
        </View>

        {progress.metaDiaria > 0 ? (
          <MetaProgressBar
            label="Meta Diária"
            percentual={progress.percentualDiario}
            realizado={progress.realizadoHoje}
            meta={progress.metaDiaria}
            falta={progress.faltaDiario}
          />
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Nenhuma meta diária definida.</Text>
          </View>
        )}

        {progress.metaMensal > 0 ? (
          <MetaProgressBar
            label="Meta Mensal"
            percentual={progress.percentualMensal}
            realizado={progress.realizadoMes}
            meta={progress.metaMensal}
            falta={progress.faltaMensal}
          />
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Nenhuma meta mensal definida.</Text>
          </View>
        )}

        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>Desempenho do mês</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{progress.diasComMetaBatida}</Text>
              <Text style={styles.statLabel}>Dias com meta batida</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{progress.totalDiasTrabalhados}</Text>
              <Text style={styles.statLabel}>Dias trabalhados</Text>
            </View>
          </View>
          {progress.totalDiasTrabalhados > 0 && progress.diasComMetaBatida > 0 && (
            <Text style={styles.statSub}>
              {((progress.diasComMetaBatida / progress.totalDiasTrabalhados) * 100).toFixed(0)}% dos dias com meta atingida
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  scroll: { padding: theme.spacing.md, gap: theme.spacing.md, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xl, color: theme.colors.gold },
  configBtn: { backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: theme.colors.gold + '55' },
  configBtnText: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.sm, color: theme.colors.gold },
  emptyCard: { backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg, padding: theme.spacing.md, alignItems: 'center', borderWidth: 1, borderColor: theme.colors.border },
  emptyText: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  statsCard: { backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg, padding: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.border, gap: 12 },
  statsTitle: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textSecondary },
  statsRow: { flexDirection: 'row', gap: 16 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.xxxl, color: theme.colors.gold },
  statLabel: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, textAlign: 'center' },
  statSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, textAlign: 'center' },
});
