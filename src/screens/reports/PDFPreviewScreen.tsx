import React, { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../design/theme';
import { AnimatedPressable } from '../../components/AnimatedPressable';
import { useCashStore } from '../../store/cashStore';
import { useGoalStore } from '../../store/goalStore';
import { generateAndSharePDF, shareViaWhatsApp } from '../../pdf/share';
import { toLocalMonthString, monthRange, localToISO } from '../../utils/date';
import { getDb } from '../../db/client';
import type { TopItem, VariableExpenseItem } from '../../pdf/template';
import type { DateRange } from '../../store/types';

type PDFMode   = 'QUICK' | 'EXECUTIVE';
type PDFPeriod = 'MONTH' | 'SEMESTER' | 'YEAR';

function buildPDFRange(pdfPeriod: PDFPeriod): { range: DateRange; label: string } {
  const now = new Date();
  const y   = now.getFullYear();
  const m   = now.getMonth() + 1; // 1-12

  if (pdfPeriod === 'MONTH') {
    const monthStr = toLocalMonthString(now);
    return {
      range: monthRange(monthStr),
      label: `Mês: ${monthStr}`,
    };
  }

  if (pdfPeriod === 'SEMESTER') {
    const isFirst = m <= 6;
    return {
      range: {
        start: isFirst ? localToISO(y, 1, 1, 0, 0, 0, 0)   : localToISO(y, 7, 1, 0, 0, 0, 0),
        end:   isFirst ? localToISO(y, 6, 30, 23, 59, 59, 999) : localToISO(y, 12, 31, 23, 59, 59, 999),
      },
      label: isFirst ? `1º Semestre ${y}` : `2º Semestre ${y}`,
    };
  }

  // YEAR
  return {
    range: {
      start: localToISO(y, 1, 1, 0, 0, 0, 0),
      end:   localToISO(y, 12, 31, 23, 59, 59, 999),
    },
    label: `Ano ${y}`,
  };
}

export default function PDFPreviewScreen() {
  const [mode, setMode]         = useState<PDFMode>('QUICK');
  const [pdfPeriod, setPdfPeriod] = useState<PDFPeriod>('MONTH');
  const [loading, setLoading]   = useState(false);

  const { setCustomPeriod, period: prevStorePeriod, customPeriod: prevCustomPeriod } = useCashStore();
  const { progress } = useGoalStore();

  const { label: periodoLabel } = buildPDFRange(pdfPeriod);

  const handleShare = async (viaWA = false) => {
    setLoading(true);
    const prevPeriod = prevStorePeriod;
    const prevCustom = prevCustomPeriod;
    try {
      const { range, label } = buildPDFRange(pdfPeriod);

      // Carrega o cashStore com o período do PDF
      await setCustomPeriod(range);
      const currentSummary = useCashStore.getState().summary;

      let topItens: TopItem[] = [];
      let variableExpenses: VariableExpenseItem[] = [];

      if (mode === 'EXECUTIVE') {
        try {
          const db = getDb();
          topItens = await db.getAllAsync<TopItem>(
            `SELECT si.descricao, si.tipo,
                    CAST(SUM(si.quantidade) AS INTEGER) AS qtd,
                    CAST(SUM(si.quantidade * si.valor_unitario_centavos) AS INTEGER) AS total
             FROM sale_items si
             JOIN sales s ON s.id = si.sale_id
             WHERE s.data_utc BETWEEN ? AND ?
             GROUP BY si.descricao, si.tipo
             ORDER BY total DESC
             LIMIT 15`,
            [range.start, range.end]
          );

          variableExpenses = await db.getAllAsync<VariableExpenseItem>(
            `SELECT id, descricao, categoria, valor, data_utc
             FROM variable_expenses
             WHERE data_utc BETWEEN ? AND ?
             ORDER BY data_utc DESC`,
            [range.start, range.end]
          );
        } catch {}
      }

      const opts = {
        summary: currentSummary,
        periodo: label,
        emitidoEm: new Date().toLocaleString('pt-BR'),
        mode,
        percentualMensal: progress.percentualMensal,
        metaMensal: progress.metaMensal,
        metaDiaria: progress.metaDiaria,
        realizadoHoje: progress.realizadoHoje,
        topItens,
        variableExpenses,
      };

      if (viaWA) await shareViaWhatsApp(opts);
      else       await generateAndSharePDF(opts);
    } catch {
      Alert.alert('Erro', 'Não foi possível gerar o PDF. Tente novamente.');
    } finally {
      // Restaura o período anterior do cashStore
      if (prevPeriod === 'CUSTOM' && prevCustom) {
        await setCustomPeriod(prevCustom);
      } else if (prevPeriod !== 'CUSTOM') {
        await useCashStore.getState().setPeriod(prevPeriod as any);
      }
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Ionicons name="document-text" size={64} color={theme.colors.gold} />
        </View>

        <Text style={styles.title}>Relatório PDF</Text>
        <Text style={styles.subtitle}>{periodoLabel}</Text>

        {/* Seletor de modo */}
        <Text style={styles.sectionLabel}>Tipo de relatório</Text>
        <View style={styles.modeRow}>
          <AnimatedPressable
            style={[styles.modeBtn, mode === 'QUICK' && styles.modeBtnActive]}
            onPress={() => setMode('QUICK')}
            haptic="selection"
          >
            <Ionicons name="flash" size={16} color={mode === 'QUICK' ? '#000' : theme.colors.textMuted} />
            <Text style={[styles.modeBtnText, mode === 'QUICK' && styles.modeBtnTextActive]}>Rápido</Text>
          </AnimatedPressable>
          <AnimatedPressable
            style={[styles.modeBtn, mode === 'EXECUTIVE' && styles.modeBtnActive]}
            onPress={() => setMode('EXECUTIVE')}
            haptic="selection"
          >
            <Ionicons name="bar-chart" size={16} color={mode === 'EXECUTIVE' ? '#000' : theme.colors.textMuted} />
            <Text style={[styles.modeBtnText, mode === 'EXECUTIVE' && styles.modeBtnTextActive]}>Executivo</Text>
          </AnimatedPressable>
        </View>

        <Text style={styles.modeDesc}>
          {mode === 'QUICK'
            ? 'Resumo em 1 página: receita, despesas, lucro, margem e ticket médio.'
            : 'Relatório completo: KPIs, serviços vendidos, saídas avulsas detalhadas, metas e insights.'}
        </Text>

        {/* Seletor de período */}
        <Text style={styles.sectionLabel}>Período</Text>
        <View style={styles.periodRow}>
          {([
            { key: 'MONTH',    label: 'Mensal' },
            { key: 'SEMESTER', label: 'Semestral' },
            { key: 'YEAR',     label: 'Anual' },
          ] as { key: PDFPeriod; label: string }[]).map((p) => (
            <AnimatedPressable
              key={p.key}
              style={[styles.periodBtn, pdfPeriod === p.key && styles.periodBtnActive]}
              onPress={() => setPdfPeriod(p.key)}
              haptic="selection"
            >
              <Text style={[styles.periodBtnText, pdfPeriod === p.key && styles.periodBtnTextActive]}>
                {p.label}
              </Text>
            </AnimatedPressable>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={theme.colors.gold} style={{ marginTop: 32 }} />
        ) : (
          <View style={styles.actions}>
            <AnimatedPressable style={styles.btnPrimary} onPress={() => handleShare(false)}>
              <Ionicons name="share-outline" size={20} color="#000" />
              <Text style={styles.btnPrimaryText}>Gerar e Compartilhar</Text>
            </AnimatedPressable>
            <AnimatedPressable style={styles.btnWA} onPress={() => handleShare(true)}>
              <Ionicons name="logo-whatsapp" size={20} color="#fff" />
              <Text style={styles.btnWAText}>Enviar via WhatsApp</Text>
            </AnimatedPressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  content: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: theme.spacing.xl, gap: 12,
  },
  iconWrap: { marginBottom: 4 },
  title: {
    fontFamily: theme.fonts.title,
    fontSize: theme.fontSize.xxl,
    color: theme.colors.gold,
  },
  subtitle: {
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
  sectionLabel: {
    fontFamily: theme.fonts.bodySemiBold,
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    alignSelf: 'flex-start',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modeRow: {
    flexDirection: 'row', gap: 8, width: '100%',
    backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.md, padding: 4,
  },
  modeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, borderRadius: theme.radius.sm,
  },
  modeBtnActive: { backgroundColor: theme.colors.gold },
  modeBtnText: {
    fontFamily: theme.fonts.bodySemiBold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
  modeBtnTextActive: { color: '#000' },
  modeDesc: {
    fontFamily: theme.fonts.body,
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  periodRow: {
    flexDirection: 'row', gap: 8, width: '100%',
    backgroundColor: theme.colors.bgSecondary,
    borderRadius: theme.radius.md, padding: 4,
  },
  periodBtn: {
    flex: 1, alignItems: 'center', paddingVertical: 10,
    borderRadius: theme.radius.sm,
  },
  periodBtnActive: { backgroundColor: theme.colors.gold + 'CC' },
  periodBtnText: {
    fontFamily: theme.fonts.bodySemiBold,
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
  periodBtnTextActive: { color: '#000' },
  actions: { width: '100%', gap: 12, marginTop: 8 },
  btnPrimary: {
    backgroundColor: theme.colors.gold, borderRadius: theme.radius.full,
    paddingVertical: 14, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8,
  },
  btnPrimaryText: {
    fontFamily: theme.fonts.bodyBold,
    fontSize: theme.fontSize.md,
    color: '#000',
  },
  btnWA: {
    backgroundColor: '#25D366', borderRadius: theme.radius.full,
    paddingVertical: 14, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8,
  },
  btnWAText: {
    fontFamily: theme.fonts.bodyBold,
    fontSize: theme.fontSize.md,
    color: '#fff',
  },
});
