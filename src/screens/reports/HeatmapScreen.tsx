import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { theme } from '../../design/theme';
import { getDb } from '../../db/client';
import { toLocalMonthString, monthRange } from '../../utils/date';
import { formatBRL } from '../../utils/currency';

const DAYS  = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const HOURS = [8,9,10,11,12,13,14,15,16,17,18,19,20];

const { width } = Dimensions.get('window');
const CELL = Math.floor((width - 80) / 7);

export default function HeatmapScreen() {
  const [grid, setGrid] = useState<number[][]>(Array(HOURS.length).fill(null).map(() => Array(7).fill(0)));
  const [bestDay, setBestDay]   = useState('');
  const [peakHour, setPeakHour] = useState('');
  const [worstDay, setWorstDay] = useState('');

  useEffect(() => {
    const load = async () => {
      const db = getDb();
      const month = toLocalMonthString(new Date());
      const range = monthRange(month);
      const rows = await db.getAllAsync<{ dow: number; hour: number; total: number }>(
        `SELECT CAST(strftime('%w', data_utc, 'localtime') AS INTEGER) AS dow,
                CAST(strftime('%H', data_utc, 'localtime') AS INTEGER) AS hour,
                SUM(total_centavos) AS total
         FROM sales
         WHERE data_utc BETWEEN ? AND ?
           AND id NOT IN (
             SELECT s2.id FROM sales s2
             JOIN closed_days cd ON date(s2.data_utc,'localtime')=cd.data_utc
           )
         GROUP BY dow, hour`,
        [range.start, range.end]
      );

      const newGrid = Array(HOURS.length).fill(null).map(() => Array(7).fill(0));
      const dayTotals  = Array(7).fill(0);
      const hourTotals = Array(HOURS.length).fill(0);

      for (const r of rows) {
        const hi = HOURS.indexOf(r.hour);
        if (hi !== -1 && r.dow >= 0 && r.dow < 7) {
          newGrid[hi][r.dow] += r.total;
          dayTotals[r.dow]   += r.total;
          hourTotals[hi]     += r.total;
        }
      }

      setGrid(newGrid);
      const bestDowIdx  = dayTotals.indexOf(Math.max(...dayTotals));
      const worstDowIdx = dayTotals.indexOf(Math.min(...dayTotals.filter((v) => v > 0)));
      const peakHourIdx = hourTotals.indexOf(Math.max(...hourTotals));
      setBestDay(DAYS[bestDowIdx] ?? '-');
      setWorstDay(DAYS[worstDowIdx >= 0 ? worstDowIdx : 0] ?? '-');
      setPeakHour(HOURS[peakHourIdx] ? `${HOURS[peakHourIdx]}h` : '-');
    };
    load();
  }, []);

  const maxVal = Math.max(1, ...grid.flat());

  const cellColor = (val: number) => {
    if (val === 0) return theme.colors.bgCard;
    const intensity = val / maxVal;
    if (intensity < 0.2) return '#1A1200';
    if (intensity < 0.4) return '#332200';
    if (intensity < 0.6) return '#664400';
    if (intensity < 0.8) return '#997700';
    return theme.colors.gold;
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Mapa de Calor — Mês Atual</Text>

        <View style={styles.insights}>
          <InsightChip icon="🏆" label="Melhor dia"    value={bestDay} />
          <InsightChip icon="⚡" label="Hora de pico"  value={peakHour} />
          <InsightChip icon="📉" label="Dia mais fraco" value={worstDay} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            {/* Day headers */}
            <View style={{ flexDirection: 'row', marginLeft: 40 }}>
              {DAYS.map((d) => (
                <View key={d} style={{ width: CELL, alignItems: 'center' }}>
                  <Text style={styles.dayLabel}>{d}</Text>
                </View>
              ))}
            </View>
            {/* Grid rows */}
            {HOURS.map((hour, hi) => (
              <View key={hour} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.hourLabel}>{hour}h</Text>
                {Array(7).fill(0).map((_, dow) => (
                  <View
                    key={dow}
                    style={[
                      styles.cell,
                      { backgroundColor: cellColor(grid[hi][dow]), width: CELL - 2, height: CELL - 2 },
                    ]}
                  />
                ))}
              </View>
            ))}
          </View>
        </ScrollView>

        <View style={styles.legend}>
          <Text style={styles.legendLabel}>Baixo</Text>
          {['#1A1200','#332200','#664400','#997700', theme.colors.gold].map((c) => (
            <View key={c} style={[styles.legendCell, { backgroundColor: c }]} />
          ))}
          <Text style={styles.legendLabel}>Alto</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function InsightChip({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipIcon}>{icon}</Text>
      <View>
        <Text style={styles.chipLabel}>{label}</Text>
        <Text style={styles.chipValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.bgPrimary },
  scroll: { padding: theme.spacing.md, gap: theme.spacing.md, paddingBottom: 32 },
  title: { fontFamily: theme.fonts.title, fontSize: theme.fontSize.lg, color: theme.colors.gold },
  insights: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1, backgroundColor: theme.colors.bgSecondary, borderRadius: theme.radius.md,
    padding: theme.spacing.sm, flexDirection: 'row', gap: 8, alignItems: 'center',
    borderWidth: 1, borderColor: theme.colors.border,
  },
  chipIcon: { fontSize: 20 },
  chipLabel: { fontFamily: theme.fonts.body, fontSize: theme.fontSize.xs, color: theme.colors.textMuted },
  chipValue: { fontFamily: theme.fonts.bodyBold, fontSize: theme.fontSize.sm, color: theme.colors.gold },
  dayLabel: { fontFamily: theme.fonts.body, fontSize: 10, color: theme.colors.textMuted, marginBottom: 4 },
  hourLabel: { width: 36, fontFamily: theme.fonts.body, fontSize: 10, color: theme.colors.textMuted, textAlign: 'right', marginRight: 4 },
  cell: { margin: 1, borderRadius: 3 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center' },
  legendCell: { width: 20, height: 20, borderRadius: 3 },
  legendLabel: { fontFamily: theme.fonts.body, fontSize: 10, color: theme.colors.textMuted },
});
