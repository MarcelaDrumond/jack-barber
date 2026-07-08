export interface DateRange {
  start: string;
  end: string;
}

export type PeriodType = 'TODAY' | 'WEEK' | 'MONTH' | 'CUSTOM';

/** YYYY-MM-DD no timezone local */
export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** YYYY-MM no timezone local */
export function toLocalMonthString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/** Converte um instante do calendário local (ano/mês/dia/hora...) para o ISO UTC real correspondente */
export function localToISO(y: number, m: number, d: number, h: number, mi: number, s: number, ms: number): string {
  return new Date(y, m - 1, d, h, mi, s, ms).toISOString();
}

/** Primeiro e último instante do dia local (YYYY-MM-DD), convertidos para ISO UTC */
export function dayRange(dateStr: string): DateRange {
  const [y, m, d] = dateStr.split('-').map(Number);
  return {
    start: localToISO(y, m, d, 0, 0, 0, 0),
    end:   localToISO(y, m, d, 23, 59, 59, 999),
  };
}

/** Primeiro e último instante do mês local (YYYY-MM), convertidos para ISO UTC */
export function monthRange(monthStr: string): DateRange {
  const [y, m] = monthStr.split('-').map(Number);
  return {
    start: localToISO(y, m, 1, 0, 0, 0, 0),
    end:   localToISO(y, m, lastDayOfMonth(y, m), 23, 59, 59, 999),
  };
}

export function buildPeriodRange(period: PeriodType, custom?: DateRange | null): DateRange {
  const now = new Date();
  const today = toLocalDateString(now);

  if (period === 'TODAY') return dayRange(today);

  if (period === 'WEEK') {
    const day = now.getDay(); // 0=Sun
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + mondayOffset);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return {
      start: dayRange(toLocalDateString(monday)).start,
      end:   dayRange(toLocalDateString(sunday)).end,
    };
  }

  if (period === 'MONTH') return monthRange(toLocalMonthString(now));

  if (period === 'CUSTOM' && custom) return custom;

  return dayRange(today);
}

/** "Segunda, 23 Jun" */
export function formatDisplayDate(dateStr: string): string {
  const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const d = new Date(dateStr + 'T12:00:00');
  return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
}

/** "Jun 2025" */
export function formatMonth(monthStr: string): string {
  const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const [y, m] = monthStr.split('-');
  return `${months[parseInt(m) - 1]} ${y}`;
}

/** Dias entre duas datas (inclusive) */
export function daysBetween(start: string, end: string): number {
  const a = new Date(start).getTime();
  const b = new Date(end).getTime();
  return Math.max(1, Math.round(Math.abs(b - a) / 86_400_000) + 1);
}

/** Verifica se uma data (YYYY-MM-DD) é hoje */
export function isToday(dateStr: string): boolean {
  return dateStr === toLocalDateString(new Date());
}

/** Retorna o último dia do mês */
export function lastDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * Status efetivo de um ciclo de custo fixo. O status 'OVERDUE' nunca é gravado no banco —
 * um ciclo pendente só é considerado vencido quando comparamos a data de vencimento com hoje.
 */
export function effectiveCycleStatus(
  status: 'PENDING' | 'PAID' | 'OVERDUE',
  dataVencimentoUtc: string
): 'PENDING' | 'PAID' | 'OVERDUE' {
  if (status === 'PAID') return 'PAID';
  const today = toLocalDateString(new Date());
  return dataVencimentoUtc.substring(0, 10) < today ? 'OVERDUE' : 'PENDING';
}

/** Rótulo amigável para o período de um resumo financeiro (usado nas telas de detalhe) */
export function periodLabel(period: PeriodType): string {
  if (period === 'TODAY') return 'Hoje';
  if (period === 'WEEK')  return 'Esta Semana';
  if (period === 'MONTH') return formatMonth(toLocalMonthString(new Date()));
  return 'Período selecionado';
}

/**
 * Intervalo equivalente ao período anterior (ontem / semana passada / mês passado),
 * usado para comparativos. Retorna null para 'CUSTOM', que não tem um "anterior" definido.
 */
export function previousPeriodRange(period: PeriodType): DateRange | null {
  const now = new Date();

  if (period === 'TODAY') {
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    return dayRange(toLocalDateString(yesterday));
  }

  if (period === 'WEEK') {
    const day = now.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const thisMonday = new Date(now);
    thisMonday.setDate(now.getDate() + mondayOffset);
    const prevMonday = new Date(thisMonday);
    prevMonday.setDate(thisMonday.getDate() - 7);
    const prevSunday = new Date(prevMonday);
    prevSunday.setDate(prevMonday.getDate() + 6);
    return {
      start: dayRange(toLocalDateString(prevMonday)).start,
      end:   dayRange(toLocalDateString(prevSunday)).end,
    };
  }

  if (period === 'MONTH') {
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return monthRange(toLocalMonthString(prevMonthDate));
  }

  return null;
}
