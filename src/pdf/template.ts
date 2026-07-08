import { formatBRL } from '../utils/currency';
import type { CashSummary } from '../store/types';

export interface TopItem {
  descricao: string;
  tipo: string;
  qtd: number;
  total: number;
}

export interface VariableExpenseItem {
  id: string;
  descricao: string;
  categoria: string;
  valor: number;
  data_utc: string;
}

interface PDFData {
  summary: CashSummary;
  periodo: string;
  emitidoEm: string;
  logoBase64?: string;
  metaDiaria?: number;
  realizadoHoje?: number;
  metaMensal?: number;
  percentualMensal?: number;
  diasTrabalhados?: number;
  topItens?: TopItem[];
  variableExpenses?: VariableExpenseItem[];
}

export function buildQuickPDF(data: PDFData): string {
  const { summary, periodo, emitidoEm, logoBase64, metaMensal, percentualMensal } = data;
  const margem = summary.receitaBruta > 0
    ? ((summary.lucroLiquido / summary.receitaBruta) * 100).toFixed(1)
    : '0.0';
  const pctMensal = percentualMensal?.toFixed(1) ?? '0.0';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:#000;color:#fff;font-family:Arial,sans-serif;padding:24px}
  .header{text-align:center;padding:24px 0;border-bottom:2px solid #D4AF37}
  .logo{max-width:120px;height:auto;display:block;margin:0 auto 12px}
  .brand{font-size:28px;color:#D4AF37;font-weight:bold;letter-spacing:2px}
  .periodo{font-size:13px;color:#D9D9D9;margin-top:4px}
  .section{margin:20px 0}
  .section-title{font-size:14px;color:#D4AF37;font-weight:bold;
    border-bottom:1px solid #333;padding-bottom:6px;margin-bottom:12px;
    text-transform:uppercase;letter-spacing:1px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .card{background:#1A1A1A;border-radius:8px;padding:14px;border:1px solid #2A2A2A}
  .card-label{font-size:11px;color:#888;margin-bottom:4px}
  .card-value{font-size:20px;font-weight:bold;color:#fff}
  .card-value.gold{color:#D4AF37}
  .card-value.green{color:#4CAF50}
  .card-value.red{color:#EF5350}
  .bar-wrap{background:#222;border-radius:4px;height:10px;margin-top:8px;overflow:hidden}
  .bar-fill{height:100%;border-radius:4px;background:#D4AF37}
  .footer{text-align:center;margin-top:24px;padding-top:16px;
    border-top:1px solid #333;font-size:10px;color:#555}
  .ouro{color:#D4AF37;font-style:italic}
</style>
</head>
<body>
<div class="header">
  ${logoBase64 ? `<img class="logo" src="data:image/png;base64,${logoBase64}" alt="Logo"/>` : ''}
  <div class="brand">JACK BARBER</div>
  <div class="periodo">${periodo} · Emitido em ${emitidoEm}</div>
</div>

<div class="section">
  <div class="section-title">Resumo Financeiro</div>
  <div class="grid">
    <div class="card">
      <div class="card-label">Receita Bruta</div>
      <div class="card-value green">${formatBRL(summary.receitaBruta)}</div>
    </div>
    <div class="card">
      <div class="card-label">Custos Totais</div>
      <div class="card-value red">${formatBRL(summary.despesasTotal + summary.custoProdutosVendidos)}</div>
    </div>
    <div class="card">
      <div class="card-label">Lucro Líquido</div>
      <div class="card-value ${summary.lucroLiquido >= 0 ? 'green' : 'red'}">${formatBRL(summary.lucroLiquido)}</div>
    </div>
    <div class="card">
      <div class="card-label">Margem</div>
      <div class="card-value gold">${margem}%</div>
    </div>
    <div class="card">
      <div class="card-label">Total de Vendas</div>
      <div class="card-value">${summary.totalVendas}</div>
    </div>
    <div class="card">
      <div class="card-label">Ticket Médio</div>
      <div class="card-value gold">${formatBRL(summary.ticketMedio)}</div>
    </div>
  </div>
</div>

${metaMensal && metaMensal > 0 ? `
<div class="section">
  <div class="section-title">Meta Mensal</div>
  <div class="card">
    <div class="card-label">Meta: ${formatBRL(metaMensal)} · Realizado: ${formatBRL(summary.receitaBruta)}</div>
    <div class="card-value ${Number(pctMensal) >= 100 ? 'green' : 'gold'}">${pctMensal}%</div>
    <div class="bar-wrap"><div class="bar-fill" style="width:${Math.min(100, Number(pctMensal))}%"></div></div>
  </div>
</div>` : ''}

<div class="footer">
  <div class="ouro">Tradição · Estilo · Respeito</div>
  <div>Jack Barber © ${new Date().getFullYear()}</div>
</div>
</body>
</html>`;
}

const CAT_COLORS: Record<string, string> = {
  SUPRIMENTO: '#42A5F5', ALUGUEL: '#AB47BC', CONTA: '#FFA726',
  TRANSPORTE: '#26A69A', ALIMENTACAO: '#4CAF50', OUTROS: '#888',
};

export function buildExecutivePDF(data: PDFData): string {
  const { summary, periodo, emitidoEm, logoBase64, percentualMensal, metaMensal,
          metaDiaria, realizadoHoje, topItens, variableExpenses } = data;
  const diasTrab = data.diasTrabalhados ?? summary.diasTrabalhados;
  const margem = summary.receitaBruta > 0
    ? ((summary.lucroLiquido / summary.receitaBruta) * 100).toFixed(1)
    : '0.0';
  const pctMensal = percentualMensal?.toFixed(1) ?? '0.0';
  const pctDiaria = metaDiaria && metaDiaria > 0 && realizadoHoje != null
    ? Math.min(100, Math.round((realizadoHoje / metaDiaria) * 100))
    : null;

  const breakdown = [
    { label: 'Pix',      value: summary.breakdownPagamento.PIX,      color: '#26A69A' },
    { label: 'Dinheiro', value: summary.breakdownPagamento.DINHEIRO, color: '#4CAF50' },
    { label: 'Crédito',  value: summary.breakdownPagamento.CREDITO,  color: '#42A5F5' },
    { label: 'Débito',   value: summary.breakdownPagamento.DEBITO,   color: '#AB47BC' },
  ].filter((b) => b.value > 0);

  const totalPay = breakdown.reduce((a, b) => a + b.value, 0) || 1;

  const TIPO_LABEL: Record<string, string> = { SERVICE: 'Serviço', PRODUCT: 'Produto', EXTRA: 'Extra' };
  const TIPO_COLOR: Record<string, string> = { SERVICE: '#D4AF37', PRODUCT: '#42A5F5', EXTRA: '#AB47BC' };

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:#000;color:#fff;font-family:Arial,sans-serif;padding:24px;font-size:12px}
  h1{font-size:32px;color:#D4AF37;text-align:center;letter-spacing:2px}
  h2{font-size:15px;color:#D4AF37;font-weight:bold;
     border-bottom:1px solid #333;padding-top:20px;padding-bottom:6px;margin:0 0 12px;
     text-transform:uppercase;letter-spacing:1px;
     page-break-after:avoid;break-after:avoid}
  .header{text-align:center;padding:24px 0 20px;border-bottom:2px solid #D4AF37;margin-bottom:20px}
  .logo{max-width:160px;height:auto;display:block;margin:0 auto 14px}
  .subtitle{color:#D9D9D9;margin-top:6px}
  table{width:100%;border-collapse:collapse;table-layout:fixed;
        page-break-inside:avoid;break-inside:avoid}
  th{background:#1A1A1A;color:#D4AF37;padding:8px 10px;text-align:left;font-size:11px;border:1px solid #2A2A2A}
  td{padding:8px 10px;border:1px solid #222;word-break:break-word;color:#D9D9D9}
  tr:nth-child(even) td{background:#0D0D0D}
  .vc{font-weight:bold;color:#fff;text-align:right}
  .green{color:#4CAF50!important} .red{color:#EF5350!important} .gold{color:#D4AF37!important}
  .kpi-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:20px}
  .kpi{background:#1A1A1A;border-radius:8px;padding:12px;border:1px solid #2A2A2A;text-align:center}
  .kpi-label{font-size:10px;color:#888;margin-bottom:4px}
  .kpi-value{font-size:18px;font-weight:bold;color:#D4AF37}
  .bar-wrap{background:#222;border-radius:4px;height:10px;margin-top:6px;overflow:hidden}
  .bar-fill{height:100%;border-radius:4px;background:#D4AF37}
  .bar-fill.green{background:#4CAF50}
  .insight{background:#1A1600;border-left:3px solid #D4AF37;padding:10px 14px;
    margin:6px 0;border-radius:0 6px 6px 0;font-size:12px;color:#D9D9D9;
    white-space:normal;overflow-wrap:break-word}
  .insight.warn{border-left-color:#FFA726;background:#1A0E00}
  .insight.danger{border-left-color:#EF5350;background:#1A0500}
  .meta-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}
  .footer{text-align:center;margin-top:28px;padding-top:16px;border-top:1px solid #333}
  .ouro{color:#D4AF37;font-style:italic;margin-bottom:4px}
</style>
</head>
<body>

<div class="header">
  ${logoBase64 ? `<img class="logo" src="data:image/png;base64,${logoBase64}" alt="Jack Barber Logo"/>` : ''}
  <h1>JACK BARBER</h1>
  <div class="subtitle">Relatório Executivo · ${periodo}</div>
  <div class="subtitle" style="font-size:11px;color:#666">Emitido em ${emitidoEm}</div>
</div>

<h2>KPIs do Período</h2>
<div class="kpi-grid">
  <div class="kpi"><div class="kpi-label">Receita Bruta</div><div class="kpi-value green">${formatBRL(summary.receitaBruta)}</div></div>
  <div class="kpi"><div class="kpi-label">Lucro Líquido</div><div class="kpi-value ${summary.lucroLiquido >= 0 ? 'green' : 'red'}">${formatBRL(summary.lucroLiquido)}</div></div>
  <div class="kpi"><div class="kpi-label">Margem</div><div class="kpi-value gold">${margem}%</div></div>
  <div class="kpi"><div class="kpi-label">Total Vendas</div><div class="kpi-value">${summary.totalVendas}</div></div>
  <div class="kpi"><div class="kpi-label">Ticket Médio</div><div class="kpi-value gold">${formatBRL(summary.ticketMedio)}</div></div>
  <div class="kpi"><div class="kpi-label">Dias Trabalhados</div><div class="kpi-value">${diasTrab}</div></div>
</div>

<h2>Desempenho Financeiro</h2>
<table>
  <tr><th style="width:65%">Categoria</th><th style="width:35%;text-align:right">Valor</th></tr>
  <tr><td>Serviços</td><td class="vc gold">${formatBRL(summary.servicosTotal)}</td></tr>
  <tr><td>Produtos</td><td class="vc">${formatBRL(summary.produtosTotal)}</td></tr>
  <tr><td>Extras / Avulsos</td><td class="vc">${formatBRL(summary.extrasTotal)}</td></tr>
  <tr><td><strong>Receita Bruta</strong></td><td class="vc green">${formatBRL(summary.receitaBruta)}</td></tr>
  <tr><td>Custo dos Produtos Vendidos</td><td class="vc red">${formatBRL(summary.custoProdutosVendidos)}</td></tr>
  <tr><td>Custos Fixos Pagos</td><td class="vc red">${formatBRL(summary.custosFixosPagos)}</td></tr>
  <tr><td>Saídas Avulsas</td><td class="vc red">${formatBRL(summary.saidasAvulsas)}</td></tr>
  <tr><td><strong>Total de Custos</strong></td><td class="vc red">${formatBRL(summary.despesasTotal + summary.custoProdutosVendidos)}</td></tr>
  <tr><td><strong>Lucro Líquido</strong></td><td class="vc ${summary.lucroLiquido >= 0 ? 'green' : 'red'}">${formatBRL(summary.lucroLiquido)}</td></tr>
</table>

<h2>Formas de Pagamento</h2>
${breakdown.length > 0 ? `<table>
  <tr><th style="width:40%">Método</th><th style="width:35%;text-align:right">Valor</th><th style="width:25%;text-align:right">%</th></tr>
  ${breakdown.map((b) => `
  <tr>
    <td style="color:${b.color}">${b.label}</td>
    <td class="vc">${formatBRL(b.value)}</td>
    <td class="vc">${((b.value / totalPay) * 100).toFixed(1)}%</td>
  </tr>`).join('')}
</table>` : '<p style="color:#666;font-size:12px">Nenhuma venda no período.</p>'}

${variableExpenses && variableExpenses.length > 0 ? `
<h2>Saídas Avulsas</h2>
<table>
  <tr>
    <th style="width:40%">Descrição</th>
    <th style="width:20%">Categoria</th>
    <th style="width:20%;text-align:right">Data</th>
    <th style="width:20%;text-align:right">Valor</th>
  </tr>
  ${variableExpenses.map((e) => {
    const catColor = CAT_COLORS[e.categoria] ?? '#888';
    const d = new Date(e.data_utc);
    const dateStr = `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
    return `
  <tr>
    <td>${e.descricao}</td>
    <td style="color:${catColor};font-size:11px">${e.categoria.charAt(0) + e.categoria.slice(1).toLowerCase()}</td>
    <td style="text-align:right;color:#888;font-size:11px">${dateStr}</td>
    <td class="vc red">${formatBRL(e.valor)}</td>
  </tr>`;
  }).join('')}
</table>` : ''}

${topItens && topItens.length > 0 ? `
<h2>Serviços e Produtos Vendidos</h2>
<table>
  <tr><th style="width:50%">Item</th><th style="width:20%">Tipo</th><th style="width:15%;text-align:right">Qtd</th><th style="width:15%;text-align:right">Total</th></tr>
  ${topItens.map((item) => `
  <tr>
    <td>${item.descricao}</td>
    <td style="color:${TIPO_COLOR[item.tipo] ?? '#888'};font-size:11px">${TIPO_LABEL[item.tipo] ?? item.tipo}</td>
    <td class="vc">${item.qtd}</td>
    <td class="vc gold">${formatBRL(item.total)}</td>
  </tr>`).join('')}
</table>` : ''}

<h2>Produtividade</h2>
<table>
  <tr><th style="width:65%">Indicador</th><th style="width:35%;text-align:right">Valor</th></tr>
  <tr><td>Receita por dia trabalhado</td><td class="vc gold">${formatBRL(summary.receitaPorDia)}</td></tr>
  <tr><td>Lucro por dia trabalhado</td><td class="vc gold">${formatBRL(summary.lucroPorDia)}</td></tr>
  <tr><td>Dias trabalhados</td><td class="vc">${summary.diasTrabalhados}</td></tr>
  <tr><td>Dias fechados</td><td class="vc">${summary.diasFechados}</td></tr>
</table>

<h2>Metas</h2>
<div class="meta-row">
${metaDiaria && metaDiaria > 0 && pctDiaria !== null ? `
  <div class="kpi">
    <div class="kpi-label">Meta Diária · ${formatBRL(metaDiaria)}</div>
    <div class="kpi-value ${pctDiaria >= 100 ? 'green' : 'gold'}">${pctDiaria}%</div>
    <div class="bar-wrap"><div class="bar-fill ${pctDiaria >= 100 ? 'green' : ''}" style="width:${pctDiaria}%"></div></div>
  </div>` : ''}
${metaMensal && metaMensal > 0 ? `
  <div class="kpi">
    <div class="kpi-label">Meta Mensal · ${formatBRL(metaMensal)}</div>
    <div class="kpi-value ${Number(pctMensal) >= 100 ? 'green' : 'gold'}">${pctMensal}%</div>
    <div class="bar-wrap"><div class="bar-fill ${Number(pctMensal) >= 100 ? 'green' : ''}" style="width:${Math.min(100, Number(pctMensal))}%"></div></div>
  </div>` : ''}
</div>

<h2>Insights Automáticos</h2>
${summary.receitaBruta > 0 ? `<div class="insight">Ticket médio do período: ${formatBRL(summary.ticketMedio)}</div>` : ''}
${summary.totalVendas > 0  ? `<div class="insight">Total de ${summary.totalVendas} venda(s) · Receita/dia: ${formatBRL(summary.receitaPorDia)}</div>` : ''}
${metaMensal && Number(pctMensal) >= 100 ? `<div class="insight">Meta mensal atingida! ${pctMensal}% de ${formatBRL(metaMensal)}</div>` : ''}
${(summary.despesasTotal + summary.custoProdutosVendidos) > summary.receitaBruta * 0.4 && summary.receitaBruta > 0
  ? `<div class="insight warn">Custos acima de 40% da receita (${(((summary.despesasTotal + summary.custoProdutosVendidos)/summary.receitaBruta)*100).toFixed(1)}%). Revise os custos.</div>`
  : ''}
${summary.lucroLiquido < 0
  ? `<div class="insight danger">Lucro líquido negativo. Despesas superam a receita no período.</div>`
  : ''}
${breakdown.length > 0 ? `<div class="insight">Forma de pagamento dominante: ${breakdown.sort((a,b) => b.value - a.value)[0].label} (${((breakdown[0].value / totalPay)*100).toFixed(1)}%)</div>` : ''}

<h2>Resumo Gerencial</h2>
<div class="insight">
  Durante ${periodo}, a Jack Barber operou em ${diasTrab} dia(s) útil(is),
  registrou faturamento bruto de ${formatBRL(summary.receitaBruta)},
  com lucro líquido de ${formatBRL(summary.lucroLiquido)}
  e ticket médio de ${formatBRL(summary.ticketMedio)}.
  ${(summary.despesasTotal + summary.custoProdutosVendidos) > 0
    ? `Os custos totais (despesas + custo dos produtos vendidos) somaram ${formatBRL(summary.despesasTotal + summary.custoProdutosVendidos)}, representando ${(((summary.despesasTotal + summary.custoProdutosVendidos) / Math.max(1, summary.receitaBruta)) * 100).toFixed(1)}% da receita.`
    : 'Nenhum custo registrado no período.'}
  ${metaMensal && metaMensal > 0 ? `A meta mensal de ${formatBRL(metaMensal)} está ${Number(pctMensal) >= 100 ? 'atingida' : `${pctMensal}% realizada`}.` : ''}
</div>

<div class="footer">
  <div class="ouro">Tradição · Estilo · Respeito</div>
  <div style="color:#555;font-size:10px">Jack Barber © ${new Date().getFullYear()} · Gerado pelo app Jack Barber</div>
</div>

</body>
</html>`;
}
