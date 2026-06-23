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

/** Primeiro e último instante do dia (ISO UTC) */
export function dayRange(dateStr: string): DateRange {
  return {
    start: `${dateStr}T00:00:00.000Z`,
    end: `${dateStr}T23:59:59.999Z`,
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
      start: `${toLocalDateString(monday)}T00:00:00.000Z`,
      end: `${toLocalDateString(sunday)}T23:59:59.999Z`,
    };
  }

  if (period === 'MONTH') {
    const month = toLocalMonthString(now);
    const [y, m] = month.split('-').map(Number);
    const last = String(lastDayOfMonth(y, m)).padStart(2, '0');
    return {
      start: `${month}-01T00:00:00.000Z`,
      end: `${month}-${last}T23:59:59.999Z`,
    };
  }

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
