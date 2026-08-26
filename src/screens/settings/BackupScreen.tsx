import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { useUIStore } from '../../store/uiStore';
import { AnimatedPressable } from '../../components/AnimatedPressable';

export default function BackupScreen() {
  const [loading, setLoading] = useState(false);
  const { markBackupDone, lastBackupUtc } = useUIStore();

  const handleExport = async () => {
    setLoading(true);
    try {
      const db = getDb();
      const [services, products, fixedCosts, sales, saleItems, varExpenses, goals, closedDays, cycles, notifications, settings] = await Promise.all([
        db.getAllAsync('SELECT * FROM services'),
        db.getAllAsync('SELECT * FROM products'),
        db.getAllAsync('SELECT * FROM fixed_costs'),
        db.getAllAsync('SELECT * FROM sales'),
        db.getAllAsync('SELECT * FROM sale_items'),
        db.getAllAsync('SELECT * FROM variable_expenses'),
        db.getAllAsync('SELECT * FROM goals'),
        db.getAllAsync('SELECT * FROM closed_days'),
        db.getAllAsync('SELECT * FROM expense_cycles'),
        db.getAllAsync('SELECT * FROM notifications'),
        db.getAllAsync('SELECT * FROM settings'),
      ]);

      const backup = {
        version: 1,
        exportedAt: new Date().toISOString(),
        data: { services, products, fixedCosts, sales, saleItems, varExpenses, goals, closedDays, cycles, notifications, settings },
      };

      const filename = `jack-barber-backup-${new Date().toISOString().substring(0,10)}.json`;
      const path = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(path, JSON.stringify(backup, null, 2));
      await Sharing.shareAsync(path, { mimeType: 'application/json', dialogTitle: 'Salvar Backup' });
      await markBackupDone();
    } catch (e) {
      Alert.alert('Erro', 'Não foi possível exportar o backup.');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
      if (result.canceled || !result.assets?.[0]) return;

      Alert.alert(
        'Restaurar backup',
        'Isso sobrescreverá todos os dados atuais. Tem certeza?',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Restaurar', style: 'destructive', onPress: async () => {
            setLoading(true);
            try {
              const content = await FileSystem.readAsStringAsync(result.assets[0].uri);
              const parsed = JSON.parse(content);
              if (!parsed.data || parsed.version !== 1) {
                Alert.alert('Erro', 'Arquivo de backup inválido.'); return;
              }
              const { data } = parsed;
              const db = getDb();
              await db.withTransactionAsync(async () => {
                await db.runAsync('DELETE FROM sale_items');
                await db.runAsync('DELETE FROM sales');
                await db.runAsync('DELETE FROM expense_cycles');
                await db.runAsync('DELETE FROM fixed_costs');
                await db.runAsync('DELETE FROM services');
                await db.runAsync('DELETE FROM products');
                await db.runAsync('DELETE FROM variable_expenses');
                await db.runAsync('DELETE FROM goals');
                await db.runAsync('DELETE FROM closed_days');
                await db.runAsync('DELETE FROM notifications');
                const ins = async (table: string, rows: any[]) => {
                  for (const row of rows) {
                    const cols = Object.keys(row).join(',');
                    const vals = Object.values(row);
                    const ph   = vals.map(() => '?').join(',');
                    await db.runAsync(`INSERT OR REPLACE INTO ${table} (${cols}) VALUES (${ph})`, vals as any);
                  }
                };
                await ins('services', data.services ?? []);
                await ins('products', data.products ?? []);
                await ins('fixed_costs', data.fixedCosts ?? []);
                await ins('sales', data.sales ?? []);
                await ins('sale_items', data.saleItems ?? []);
                await ins('variable_expenses', data.varExpenses ?? []);
                await ins('goals', data.goals ?? []);
                await ins('closed_days', data.closedDays ?? []);
                await ins('expense_cycles', data.cycles ?? []);
                await ins('notifications', data.notifications ?? []);
              });
              Alert.alert('Sucesso', 'Dados restaurados com sucesso!');
            } catch {
              Alert.alert('Erro', 'Não foi possível restaurar o backup.');
            } finally {
              setLoading(false);
            }
          }},
        ]
      );
    } catch {}
  };

  const lastBackupStr = lastBackupUtc
    ? new Date(lastBackupUtc).toLocaleString('pt-BR')
    : 'Nunca';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Ionicons name="cloud-download-outline" size={72} color={theme.colors.gold} />
        </View>
        <Text style={styles.title}>Backup & Restauração</Text>
        <Text style={styles.subtitle}>Último backup: {lastBackupStr}</Text>
        <Text style={styles.desc}>
          O backup exporta todos os dados em JSON. Guarde o arquivo em local seguro (Google Drive, WhatsApp, email).
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color={theme.colors.gold} style={{ marginTop: 32 }} />
        ) : (
          <View style={styles.actions}>
            <AnimatedPressable style={styles.btnExport} onPress={handleExport}>
              <Ionicons name="share-outline" size={20} color="#000" />
              <Text style={styles.btnExportText}>Exportar Backup</Text>
            </AnimatedPressable>
            <AnimatedPressable style={styles.btnImport} onPress={handleImport}>
              <Ionicons name="cloud-upload-outline" size={20} color={theme.colors.gold} />
              <Text style={styles.btnImportText}>Restaurar Backup</Text>
            </AnimatedPressable>
          </View>
        )}

        <View style={styles.warningCard}>
          <Ionicons name="warning-outline" size={18} color={theme.colors.warning} />
          <Text style={styles.warningText}>
            A restauração substitui todos os dados. Exporte um backup atual antes de restaurar.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  content: { flex: 1, padding: theme.spacing.xl, alignItems: 'center', gap: 16, justifyContent: 'center' },
  iconWrap: { marginBottom: 8 },
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.xxl, color: theme.colors.gold },
  subtitle: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  desc: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.sm, color: theme.colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  actions: { width: '100%', gap: 12, marginTop: 8 },
  btnExport: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  btnExportText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: '#000' },
  btnImport: {
    borderWidth: 1.5, borderColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  btnImportText: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.md, color: theme.colors.gold },
  warningCard: {
    flexDirection: 'row', gap: 8, alignItems: 'flex-start',
    backgroundColor: theme.colors.warning + '11', borderRadius: theme.radius.md,
    padding: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.warning + '33',
  },
  warningText: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted, flex: 1 },
});
