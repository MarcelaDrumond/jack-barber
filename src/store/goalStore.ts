import { create } from 'zustand';
import { getDb } from '../db/client';
import { toLocalDateString, toLocalMonthString, dayRange, monthRange } from '../utils/date';
import { generateId } from '../utils/uuid';
import { scheduleGoalNotification } from '../notifications/goalNotifications';
import type { GoalProgress } from './types';

const THRESHOLDS = [80, 90, 95, 100] as const;

const EMPTY: GoalProgress = {
  metaDiaria: 0, metaMensal: 0, realizadoHoje: 0, realizadoMes: 0,
  percentualDiario: 0, percentualMensal: 0, faltaDiario: 0, faltaMensal: 0,
  diasComMetaBatida: 0, totalDiasTrabalhados: 0,
};

interface GoalState {
  progress: GoalProgress;
  isLoading: boolean;
  loadGoals: () => Promise<void>;
  updateMetaDiaria: (valor: number) => Promise<void>;
  updateMetaMensal: (valor: number) => Promise<void>;
  checkAndNotify: () => Promise<void>;
}

export const useGoalStore = create<GoalState>((set, get) => ({
  progress: EMPTY,
  isLoading: false,

  loadGoals: async () => {
    set({ isLoading: true });
    try {
      const db = getDb();
      const today = toLocalDateString(new Date());
      const month = toLocalMonthString(new Date());

      const dailyGoal = await db.getFirstAsync<{ valor_centavos: number }>(
        `SELECT valor_centavos FROM goals WHERE tipo='DAILY' AND periodo_ref=? AND ativo=1`,
        [today]
      );
      const monthlyGoal = await db.getFirstAsync<{ valor_centavos: number }>(
        `SELECT valor_centavos FROM goals WHERE tipo='MONTHLY' AND periodo_ref=? AND ativo=1`,
        [month]
      );

      const metaDiaria = dailyGoal?.valor_centavos ?? 0;
      const metaMensal = monthlyGoal?.valor_centavos ?? 0;

      const todayRange = dayRange(today);
      const todayRow = await db.getFirstAsync<{ total: number }>(
        `SELECT COALESCE(SUM(total_centavos),0) AS total FROM sales
         WHERE data_utc BETWEEN ? AND ?`,
        [todayRange.start, todayRange.end]
      );
      const realizadoHoje = todayRow?.total ?? 0;

      const monthRangeVal = monthRange(month);
      const monthRow = await db.getFirstAsync<{ total: number }>(
        `SELECT COALESCE(SUM(total_centavos),0) AS total FROM sales
         WHERE data_utc BETWEEN ? AND ?`,
        [monthRangeVal.start, monthRangeVal.end]
      );
      const realizadoMes = monthRow?.total ?? 0;

      let diasComMetaBatida = 0;
      if (metaDiaria > 0) {
        const daysRows = await db.getAllAsync<{ dia: string; total: number }>(
          `SELECT date(data_utc,'localtime') AS dia, SUM(total_centavos) AS total
           FROM sales WHERE data_utc BETWEEN ? AND ?
           GROUP BY dia`,
          [monthRangeVal.start, monthRangeVal.end]
        );
        diasComMetaBatida = daysRows.filter((r) => r.total >= metaDiaria).length;
      }

      const closedRow = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) AS count FROM closed_days WHERE data_utc BETWEEN ? AND ?`,
        [`${month}-01`, `${month}-31`]
      );
      const diasFechados = closedRow?.count ?? 0;
      const diasPassados = new Date().getDate();
      const totalDiasTrabalhados = Math.max(0, diasPassados - diasFechados);

      const percentualDiario = metaDiaria > 0 ? (realizadoHoje / metaDiaria) * 100 : 0;
      const percentualMensal = metaMensal > 0 ? (realizadoMes / metaMensal) * 100 : 0;

      set({
        progress: {
          metaDiaria, metaMensal, realizadoHoje, realizadoMes,
          percentualDiario, percentualMensal,
          faltaDiario: Math.max(0, metaDiaria - realizadoHoje),
          faltaMensal: Math.max(0, metaMensal - realizadoMes),
          diasComMetaBatida, totalDiasTrabalhados,
        },
        isLoading: false,
      });

      await get().checkAndNotify();
    } catch {
      set({ isLoading: false });
    }
  },

  updateMetaDiaria: async (valor) => {
    const db = getDb();
    const today = toLocalDateString(new Date());
    await db.runAsync(
      `INSERT INTO goals (id, tipo, valor_centavos, periodo_ref) VALUES (?,'DAILY',?,?)
       ON CONFLICT(tipo,periodo_ref) DO UPDATE SET
         valor_centavos=excluded.valor_centavos,
         atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now'),
         sync_status='pending'`,
      [generateId(), valor, today]
    );
    await get().loadGoals();
  },

  updateMetaMensal: async (valor) => {
    const db = getDb();
    const month = toLocalMonthString(new Date());
    await db.runAsync(
      `INSERT INTO goals (id, tipo, valor_centavos, periodo_ref) VALUES (?,'MONTHLY',?,?)
       ON CONFLICT(tipo,periodo_ref) DO UPDATE SET
         valor_centavos=excluded.valor_centavos,
         atualizado_em=strftime('%Y-%m-%dT%H:%M:%SZ','now'),
         sync_status='pending'`,
      [generateId(), valor, month]
    );
    await get().loadGoals();
  },

  checkAndNotify: async () => {
    const { progress } = get();
    const db = getDb();
    const today = toLocalDateString(new Date());
    const month = toLocalMonthString(new Date());

    for (const threshold of THRESHOLDS) {
      if (progress.percentualDiario >= threshold) {
        const row = await db.getFirstAsync<{ notificacoes_enviadas: string }>(
          `SELECT notificacoes_enviadas FROM goals WHERE tipo='DAILY' AND periodo_ref=?`,
          [today]
        );
        const sent: number[] = JSON.parse(row?.notificacoes_enviadas ?? '[]');
        if (!sent.includes(threshold)) {
          await scheduleGoalNotification('DAILY', threshold, progress.metaDiaria);
          sent.push(threshold);
          await db.runAsync(
            `UPDATE goals SET notificacoes_enviadas=? WHERE tipo='DAILY' AND periodo_ref=?`,
            [JSON.stringify(sent), today]
          );
        }
      }
      if (progress.percentualMensal >= threshold) {
        const row = await db.getFirstAsync<{ notificacoes_enviadas: string }>(
          `SELECT notificacoes_enviadas FROM goals WHERE tipo='MONTHLY' AND periodo_ref=?`,
          [month]
        );
        const sent: number[] = JSON.parse(row?.notificacoes_enviadas ?? '[]');
        if (!sent.includes(threshold)) {
          await scheduleGoalNotification('MONTHLY', threshold, progress.metaMensal);
          sent.push(threshold);
          await db.runAsync(
            `UPDATE goals SET notificacoes_enviadas=? WHERE tipo='MONTHLY' AND periodo_ref=?`,
            [JSON.stringify(sent), month]
          );
        }
      }
    }
  },
}));
