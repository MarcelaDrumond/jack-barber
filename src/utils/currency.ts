/** Formata centavos para BRL: 12345 → "R$ 123,45" */
export function formatBRL(centavos: number): string {
  const abs = Math.abs(centavos);
  const reais = abs / 100;
  const formatted = reais
    .toFixed(2)
    .replace('.', ',')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return centavos < 0 ? `- R$ ${formatted}` : `R$ ${formatted}`;
}

/** "R$ 123,45" sem o prefixo */
export function formatBRLShort(centavos: number): string {
  return formatBRL(centavos).replace('R$ ', '');
}

/** Converte string BRL para centavos */
export function parseBRL(text: string): number {
  const digits = text.replace(/\D/g, '');
  return parseInt(digits || '0', 10);
}

/** Porcentagem formatada: 0.876 → "87,6%" */
export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals).replace('.', ',')}%`;
}
