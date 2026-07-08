export type PaymentMethod = 'DINHEIRO' | 'PIX' | 'CREDITO' | 'DEBITO';
export type PeriodType = 'TODAY' | 'WEEK' | 'MONTH' | 'CUSTOM';
export type CartItemType = 'SERVICE' | 'PRODUCT' | 'EXTRA';

export interface DateRange {
  start: string;
  end: string;
}

export interface PaymentBreakdown {
  DINHEIRO: number;
  PIX: number;
  CREDITO: number;
  DEBITO: number;
}

export interface CashSummary {
  receitaBruta: number;
  servicosTotal: number;
  produtosTotal: number;
  extrasTotal: number;
  despesasTotal: number;
  custosFixosPagos: number;
  saidasAvulsas: number;
  custoProdutosVendidos: number;
  lucroLiquido: number;
  ticketMedio: number;
  totalVendas: number;
  diasTrabalhados: number;
  diasFechados: number;
  receitaPorDia: number;
  lucroPorDia: number;
  breakdownPagamento: PaymentBreakdown;
}

export interface CartItem {
  cartId: string;
  tipo: CartItemType;
  itemId?: string;
  descricao: string;
  quantidade: number;
  valorUnitarioCentavos: number;
}

export interface ToastConfig {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
}

export interface GoalProgress {
  metaDiaria: number;
  metaMensal: number;
  realizadoHoje: number;
  realizadoMes: number;
  percentualDiario: number;
  percentualMensal: number;
  faltaDiario: number;
  faltaMensal: number;
  diasComMetaBatida: number;
  totalDiasTrabalhados: number;
}

// DB row types
export interface ServiceRow {
  id: string;
  nome: string;
  duracao_min: number;
  valor_padrao: number;
  ativo: number;
}

export interface ProductRow {
  id: string;
  nome: string;
  custo: number;
  valor_venda: number;
  estoque_qtd: number;
  ativo: number;
}

export interface SaleRow {
  id: string;
  data_utc: string;
  total_centavos: number;
  metodo_pagamento: PaymentMethod;
  observacao: string | null;
}

export interface SaleItemRow {
  id: string;
  sale_id: string;
  tipo: CartItemType;
  item_id: string | null;
  descricao: string;
  quantidade: number;
  valor_unitario_centavos: number;
}

export interface FixedCostRow {
  id: string;
  descricao: string;
  tipo: 'EXACT' | 'VARIABLE';
  valor_padrao: number;
  dia_vencimento: number;
  dias_antecedencia_alerta: number;
  notificacao_ativa: number;
  ativo: number;
}

export interface ExpenseCycleRow {
  id: string;
  fixed_cost_id: string;
  mes_ref: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  valor_devido: number;
  valor_pago: number;
  data_vencimento_utc: string;
  data_pagamento_utc: string | null;
  observacao: string | null;
  descricao?: string;
}

export interface NotificationRow {
  id: string;
  titulo: string;
  mensagem: string;
  tipo: 'CONTA' | 'META' | 'BACKUP' | 'SISTEMA';
  lida: number;
  data_utc: string;
}

export interface ClosedDayRow {
  id: string;
  data_utc: string;
  motivo: string | null;
}
