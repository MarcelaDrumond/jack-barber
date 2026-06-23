import { create } from 'zustand';
import { getDb } from '../db/client';
import { buildPeriodRange } from '../utils/date';
import type { CashSummary, PeriodType, DateRange, PaymentBreakdown } from './types';

const EMPTY: CashSummary = {
  receitaBruta: 0, servicosTotal: 0, produtosTotal: 0, extrasTotal: 0,
  despesasTotal: 0, custosFixosPagos: 0, saidasAvulsas: 0, lucroLiquido: 0,
  ticketMedio: 0, totalVendas: 0, diasTrabalhados: 0, diasFechados: 0,
  receitaPorDia: 0, lucroPorDia: 0,
  breakdownPagamento: { DINHEIRO: 0, PIX: 0, CREDITO: 0, DEBITO: 0 },
};

interface CashState {
  period: PeriodType;
  customPeriod: DateRange | null;
  summary: CashSummary;
  isLoading: boolean;
  lastUpdated: string | null;

  setPeriod: (period: PeriodType) => Promise<void>;
  setCustomPeriod: (period: DateRange) => Promise<void>;
  loadSummary: () => Promise<void>;
  invalidate: () => void;
}

export const useCashStore = create<CashState>((set, get) => ({
  period: 'TODAY',
  customPeriod: null,
  summary: EMPTY,
  isLoading: false,
  lastUpdated: null,

  setPeriod: async (period) => {
    set({ period, customPeriod: null });
    await get().loadSummary();
  },

  setCustomPeriod: async (customPeriod) => {
    set({ period: 'CUSTOM', customPeriod });
    await get().loadSummary();
  },

  loadSummary: async () => {
    set({ isLoading: true });
    try {
      const { period, customPeriod } = get();
      const range = buildPeriodRange(period, customPeriod);
      const db = getDb();

      const salesRows = await db.getAllAsync<{
        metodo_pagamento: string; total: number; count: number;
      }>(
        `SELECT metodo_pagamento, COALESCE(SUM(total_centavos),0) AS total, COUNT(*) AS count
         FROM sales WHERE data_utc BETWEEN ? AND ? GROUP BY metodo_pagamento`,
        [range.start, range.end]
      );

      const breakdown: PaymentBreakdown = { DINHEIRO: 0, PIX: 0, CREDITO: 0, DEBITO: 0 };
      let receitaBruta = 0, totalVendas = 0;
      for (const r of salesRows) {
        (breakdown as any)[r.metodo_pagamento] = r.total;
        receitaBruta += r.total;
        totalVendas += r.count;
      }

      const itemsRows = await db.getAllAsync<{ tipo: string; subtotal: number }>(
        `SELECT si.tipo, COALESCE(SUM(si.quantidade * si.valor_unitario_centavos),0) AS subtotal
         FROM sale_items si JOIN sales s ON s.id = si.sale_id
         WHERE s.data_utc BETWEEN ? AND ? GROUP BY si.tipo`,
        [range.start, range.end]
      );
      let servicosTotal = 0, produtosTotal = 0, extrasTotal = 0;
      for (const r of itemsRows) {
        if (r.tipo === 'SERVICE') servicosTotal = r.subtotal;
        if (r.tipo === 'PRODUCT') produtosTotal = r.subtotal;
        if (r.tipo === 'EXTRA')   extrasTotal   = r.subtotal;
      }

      const fixedRow = await db.getFirstAsync<{ total: number }>(
        `SELECT COALESCE(SUM(
           CASE WHEN status='PAID' THEN valor_pago ELSE valor_devido END
         ),0) AS total
         FROM expense_cycles
         WHERE (status='PAID' AND data_pagamento_utc BETWEEN ? AND ?)
            OR (status!='PAID' AND data_vencimento_utc BETWEEN ? AND ?)`,
        [range.start, range.end, range.start, range.end]
      );
      const custosFixosPagos = fixedRow?.total ?? 0;

      const varRow = await db.getFirstAsync<{ total: number }>(
        `SELECT COALESCE(SUM(valor),0) AS total FROM variable_expenses
         WHERE data_utc BETWEEN ? AND ?`,
        [range.start, range.end]
      );
      const saidasAvulsas = varRow?.total ?? 0;

      const startDate = range.start.substring(0, 10);
      const endDate   = range.end.substring(0, 10);
      const closedRow = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) AS count FROM closed_days WHERE data_utc BETWEEN ? AND ?`,
        [startDate, endDate]
      );
      const diasFechados = closedRow?.count ?? 0;
      const totalDias = Math.max(1, Math.round(
        (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86_400_000
      ) + 1);
      const diasTrabalhados = Math.max(0, totalDias - diasFechados);

      const despesasTotal = custosFixosPagos + saidasAvulsas;
      const lucroLiquido  = receitaBruta - despesasTotal;
      const ticketMedio   = totalVendas > 0 ? Math.round(receitaBruta / totalVendas) : 0;
      const receitaPorDia = diasTrabalhados > 0 ? Math.round(receitaBruta / diasTrabalhados) : 0;
      const lucroPorDia   = diasTrabalhados > 0 ? Math.round(lucroLiquido / diasTrabalhados) : 0;

      set({
        summary: {
          receitaBruta, servicosTotal, produtosTotal, extrasTotal,
          despesasTotal, custosFixosPagos, saidasAvulsas, lucroLiquido,
          ticketMedio, totalVendas, diasTrabalhados, diasFechados,
          receitaPorDia, lucroPorDia, breakdownPagamento: breakdown,
        },
        lastUpdated: new Date().toISOString(),
        isLoading: false,
      });
    } catch (e) {
      set({ isLoading: false });
    }
  },

  invalidate: () => set({ lastUpdated: null }),
}));
