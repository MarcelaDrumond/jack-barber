import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '../../design/theme';
import { useUIStore } from '../../store/uiStore';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { FadeInView } from '../../components/FadeInView';
import type { SettingsStackParamList } from '../../navigation/params';

type Nav = NativeStackNavigationProp<SettingsStackParamList>;

const ITEMS = [
  { title: 'Serviços',            sub: 'Gerenciar serviços e preços',         icon: 'cut-outline',             screen: 'Services' },
  { title: 'Produtos',            sub: 'Gerenciar produtos e estoque',         icon: 'cube-outline',            screen: 'Products' },
  { title: 'Custos Fixos',        sub: 'Aluguel, luz, água e outros',          icon: 'home-outline',            screen: 'FixedCosts' },
  { title: 'Metas',               sub: 'Definir metas diárias e mensais',      icon: 'flag-outline',            screen: 'GoalSettings' },
  { title: 'Dias Fechados',       sub: 'Marcar folgas e feriados',             icon: 'calendar-outline',        screen: 'ClosedDays' },
  { title: 'Central de Alertas',  sub: 'Notificações e avisos',               icon: 'notifications-outline',   screen: 'Alerts' },
  { title: 'Backup & Restauração',sub: 'Exportar e importar dados',            icon: 'cloud-download-outline',  screen: 'Backup' },
];

export default function SettingsScreen() {
  const nav = useNavigation<Nav>();
  const { backupReminderDue } = useUIStore();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <FadeInView style={{ gap: 8 }}>
          {ITEMS.map((item) => (
            <AnimatedPressable
              key={item.screen}
              style={styles.item}
              onPress={() => (nav as any).navigate(item.screen)}
              haptic="selection"
            >
              <View style={styles.iconWrap}>
                <Ionicons name={item.icon as any} size={18} color={theme.colors.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                <Text style={styles.itemSub}>{item.sub}</Text>
              </View>
              {item.screen === 'Backup' && backupReminderDue && (
                <View style={styles.dot} />
              )}
              <Ionicons name="chevron-forward" size={16} color={theme.colors.textMuted} />
            </AnimatedPressable>
          ))}
        </FadeInView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  scroll: { padding: theme.spacing.md, gap: 8, paddingBottom: 32 },
  item: {
    backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    paddingVertical: 10, paddingHorizontal: theme.spacing.sm, flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  iconWrap: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: theme.colors.gold + '22', alignItems: 'center', justifyContent: 'center',
  },
  itemTitle: { fontFamily: theme.fonts.bodySemiBold, fontSize: theme.fontSize.md, color: theme.colors.textPrimary },
  itemSub: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 2 },
  dot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: theme.colors.warning, marginRight: 4,
  },
});
