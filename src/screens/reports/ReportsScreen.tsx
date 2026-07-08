import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { FadeInView } from '../../components/FadeInView';
import type { ReportsStackParamList } from '../../navigation/params';

type Nav = NativeStackNavigationProp<ReportsStackParamList>;

const ITEMS = [
  { title: 'Metas',          sub: 'Acompanhe metas diárias e mensais',      icon: 'flag-outline',          screen: 'Goals' },
  { title: 'Mapa de Calor',  sub: 'Horários e dias mais lucrativos',         icon: 'grid-outline',          screen: 'Heatmap' },
  { title: 'Relatório PDF',  sub: 'Rápido (1 pág.) ou Executivo completo',   icon: 'document-text-outline', screen: 'PDFPreview' },
];

export default function ReportsScreen() {
  const nav = useNavigation<Nav>();
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Relatórios</Text>
        <FadeInView style={{ gap: theme.spacing.md }}>
          {ITEMS.map((item) => (
            <AnimatedPressable
              key={item.screen}
              style={styles.card}
              onPress={() => (nav as any).navigate(item.screen)}
              haptic="selection"
            >
              <View style={styles.iconWrap}>
                <Ionicons name={item.icon as any} size={26} color={theme.colors.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardSub}>{item.sub}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
            </AnimatedPressable>
          ))}
        </FadeInView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  scroll: { padding: theme.spacing.md, gap: theme.spacing.md, paddingBottom: 32 },
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xxl, color: theme.colors.gold },
  card: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.lg,
    padding: theme.spacing.md, flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  iconWrap: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: theme.colors.gold + '22', alignItems: 'center', justifyContent: 'center',
  },
  cardTitle: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary },
  cardSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
});
